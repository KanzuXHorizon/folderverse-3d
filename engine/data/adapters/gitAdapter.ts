/**
 * Git Repository Adapter (Placeholder for future implementation)
 * 
 * This file defines the interface for Git integration.
 * Currently not implemented as per requirements.
 * 
 * Future implementation should:
 * 1. Clone repo to server sandbox
 * 2. Stream directory structure via API
 * 3. Support token-based auth
 * 4. Implement chunked file reading
 */

import type { FileSystemAdapter, FileSystemEntry, GitAdapterConfig } from '@/types';

export interface GitIndexProgress {
  stage: 'cloning' | 'indexing' | 'complete';
  progress: number;
  message: string;
}

export class GitRepositoryAdapter implements FileSystemAdapter {
  type = 'git' as const;
  private config: GitAdapterConfig | null = null;
  private indexedTree: FileSystemEntry | null = null;

  constructor() {
    // Placeholder - Git feature not yet implemented
  }

  /**
   * Configure the adapter with repo details
   */
  configure(config: GitAdapterConfig): void {
    this.config = config;
  }

  /**
   * Select/initiate Git repo indexing
   * This will call the server API to clone and index
   */
  async select(): Promise<FileSystemEntry | null> {
    if (!this.config) {
      throw new Error('Git adapter not configured. Call configure() first.');
    }

    // TODO: Implement server-side Git operations
    // 1. POST /api/git/clone with { url, branch, token }
    // 2. Stream progress via WebSocket or SSE
    // 3. Fetch indexed tree structure
    // 4. Cache file handles for chunked reading
    
    console.warn('Git adapter not yet implemented');
    return null;
  }

  /**
   * Read file content via API
   */
  async readFile(path: string, offset?: number, length?: number): Promise<Uint8Array> {
    // TODO: Implement via /api/preview with range headers
    throw new Error('Git adapter not yet implemented');
  }

  /**
   * Get MIME type via API
   */
  async getMimeType(path: string): Promise<string> {
    // TODO: Implement via API
    throw new Error('Git adapter not yet implemented');
  }

  /**
   * Check if Git adapter is available
   */
  isAvailable(): boolean {
    return false; // Not implemented yet
  }

  /**
   * Get configuration
   */
  getConfig(): GitAdapterConfig | null {
    return this.config;
  }

  /**
   * Abort ongoing operations
   */
  abort(): void {
    // TODO: Implement abort controller
  }
}

/**
 * Factory function to create appropriate adapter
 */
export function createAdapter(type: 'local' | 'git'): FileSystemAdapter {
  switch (type) {
    case 'local':
      // Will be instantiated with config
      throw new Error('Use LocalFileSystemAdapter directly for local');
    case 'git':
      return new GitRepositoryAdapter();
    default:
      throw new Error(`Unknown adapter type: ${type}`);
  }
}
