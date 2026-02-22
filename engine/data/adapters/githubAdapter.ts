/**
 * GitHub Adapter - Client-side repository import
 * Downloads zip from codeload.github.com and extracts in browser
 */

import type { FileSystemEntry, FileSystemAdapter } from '@/types';
import JSZip from 'jszip';

export interface GitHubRepoInfo {
  owner: string;
  repo: string;
  branch: string;
}

export class GitHubAdapter implements FileSystemAdapter {
  type = 'git' as const;
  private repoInfo: GitHubRepoInfo | null = null;

  /**
   * Parse GitHub URL to extract owner/repo/branch
   * Supports:
   * - https://github.com/owner/repo
   * - https://github.com/owner/repo/tree/branch
   */
  static parseUrl(url: string): GitHubRepoInfo | null {
    try {
      const urlObj = new URL(url);
      
      // Must be github.com
      if (urlObj.hostname !== 'github.com') {
        return null;
      }

      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      
      // Need at least owner/repo
      if (pathParts.length < 2) {
        return null;
      }

      const owner = pathParts[0];
      const repo = pathParts[1];
      
      // Check for /tree/branch path
      let branch = 'main'; // default
      const treeIndex = pathParts.indexOf('tree');
      if (treeIndex !== -1 && treeIndex + 1 < pathParts.length) {
        branch = pathParts[treeIndex + 1];
      }

      return { owner, repo, branch };
    } catch {
      return null;
    }
  }

  /**
   * Build codeload URL for zip download
   */
  static buildDownloadUrl(info: GitHubRepoInfo): string {
    return `https://codeload.github.com/${info.owner}/${info.repo}/zip/refs/heads/${info.branch}`;
  }

  /**
   * Build raw file URL
   */
  static buildRawUrl(info: GitHubRepoInfo, path: string): string {
    return `https://raw.githubusercontent.com/${info.owner}/${info.repo}/${info.branch}/${path}`;
  }

  /**
   * Select and download repository
   */
  async select(): Promise<FileSystemEntry | null> {
    // This is handled by the UI component
    return null;
  }

  /**
   * Download and extract repository
   */
  async downloadRepo(url: string): Promise<FileSystemEntry> {
    const info = GitHubAdapter.parseUrl(url);
    if (!info) {
      throw new Error('Invalid GitHub URL. Format: https://github.com/owner/repo');
    }

    this.repoInfo = info;
    
    try {
      // Use API proxy to avoid CORS issues
      const response = await fetch('/api/git', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          owner: info.owner,
          repo: info.repo,
          branch: info.branch,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `Failed to download: ${response.status}`);
      }

      const zipBuffer = await response.arrayBuffer();
      
      // Extract zip using JSZip
      const entries = await this.extractZip(zipBuffer, info);
      
      if (!entries) {
        throw new Error('Failed to extract repository');
      }

      return entries;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Network error. Check connection.');
    }
  }

  /**
   * Extract zip buffer to file system entry
   */
  private async extractZip(buffer: ArrayBuffer, info: GitHubRepoInfo): Promise<FileSystemEntry> {
    const zip = await JSZip.loadAsync(buffer);
    
    // Build file tree
    const rootName = `${info.repo}-${info.branch}`;
    const root: FileSystemEntry = {
      name: info.repo,
      path: rootName,
      type: 'directory',
      children: [],
    };

    const directories = new Map<string, FileSystemEntry>();
    directories.set(rootName, root);

    // Process zip entries
    const zipEntries = Object.entries(zip.files);
    
    // Sort paths to ensure directories are created before files
    zipEntries.sort((a, b) => a[0].localeCompare(b[0]));

    for (const [path, zipEntry] of zipEntries) {
      // Skip macOS metadata and hidden files
      if (path.includes('__MACOSX/') || path.includes('/.')) {
        continue;
      }

      // Skip directories (they end with /)
      if (zipEntry.dir) {
        continue;
      }

      // Build directory structure
      const parts = path.split('/');
      let currentPath = '';
      
      for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i];
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        
        if (!directories.has(currentPath)) {
          const parentPath = parts.slice(0, i).join('/') || rootName;
          const parent = directories.get(parentPath) || root;
          
          const newDir: FileSystemEntry = {
            name: part,
            path: currentPath,
            type: 'directory',
            children: [],
          };
          
          directories.set(currentPath, newDir);
          parent.children = parent.children || [];
          parent.children.push(newDir);
        }
      }

      // Add file
      const fileName = parts[parts.length - 1];
      const parentPath = parts.slice(0, -1).join('/') || rootName;
      const parent = directories.get(parentPath) || root;
      
      const file: FileSystemEntry = {
        name: fileName,
        path: path,
        type: 'file',
        size: 0, // Size not available from JSZip without async read
        lastModified: zipEntry.date.getTime(),
      };
      
      parent.children = parent.children || [];
      parent.children.push(file);
    }

    return root;
  }

  /**
   * Read file content (for preview) - uses API proxy
   */
  async readFile(path: string): Promise<Uint8Array> {
    if (!this.repoInfo) {
      throw new Error('No repository loaded');
    }

    // Use API proxy to avoid CORS
    const url = `/api/git?owner=${encodeURIComponent(this.repoInfo.owner)}&repo=${encodeURIComponent(this.repoInfo.repo)}&branch=${encodeURIComponent(this.repoInfo.branch)}&path=${encodeURIComponent(path)}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to read file: ${response.status}`);
    }
    
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  }

  /**
   * Get MIME type (not applicable for GitHub)
   */
  async getMimeType(): Promise<string> {
    return 'application/octet-stream';
  }
}

/**
 * Parse error message for user-friendly display
 */
export function parseGitHubError(error: Error): { title: string; message: string; suggestion: string } {
  const msg = error.message.toLowerCase();
  
  if (msg.includes('not found') || msg.includes('404')) {
    return {
      title: 'Repository Not Found',
      message: 'The repository or branch does not exist.',
      suggestion: 'Check the URL and branch name. Try "main" or "master" if unsure.',
    };
  }
  
  if (msg.includes('rate limit') || msg.includes('429')) {
    return {
      title: 'Rate Limited',
      message: 'GitHub is rate limiting your requests.',
      suggestion: 'Wait a few minutes and try again, or use a local folder instead.',
    };
  }
  
  if (msg.includes('cors') || msg.includes('network')) {
    return {
      title: 'Network Error',
      message: 'Unable to download from GitHub.',
      suggestion: 'Check your internet connection. Some networks block GitHub codeload.',
    };
  }
  
  return {
    title: 'Import Failed',
    message: error.message,
    suggestion: 'Try a different repository URL or use local folder import.',
  };
}
