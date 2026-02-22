/**
 * Core Type Definitions for Folderverse 3D Enterprise
 * Production-grade type system with strict contracts
 */

// ============================================
// FILE SYSTEM TYPES
// ============================================

export interface FileSystemEntry {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  lastModified?: number;
  children?: FileSystemEntry[];
}

export interface FileNode extends FileSystemEntry {
  type: 'file';
  extension: string;
  mimeType: string;
}

export interface DirectoryNode extends FileSystemEntry {
  type: 'directory';
  children: FileSystemEntry[];
  isExpanded: boolean;
}

export type FileSystemNode = FileNode | DirectoryNode;

// ============================================
// GRAPH NODE TYPES (3D)
// ============================================

export interface GraphNode {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'directory' | 'cluster';
  depth: number;
  
  // Position (3D world coordinates)
  x: number;
  y: number;
  z: number;
  
  // Visual properties
  color: string;
  size: number;
  
  // Metadata
  extension?: string;
  mimeGroup?: MimeGroup;
  size_bytes?: number;
  lastModified?: number;
  
  // Tree stats
  descendantCount: number;
  fileCount: number;
  folderCount: number;
  
  // State
  isExpanded: boolean;
  isVisible: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
  isSelected?: boolean;
  importanceScore: number;
  
  // Clustering
  clusterId?: string;
  childIds?: string[];
  
  // Source
  source: 'local' | 'git';
  
  // Layout metadata
  subtreeWidth?: number;
  lane?: 'folder' | 'file';
  indexInParent?: number;
}

export interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'parent-child' | 'cluster';
}

// ============================================
// LAYOUT TYPES
// ============================================

export interface LayoutConfig {
  depthGap: number;
  siblingGap: number;
  levelHeight: number;
  clusterThreshold: number;
  minNodeDistance: number;
  folderLaneY: number;
  fileLaneY: number;
}

export interface TidyTreeNode {
  id: string;
  x: number;
  y: number;
  depth: number;
  subtreeWidth: number;
  children: TidyTreeNode[];
  originalNode?: GraphNode;
}

export interface LayoutResult {
  positions: Map<string, { x: number; y: number; z: number }>;
  edgePoints: Map<string, { start: THREE.Vector3; end: THREE.Vector3 }>;
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
}

// ============================================
// PREVIEW TYPES
// ============================================

export type MimeGroup = 
  | 'code' 
  | 'markdown' 
  | 'image' 
  | 'pdf' 
  | 'text' 
  | 'json' 
  | 'yaml'
  | 'binary'
  | 'html'
  | 'css';

export interface PreviewConfig {
  maxChunkSize: number;
  maxTotalSize: number;
  chunkOverlap: number;
}

export interface FilePreview {
  nodeId: string;
  content: string;
  mimeGroup: MimeGroup;
  language?: string;
  isTruncated: boolean;
  totalSize: number;
  loadedBytes: number;
  canLoadMore: boolean;
}

export interface PreviewRendererProps {
  preview: FilePreview;
  onLoadMore?: () => void;
}

// ============================================
// SETTINGS TYPES
// ============================================

export interface ExplorerSettings {
  // Depth & scope
  maxDepth: number;
  renderFiles: boolean;
  fileVisibilityMode: 'on-demand' | 'always';
  
  // Exclusions
  respectGitignore: boolean;
  excludePatterns: string[];
  
  // Visual
  performanceMode: boolean;
  showLabels: 'all' | 'folders' | 'focused';
  labelDistance: number;
  lodDistance: number;
  focusMode: boolean;
  semanticColoring: boolean;
  edgeBundling: boolean;
  presentationMode: boolean;
  
  // Layout
  autoArrangeOnLoad: boolean;
  layoutAlgorithm: 'hierarchical' | 'radial' | 'force' | 'tree' | 'circular' | 'layered';
  
  // Layer visibility (for layered layout)
  visibleDepthRange: { min: number; max: number } | null;
  
  // Focus Route (new)
  focusRouteMode: boolean;
  hideOthers: boolean;
  dimAlpha: number;
}

export interface GitSettings {
  url: string;
  branch: string;
  token?: string;
}

// ============================================
// PANEL STATE TYPES
// ============================================

export type PanelTab = 'explorer' | 'inspector' | 'preview' | 'settings' | 'stats';

export type PanelState = 'expanded' | 'compact' | 'collapsed';

export interface PanelConfig {
  state: PanelState;
  activeTab: PanelTab;
  width: number;
  compactWidth: number;
}

// ============================================
// STATS TYPES
// ============================================

export interface GraphStats {
  totalNodes: number;
  totalFolders: number;
  totalFiles: number;
  totalEdges: number;
  visibleNodes: number;
  maxDepth: number;
  indexTime: number;
  
  // Extension breakdown
  extensionCounts: Map<string, number>;
  mimeGroupCounts: Map<string, number>;
  
  // Largest folders
  largestFolders: Array<{ id: string; name: string; size: number; count: number }>;
  
  // Render metrics
  lastLayoutTime: number;
  lastFrameTime: number;
  averageFps: number;
}

// ============================================
// STORE STATE TYPES
// ============================================

export interface GraphState {
  nodes: Map<string, GraphNode>;
  edges: Map<string, GraphEdge>;
  rootId: string | null;
  focusedNodeId: string | null;
  selectedNodeId: string | null;
  expandedNodes: Set<string>;
  highlightedNodes: Set<string>;
  cameraTarget: { x: number; y: number; z: number } | null;
}

export interface UIState {
  isLoading: boolean;
  loadingProgress: number;
  loadingMessage: string;
  error: string | null;
  searchQuery: string;
  searchResults: string[];
  showCommandPalette: boolean;
  source: 'local' | 'git' | null;
}

// ============================================
// CAMERA TYPES
// ============================================

export interface CameraState {
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number } | null;
  fov: number;
  near: number;
  far: number;
  minDistance: number;
  maxDistance: number;
  maxPolarAngle: number;
}

// ============================================
// ADAPTER TYPES
// ============================================

export interface FileSystemAdapter {
  type: 'local' | 'git';
  select(): Promise<FileSystemEntry | null>;
  readFile(path: string, offset?: number, length?: number): Promise<Uint8Array>;
  getMimeType(path: string): Promise<string>;
}

export interface LocalAdapterConfig {
  directoryHandle?: FileSystemDirectoryHandle;
}

export interface GitAdapterConfig {
  repoUrl: string;
  branch: string;
  token?: string;
}

// ============================================
// INDEXER TYPES
// ============================================

export interface IndexOptions {
  maxDepth: number;
  respectGitignore: boolean;
  excludePatterns: string[];
  renderFiles?: boolean;
  onProgress?: (progress: number, message: string) => void;
}

export interface IndexResult {
  root: FileSystemEntry;
  nodeCount: number;
  duration: number;
}

// ============================================
// EVENT TYPES
// ============================================

export type GraphEvent = 
  | { type: 'nodeClick'; nodeId: string }
  | { type: 'nodeDoubleClick'; nodeId: string }
  | { type: 'nodeHover'; nodeId: string | null }
  | { type: 'canvasClick' }
  | { type: 'focusNode'; nodeId: string }
  | { type: 'expandNode'; nodeId: string }
  | { type: 'collapseNode'; nodeId: string }
  | { type: 'layoutComplete'; bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number } }
  | { type: 'cameraTransitionComplete' };

// ============================================
// COLOR TYPES
// ============================================

export interface DepthColor {
  hex: number;
  css: string;
  name: string;
}

export interface FileTypeColor {
  hex: number;
  css: string;
  icon: string;
}

// ============================================
// COMMAND PALETTE TYPES
// ============================================

export interface Command {
  id: string;
  label: string;
  shortcut?: string;
  category: 'navigation' | 'view' | 'action' | 'search';
  icon?: string;
  action: () => void;
  disabled?: boolean;
}

// ============================================
// THREE.JS TYPE IMPORTS (for reference)
// ============================================

import type * as THREE from 'three';
export { THREE };
