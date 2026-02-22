/**
 * Local File System Adapter
 * Uses File System Access API with webkitdirectory fallback
 */

import type { FileSystemEntry, FileSystemAdapter, LocalAdapterConfig } from '@/types';
import { INDEXER_CONFIG } from '@/constants';
import { IgnoreChecker } from '../ignore/gitignore';

export class LocalFileSystemAdapter implements FileSystemAdapter {
  type = 'local' as const;
  private directoryHandle: FileSystemDirectoryHandle | null = null;
  private fileHandles: Map<string, FileSystemFileHandle> = new Map();
  private ignoreChecker: IgnoreChecker;

  constructor(config: LocalAdapterConfig = {}) {
    this.directoryHandle = config.directoryHandle || null;
    this.ignoreChecker = new IgnoreChecker({ useDefaultExcludes: true });
  }

  /**
   * Select directory using File System Access API or fallback
   */
  async select(): Promise<FileSystemEntry | null> {
    // Try File System Access API first
    if (typeof window !== 'undefined' && 'showDirectoryPicker' in window) {
      try {
        const handle = await window.showDirectoryPicker();
        this.directoryHandle = handle;
        
        // Save handle to IndexedDB for persistence
        await this.saveHandle(handle);
        
        return await this.indexDirectory(handle);
      } catch (error) {
        if ((error as Error).name === 'AbortError') {
          return null; // User cancelled
        }
        console.warn('File System Access API failed, falling back:', error);
      }
    }
    
    // Fallback to webkitdirectory (requires user interaction)
    return null; // Will be handled by UI with input element
  }

  /**
   * Restore saved directory handle
   */
  async restoreSavedHandle(): Promise<FileSystemEntry | null> {
    if (typeof window === 'undefined') return null;
    
    try {
      const db = await this.openDB();
      const tx = db.transaction('folderverse-handles', 'readonly');
      const store = tx.objectStore('folderverse-handles');
      const handle = await new Promise<any>((resolve) => {
        const request = store.get('last-directory');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      });
      
      if (handle) {
        // Check permission
        const permission = await handle.queryPermission({ mode: 'read' });
        if (permission === 'granted') {
          this.directoryHandle = handle;
          return await this.indexDirectory(handle);
        } else {
          // Request permission again
          const newPermission = await handle.requestPermission({ mode: 'read' });
          if (newPermission === 'granted') {
            this.directoryHandle = handle;
            return await this.indexDirectory(handle);
          }
        }
      }
    } catch (error) {
      console.warn('Failed to restore saved handle:', error);
    }
    
    return null;
  }

  /**
   * Index directory recursively
   */
  private async indexDirectory(
    handle: FileSystemDirectoryHandle,
    path: string = '',
    depth: number = 0,
    maxDepth: number = INDEXER_CONFIG.DEFAULT_MAX_DEPTH
  ): Promise<FileSystemEntry> {
    const entry: FileSystemEntry = {
      name: handle.name,
      path: path || handle.name,
      type: 'directory',
      children: [],
    };

    // Try to read .gitignore
    let gitignoreContent = '';
    try {
      const gitignoreHandle = await handle.getFileHandle('.gitignore');
      const file = await gitignoreHandle.getFile();
      gitignoreContent = await file.text();
      this.ignoreChecker.setGitignoreContent(gitignoreContent);
    } catch {
      // No .gitignore, that's fine
    }

    if (depth >= maxDepth) {
      return entry;
    }

    const children: FileSystemEntry[] = [];
    
    for await (const [name, childHandle] of handle.entries()) {
      const childPath = path ? `${path}/${name}` : name;
      
      // Check if should ignore
      if (this.ignoreChecker.shouldIgnore(childPath, childHandle.kind === 'directory')) {
        continue;
      }

      if (childHandle.kind === 'directory') {
        const childEntry = await this.indexDirectory(
          childHandle as FileSystemDirectoryHandle,
          childPath,
          depth + 1,
          maxDepth
        );
        children.push(childEntry);
      } else {
        // Store file handle for later reading
        const fileHandle = childHandle as FileSystemFileHandle;
        this.fileHandles.set(childPath, fileHandle);
        
        try {
          const file = await fileHandle.getFile();
          children.push({
            name,
            path: childPath,
            type: 'file',
            size: file.size,
            lastModified: file.lastModified,
          });
        } catch {
          children.push({
            name,
            path: childPath,
            type: 'file',
          });
        }
      }
    }

    // Sort: directories first, then alphabetically
    children.sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'directory' ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });

    entry.children = children;
    return entry;
  }

  /**
   * Read file content
   */
  async readFile(filePath: string, offset: number = 0, length?: number): Promise<Uint8Array> {
    const handle = this.fileHandles.get(filePath);
    if (!handle) {
      throw new Error(`File not found: ${filePath}`);
    }

    const file = await handle.getFile();
    const start = offset;
    const end = length ? Math.min(offset + length, file.size) : file.size;
    
    const slice = file.slice(start, end);
    const arrayBuffer = await slice.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  }

  /**
   * Read file as text
   */
  async readFileText(filePath: string, offset: number = 0, length?: number): Promise<string> {
    const bytes = await this.readFile(filePath, offset, length);
    const decoder = new TextDecoder('utf-8', { fatal: false });
    return decoder.decode(bytes);
  }

  /**
   * Get MIME type from file
   */
  async getMimeType(filePath: string): Promise<string> {
    const file = await this.getFile(filePath);
    return file.type || 'application/octet-stream';
  }

  /**
   * Get File object
   */
  async getFile(filePath: string): Promise<File> {
    const handle = this.fileHandles.get(filePath);
    if (!handle) {
      throw new Error(`File not found: ${filePath}`);
    }
    return handle.getFile();
  }

  /**
   * Check if file exists
   */
  hasFile(filePath: string): boolean {
    return this.fileHandles.has(filePath);
  }

  /**
   * Get file info
   */
  async getFileInfo(filePath: string): Promise<{ size: number; lastModified: number; type: string } | null> {
    try {
      const file = await this.getFile(filePath);
      return {
        size: file.size,
        lastModified: file.lastModified,
        type: file.type,
      };
    } catch {
      return null;
    }
  }

  /**
   * Save handle to IndexedDB
   */
  private async saveHandle(handle: FileSystemDirectoryHandle): Promise<void> {
    try {
      const db = await this.openDB();
      const tx = db.transaction('folderverse-handles', 'readwrite');
      const store = tx.objectStore('folderverse-handles');
      await new Promise<void>((resolve, reject) => {
        const request = store.put(handle, 'last-directory');
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.warn('Failed to save handle:', error);
    }
  }

  /**
   * Open IndexedDB
   */
  private openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('folderverse-db', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('folderverse-handles')) {
          db.createObjectStore('folderverse-handles');
        }
      };
    });
  }

  /**
   * Process files from webkitdirectory fallback
   */
  async processWebkitFiles(files: FileList): Promise<FileSystemEntry> {
    // Build tree from flat file list
    const root: FileSystemEntry = {
      name: 'Selected Folder',
      path: '',
      type: 'directory',
      children: [],
    };

    const pathMap = new Map<string, FileSystemEntry>();
    pathMap.set('', root);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const webkitRelativePath = (file as any).webkitRelativePath || file.name;
      
      if (this.ignoreChecker.shouldIgnore(webkitRelativePath, false)) {
        continue;
      }

      const parts = webkitRelativePath.split('/');
      const fileName = parts.pop()!;
      const dirPath = parts.join('/');

      // Ensure parent directories exist
      let currentPath = '';
      for (const part of parts) {
        const parentPath = currentPath;
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        
        if (!pathMap.has(currentPath)) {
          const dirEntry: FileSystemEntry = {
            name: part,
            path: currentPath,
            type: 'directory',
            children: [],
          };
          pathMap.set(currentPath, dirEntry);
          
          const parent = pathMap.get(parentPath)!;
          parent.children = parent.children || [];
          parent.children.push(dirEntry);
        }
      }

      // Add file
      const filePath = webkitRelativePath;
      const parent = pathMap.get(dirPath)!;
      parent.children = parent.children || [];
      parent.children.push({
        name: fileName,
        path: filePath,
        type: 'file',
        size: file.size,
        lastModified: file.lastModified,
      });
    }

    // Sort all children
    const sortRecursive = (entry: FileSystemEntry) => {
      if (entry.children) {
        entry.children.sort((a, b) => {
          if (a.type !== b.type) {
            return a.type === 'directory' ? -1 : 1;
          }
          return a.name.localeCompare(b.name);
        });
        entry.children.forEach(sortRecursive);
      }
    };
    sortRecursive(root);

    return root;
  }
}
