/**
 * File System Indexer
 * Converts file system entries to graph nodes with metadata
 */

import type { 
  FileSystemEntry, 
  GraphNode, 
  GraphEdge, 
  IndexOptions, 
  IndexResult,
  MimeGroup 
} from '@/types';
import { 
  EXTENSION_TO_MIME_GROUP, 
  DEPTH_COLORS,
  NODE_CONFIG,
  DEFAULT_EXCLUDE_PATTERNS 
} from '@/constants';
import { getFileExtension, normalizePath, hashString } from '@/lib/utils';
import { IgnoreChecker } from './ignore/gitignore';

export interface IndexedGraph {
  nodes: Map<string, GraphNode>;
  edges: Map<string, GraphEdge>;
  rootId: string;
  stats: {
    totalNodes: number;
    fileCount: number;
    folderCount: number;
    maxDepth: number;
  };
}

export class FileSystemIndexer {
  private ignoreChecker: IgnoreChecker;
  private options: IndexOptions;

  constructor(options?: IndexOptions) {
    this.options = {
      maxDepth: 4,
      respectGitignore: true,
      excludePatterns: [],
      ...options,
    };
    
    this.ignoreChecker = new IgnoreChecker({
      customPatterns: this.options.excludePatterns,
      useDefaultExcludes: true,
    });
  }

  /**
   * Index file system entry and build graph
   */
  async index(root: FileSystemEntry): Promise<IndexedGraph> {
    const nodes = new Map<string, GraphNode>();
    const edges = new Map<string, GraphEdge>();
    const rootId = this.generateNodeId(root.path);
    
    let fileCount = 0;
    let folderCount = 0;
    let maxDepth = 0;

    // First pass: create all nodes
    const processEntry = (
      entry: FileSystemEntry, 
      parentId: string | null,
      depth: number
    ): string => {
      const nodeId = this.generateNodeId(entry.path);
      maxDepth = Math.max(maxDepth, depth);
      
      // Count
      if (entry.type === 'file') {
        fileCount++;
      } else {
        folderCount++;
      }

      // Create node
      const extension = entry.type === 'file' ? getFileExtension(entry.name) : undefined;
      const mimeGroup = extension ? this.getMimeGroup(extension) : undefined;
      
      // Get color based on depth
      const depthColor = DEPTH_COLORS[Math.min(depth, 6) as keyof typeof DEPTH_COLORS] || DEPTH_COLORS[6];
      
      const node: GraphNode = {
        id: nodeId,
        name: entry.name,
        path: normalizePath(entry.path),
        type: entry.type,
        depth,
        x: 0,
        y: 0,
        z: 0,
        color: depthColor.css,
        size: entry.type === 'directory' ? NODE_CONFIG.FOLDER_SIZE : NODE_CONFIG.FILE_SIZE,
        extension,
        mimeGroup,
        size_bytes: entry.size,
        lastModified: entry.lastModified,
        descendantCount: 0,
        fileCount: entry.type === 'file' ? 1 : 0,
        folderCount: entry.type === 'directory' ? 1 : 0,
        isExpanded: depth < 2, // Auto-expand first 2 levels
        isVisible: depth <= this.options.maxDepth!,
        isHighlighted: false,
        isDimmed: false,
        importanceScore: this.calculateImportance(entry, depth),
        source: 'local',
      };

      nodes.set(nodeId, node);

      // Create edge to parent
      if (parentId) {
        const edgeId = `${parentId}--${nodeId}`;
        edges.set(edgeId, {
          id: edgeId,
          sourceId: parentId,
          targetId: nodeId,
          type: 'parent-child',
        });
      }

      // Process children
      if (entry.children && depth < this.options.maxDepth!) {
        for (const child of entry.children) {
          processEntry(child, nodeId, depth + 1);
        }
      }

      return nodeId;
    };

    processEntry(root, null, 0);

    // Second pass: compute subtree stats (bottom-up)
    this.computeSubtreeStats(nodes);

    // Report progress
    if (this.options.onProgress) {
      this.options.onProgress(100, `Indexed ${nodes.size} nodes`);
    }

    return {
      nodes,
      edges,
      rootId,
      stats: {
        totalNodes: nodes.size,
        fileCount,
        folderCount,
        maxDepth,
      },
    };
  }

  /**
   * Generate unique node ID from path
   */
  private generateNodeId(path: string): string {
    return `node-${hashString(normalizePath(path))}`;
  }

  /**
   * Get MIME group from extension
   */
  private getMimeGroup(extension: string): MimeGroup {
    const group = EXTENSION_TO_MIME_GROUP[extension.toLowerCase()];
    return (group as MimeGroup) || 'binary';
  }

  /**
   * Calculate importance score for label prioritization
   */
  private calculateImportance(entry: FileSystemEntry, depth: number): number {
    let score = 100 - depth * 10; // Deeper = less important
    
    if (entry.type === 'directory') {
      score += 20;
      // Folders with more children are more important
      if (entry.children) {
        score += Math.min(entry.children.length * 2, 30);
      }
    }
    
    // Special files get bonus
    const importantFiles = ['readme', 'package.json', 'tsconfig.json', '.gitignore'];
    if (importantFiles.some(f => entry.name.toLowerCase().includes(f))) {
      score += 25;
    }

    return Math.max(0, score);
  }

  /**
   * Compute subtree statistics (bottom-up traversal)
   */
  private computeSubtreeStats(nodes: Map<string, GraphNode>): void {
    const nodeList = Array.from(nodes.values());
    
    // Sort by depth descending (process leaves first)
    nodeList.sort((a, b) => b.depth - a.depth);

    for (const node of nodeList) {
      // Find children
      const children = nodeList.filter(n => {
        const parentPath = node.path;
        const childPath = n.path;
        const relativePath = childPath.slice(parentPath.length + 1);
        return (
          n.depth === node.depth + 1 &&
          childPath.startsWith(parentPath) &&
          !relativePath.includes('/')
        );
      });

      for (const child of children) {
        node.descendantCount += 1 + child.descendantCount;
        node.fileCount += child.fileCount;
        node.folderCount += child.folderCount;
      }
    }
  }

  /**
   * Update ignore patterns
   */
  setExcludePatterns(patterns: string[]): void {
    this.options.excludePatterns = patterns;
    this.ignoreChecker = new IgnoreChecker({
      customPatterns: patterns,
      useDefaultExcludes: true,
    });
  }

  /**
   * Update gitignore content
   */
  setGitignoreContent(content: string): void {
    this.ignoreChecker.setGitignoreContent(content);
  }

  /**
   * Set max depth
   */
  setMaxDepth(maxDepth: number): void {
    this.options.maxDepth = maxDepth;
  }
}

/**
 * Create indexer with options
 */
export function createIndexer(options?: IndexOptions): FileSystemIndexer {
  return new FileSystemIndexer(options);
}
