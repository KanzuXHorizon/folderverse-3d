/**
 * Graph State Management (Zustand)
 * Production-grade state management for Folderverse 3D Enterprise
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { GraphNode, GraphEdge, ExplorerSettings, PanelTab, PanelState, GraphStats, FileSystemAdapter } from '@/types';
import { DEFAULT_EXCLUDE_PATTERNS, INDEXER_CONFIG, CAMERA_CONFIG, LAYOUT_CONFIG, LOD_CONFIG, NODE_CONFIG } from '@/constants';

interface GraphState {
  // Core data
  nodes: Map<string, GraphNode>;
  edges: Map<string, GraphEdge>;
  rootId: string | null;
  
  // Selection & Focus
  selectedNodeId: string | null;
  focusedNodeId: string | null;
  hoveredNodeId: string | null;
  expandedNodes: Set<string>;
  
  // Camera
  cameraTarget: { x: number; y: number; z: number } | null;
  cameraPosition: { x: number; y: number; z: number };
  cameraNear: number;
  cameraFar: number;
  
  // Settings (production-grade)
  settings: ExplorerSettings;
  
  // Panel state
  panelState: PanelState;
  activePanelTab: PanelTab;
  panelWidth: number;
  panelSide: 'left' | 'right';
  
  // Stats
  stats: GraphStats;
  isLayoutComputing: boolean;
  
  // UI State
  isLoading: boolean;
  loadingProgress: number;
  loadingMessage: string;
  error: string | null;
  source: 'local' | 'git' | null;
  showCommandPalette: boolean;
  
  // Search
  searchQuery: string;
  searchResults: string[];
  
  // File Adapter (non-persistent)
  fileAdapter: FileSystemAdapter | null;
}

interface GraphActions {
  // Data actions
  setGraph: (nodes: Map<string, GraphNode>, edges: Map<string, GraphEdge>, rootId: string) => void;
  updateNode: (nodeId: string, updates: Partial<GraphNode>) => void;
  updateNodes: (updates: Map<string, Partial<GraphNode>>) => void;
  
  // Selection actions
  selectNode: (nodeId: string | null) => void;
  focusNode: (nodeId: string | null) => void;
  hoverNode: (nodeId: string | null) => void;
  
  // Expansion actions
  expandNode: (nodeId: string) => void;
  collapseNode: (nodeId: string) => void;
  toggleNode: (nodeId: string) => void;
  expandToDepth: (depth: number) => void;
  expandAll: () => void;
  collapseAll: () => void;
  
  // Camera actions (production-grade)
  setCameraTarget: (target: { x: number; y: number; z: number } | null) => void;
  setCameraPosition: (position: { x: number; y: number; z: number }) => void;
  fitView: (padding?: number) => void;
  focusOnNode: (nodeId: string, animate?: boolean) => void;
  resetCamera: () => void;
  updateCameraClipping: (bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }) => void;
  
  // Settings actions
  updateSettings: (settings: Partial<ExplorerSettings>) => void;
  setMaxDepth: (depth: number) => void;
  toggleRenderFiles: () => void;
  addExcludePattern: (pattern: string) => void;
  removeExcludePattern: (pattern: string) => void;
  setRespectGitignore: (respect: boolean) => void;
  togglePerformanceMode: () => void;
  reapplyLayout: () => void;
  
  // Panel actions
  setPanelState: (state: PanelState) => void;
  setActivePanelTab: (tab: PanelTab) => void;
  setPanelWidth: (width: number) => void;
  setPanelSide: (side: 'left' | 'right') => void;
  togglePanel: () => void;
  
  // Stats actions
  updateStats: (updates: Partial<GraphStats>) => void;
  setLayoutComputing: (computing: boolean) => void;
  
  // Search actions
  setSearchQuery: (query: string) => void;
  highlightSearchResults: () => void;
  clearSearch: () => void;
  
  // Command palette
  toggleCommandPalette: () => void;
  setCommandPalette: (show: boolean) => void;
  
  // Loading actions
  setLoading: (loading: boolean, progress?: number, message?: string) => void;
  setError: (error: string | null) => void;
  setSource: (source: 'local' | 'git' | null) => void;
  
  // Reset
  reset: () => void;
  
  // Focus Route (new)
  getFocusRouteNodes: (nodeId: string) => Set<string>;
  applyFocusRoute: (nodeId: string | null) => void;
  toggleFocusRouteMode: () => void;
  toggleHideOthers: () => void;
  
  // Internal helpers
  applyFocusMode: (focusedId: string) => void;
  clearDimming: () => void;
  getChildren: (nodeId: string) => GraphNode[];
  getParent: (nodeId: string) => GraphNode | null;
  getSiblings: (nodeId: string) => GraphNode[];
  getDescendants: (nodeId: string) => GraphNode[];
  getAncestors: (nodeId: string) => GraphNode[];
  
  // Adapter actions
  setFileAdapter: (adapter: FileSystemAdapter | null) => void;
  readFileText: (path: string, offset?: number, length?: number) => Promise<string>;
}

const defaultSettings: ExplorerSettings = {
  maxDepth: INDEXER_CONFIG.DEFAULT_MAX_DEPTH,
  renderFiles: INDEXER_CONFIG.DEFAULT_RENDER_FILES,
  fileVisibilityMode: INDEXER_CONFIG.DEFAULT_FILE_VISIBILITY,
  respectGitignore: true,
  excludePatterns: [...DEFAULT_EXCLUDE_PATTERNS],
  performanceMode: false,
  showLabels: 'all',
  labelDistance: LOD_CONFIG.LABEL_VISIBLE_DISTANCE,
  lodDistance: LOD_CONFIG.HIDE_DISTANCE,
  focusMode: false,
  semanticColoring: false,
  edgeBundling: false,
  presentationMode: false,
  autoArrangeOnLoad: true,
  layoutAlgorithm: 'layered',
  visibleDepthRange: null,
  // Focus Route defaults - ENABLED by default for better visual clarity
  focusRouteMode: true,
  hideOthers: false,
  dimAlpha: 0.3,
};

const initialStats: GraphStats = {
  totalNodes: 0,
  totalFolders: 0,
  totalFiles: 0,
  totalEdges: 0,
  visibleNodes: 0,
  maxDepth: 0,
  indexTime: 0,
  extensionCounts: new Map(),
  mimeGroupCounts: new Map(),
  largestFolders: [],
  lastLayoutTime: 0,
  lastFrameTime: 0,
  averageFps: 60,
};

const initialState: GraphState = {
  nodes: new Map(),
  edges: new Map(),
  rootId: null,
  selectedNodeId: null,
  focusedNodeId: null,
  hoveredNodeId: null,
  expandedNodes: new Set(),
  cameraTarget: null,
  cameraPosition: CAMERA_CONFIG.DEFAULT_POSITION,
  cameraNear: CAMERA_CONFIG.NEAR,
  cameraFar: CAMERA_CONFIG.FAR,
  settings: defaultSettings,
  panelState: 'expanded',
  activePanelTab: 'explorer',
  panelWidth: 360,
  panelSide: 'left',
  stats: initialStats,
  isLayoutComputing: false,
  isLoading: false,
  loadingProgress: 0,
  loadingMessage: '',
  error: null,
  source: null,
  showCommandPalette: false,
  searchQuery: '',
  searchResults: [],
  fileAdapter: null,
};

export const useGraphStore = create<GraphState & GraphActions>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        // Data actions
        setGraph: (nodes: Map<string, GraphNode>, edges: Map<string, GraphEdge>, rootId: string) => {
          const expandedNodes = new Set<string>();
          const { settings } = get();

          // Apply layout algorithm FIRST
          const { applyLayout } = require('@/engine/layout/layoutManager');
          const layoutedNodes = applyLayout(nodes, edges, rootId, settings.layoutAlgorithm);

          // Validate positions - filter out NaN values
          const validatedNodes = new Map<string, GraphNode>();
          layoutedNodes.forEach((node: GraphNode, id: string) => {
            if (
              !isNaN(node.x) && isFinite(node.x) &&
              !isNaN(node.y) && isFinite(node.y) &&
              !isNaN(node.z) && isFinite(node.z)
            ) {
              validatedNodes.set(id, node);
            } else {
              // Use default position if invalid
              validatedNodes.set(id, { ...node, x: 0, y: 0, z: 0 });
            }
          });

          // Find root's direct children via edges
          const rootChildIds = new Set<string>();
          edges.forEach((edge) => {
            if (edge.sourceId === rootId && edge.type === 'parent-child') {
              rootChildIds.add(edge.targetId);
            }
          });

          // Auto-expand root node
          expandedNodes.add(rootId);

          // Compute stats
          const stats = computeStats(validatedNodes, edges);

          // Set initial visibility: root + descendants up to depth 2
          const updatedNodes = new Map(validatedNodes) as Map<string, GraphNode>;
          const depth1Ids = new Set(rootChildIds);
          const depth2Ids = new Set<string>();
          
          depth1Ids.forEach(d1Id => {
            edges.forEach(edge => {
              if (edge.sourceId === d1Id && edge.type === 'parent-child') {
                depth2Ids.add(edge.targetId);
              }
            });
          });

          updatedNodes.forEach((node, id) => {
            const isVisible = id === rootId || depth1Ids.has(id) || depth2Ids.has(id);
            if (isVisible) {
              const shouldShow = node.type === 'directory' || settings.renderFiles;
              updatedNodes.set(id, { ...node, isVisible: shouldShow });
              
              // Also expand root and depth-1 folders if they have children
              if (id === rootId || (depth1Ids.has(id) && node.type === 'directory')) {
                expandedNodes.add(id);
              }
            } else {
              updatedNodes.set(id, { ...node, isVisible: false });
            }
          });

          (set as any)({
            nodes: updatedNodes,
            edges,
            rootId,
            expandedNodes,
            selectedNodeId: null,
            focusedNodeId: null,
            searchResults: [],
            searchQuery: '',
            error: null,
            stats,
          }, false, 'setGraph');

          // Auto-fit view if enabled
          if (get().settings.autoArrangeOnLoad) {
            setTimeout(() => get().fitView(), 100);
          }
        },

        updateNode: (nodeId: string, updates: Partial<GraphNode>) => {
          const { nodes } = get();
          const node = nodes.get(nodeId);
          if (!node) return;
          
          const newNodes = new Map(nodes);
          newNodes.set(nodeId, { ...node, ...updates });
          (set as any)({ nodes: newNodes }, false, 'updateNode');
        },

        updateNodes: (updates: Map<string, Partial<GraphNode>>) => {
          const { nodes } = get();
          const newNodes = new Map(nodes);
          
          const updatesArray = Array.from(updates.entries());
          for (const [nodeId, update] of updatesArray) {
            const node = newNodes.get(nodeId);
            if (node) {
              newNodes.set(nodeId, { ...node, ...update });
            }
          }
          
          (set as any)({ nodes: newNodes }, false, 'updateNodes');
        },

        // Selection actions
        selectNode: (nodeId) => {
          const { nodes, settings } = get();
          
          // Clear previous selection
          const prevId = get().selectedNodeId;
          if (prevId) {
            get().updateNode(prevId, { isSelected: false });
          }
          
          if (nodeId) {
            get().updateNode(nodeId, { isSelected: true });
            const node = nodes.get(nodeId);
            if (node) {
              // Smooth camera focus with intelligent positioning
              const nodeSize = Math.max(node.size || NODE_CONFIG.FOLDER_SIZE, 50);
              const distance = Math.max(nodeSize * 3.5, 250);
              
              // Calculate camera position maintaining current viewing angle
              const currentPos = get().cameraPosition;
              const dx = currentPos.x - node.x;
              const dy = currentPos.y - node.y;
              const dz = currentPos.z - node.z;
              const currentDist = Math.sqrt(dx*dx + dy*dy + dz*dz);
              
              // Keep angle but adjust distance smoothly
              const scale = currentDist > 10 ? distance / currentDist : 1;
              
              (set as any)({ 
                cameraTarget: { x: node.x, y: node.y, z: node.z },
                cameraPosition: {
                  x: node.x + dx * scale,
                  y: node.y + dy * scale,
                  z: node.z + dz * scale,
                }
              }, false, 'selectNode_camera');
            }
            
            // Apply Focus Route
            if (settings.focusRouteMode) {
              get().applyFocusRoute(nodeId);
            }
          } else {
            // Clear focus route when deselecting
            if (settings.focusRouteMode) {
              get().clearDimming();
            }
            (set as any)({ cameraTarget: null }, false, 'selectNode_clearTarget');
          }
          
          (set as any)({ selectedNodeId: nodeId }, false, 'selectNode');
        },

        focusNode: (nodeId) => {
          const { nodes, settings } = get();
          const node = nodeId ? nodes.get(nodeId) : null;
          
          if (node) {
            (set as any)({ 
              focusedNodeId: nodeId,
              cameraTarget: { x: node.x, y: node.y, z: node.z },
            }, false, 'focusNode');
            
            if (settings.focusMode && nodeId) {
              get().applyFocusMode(nodeId);
            }
          } else {
            (set as any)({ focusedNodeId: null }, false, 'focusNode_clear');
            get().clearDimming();
          }
        },

        hoverNode: (nodeId) => (set as any)({ hoveredNodeId: nodeId }, false, 'hoverNode'),

        // Expansion actions — edge-based (safe for all node types)
        expandNode: (nodeId) => {
          const { expandedNodes, nodes, edges, settings } = get();
          const node = nodes.get(nodeId);
          // Only directories can expand (clusters handled separately)
          if (!node || node.type !== 'directory') return;

          const newExpanded = new Set(expandedNodes);
          newExpanded.add(nodeId);

          // Show DIRECT children via edges (not path-prefix)
          const updates = new Map<string, Partial<GraphNode>>();
          edges.forEach((edge) => {
            if (edge.sourceId === nodeId && edge.type === 'parent-child') {
              const child = nodes.get(edge.targetId);
              if (child) {
                if (child.type === 'directory' || settings.renderFiles) {
                  updates.set(edge.targetId, { isVisible: true });
                }
              }
            }
          });

          (set as any)({ expandedNodes: newExpanded }, false, 'expandNode');
          get().updateNodes(updates);
        },

        collapseNode: (nodeId) => {
          const { expandedNodes, nodes, edges } = get();
          const node = nodes.get(nodeId);
          if (!node) return;

          // Collect ALL descendants via BFS through edges
          const descendants = new Set<string>();
          const queue = [nodeId];
          while (queue.length > 0) {
            const current = queue.shift()!;
            edges.forEach((edge) => {
              if (edge.sourceId === current && edge.type === 'parent-child') {
                if (!descendants.has(edge.targetId)) {
                  descendants.add(edge.targetId);
                  queue.push(edge.targetId);
                }
              }
            });
          }

          const newExpanded = new Set(expandedNodes);
          newExpanded.delete(nodeId);
          descendants.forEach(id => newExpanded.delete(id));

          const updates = new Map<string, Partial<GraphNode>>();
          descendants.forEach(id => {
            updates.set(id, { isVisible: false, isExpanded: false });
          });

          (set as any)({ expandedNodes: newExpanded }, false, 'collapseNode');
          get().updateNodes(updates);
        },

        toggleNode: (nodeId) => {
          const { expandedNodes } = get();
          if (expandedNodes.has(nodeId)) {
            get().collapseNode(nodeId);
          } else {
            get().expandNode(nodeId);
          }
        },

        expandToDepth: (depth) => {
          const { nodes, settings } = get();
          const expandedNodes = new Set<string>();
          const updates = new Map<string, Partial<GraphNode>>();
          
          const nodesArray = Array.from(nodes.entries());
          for (const [id, node] of nodesArray) {
            if (node.type === 'directory' && node.depth < depth) {
              expandedNodes.add(id);
            }
            // Show nodes based on type and depth
            const shouldShow = node.depth <= depth && 
              (node.type === 'directory' || settings.renderFiles);
            updates.set(id, { isVisible: shouldShow });
          }
          
          (set as any)({ expandedNodes }, false, 'expandToDepth');
          get().updateNodes(updates);
        },

        expandAll: () => {
          const { nodes, settings } = get();
          const expandedNodes = new Set<string>();
          const updates = new Map<string, Partial<GraphNode>>();
          
          const nodesArray = Array.from(nodes.entries());
          for (const [id, node] of nodesArray) {
            if (node.type === 'directory') {
              expandedNodes.add(id);
            }
            // Only show files if renderFiles is enabled
            if (node.type === 'directory' || settings.renderFiles) {
              updates.set(id, { isVisible: true });
            }
          }
          
          (set as any)({ expandedNodes }, false, 'expandAll');
          get().updateNodes(updates);
        },

        collapseAll: () => {
          const { nodes, rootId } = get();
          const expandedNodes = new Set<string>();
          if (rootId) expandedNodes.add(rootId);
          
          const updates = new Map<string, Partial<GraphNode>>();
          const nodesArray = Array.from(nodes.entries());
          
          for (const [id, node] of nodesArray) {
            if (node.depth > 0) {
              updates.set(id, { isVisible: false, isExpanded: false });
            }
          }
          
          (set as any)({ expandedNodes }, false, 'collapseAll');
          get().updateNodes(updates);
        },

        // Camera actions
        setCameraTarget: (target) => (set as any)({ cameraTarget: target }, false, 'setCameraTarget'),
        setCameraPosition: (position) => (set as any)({ cameraPosition: position }, false, 'setCameraPosition'),
        
        fitView: (padding = 1.5) => {
          const { nodes } = get();
          if (nodes.size === 0) return;

          let minX = Infinity, maxX = -Infinity;
          let minY = Infinity, maxY = -Infinity;
          let minZ = Infinity, maxZ = -Infinity;
          let visibleCount = 0;

          const nodeValues = Array.from(nodes.values());
          for (const node of nodeValues) {
            if (!node.isVisible) continue;
            visibleCount++;
            minX = Math.min(minX, node.x); maxX = Math.max(maxX, node.x);
            minY = Math.min(minY, node.y); maxY = Math.max(maxY, node.y);
            minZ = Math.min(minZ, node.z); maxZ = Math.max(maxZ, node.z);
          }

          if (visibleCount === 0) return;

          const centerX = (minX + maxX) / 2;
          const centerY = (minY + maxY) / 2;
          const centerZ = (minZ + maxZ) / 2;

          const size = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 100);
          const distance = Math.max(size * padding, CAMERA_CONFIG.MIN_DISTANCE * 2);

          const newFar = Math.max(distance * 5, CAMERA_CONFIG.FAR);

          // Position camera diagonally above-behind the graph centroid
          (set as any)({
            cameraTarget: { x: centerX, y: centerY, z: centerZ },
            cameraPosition: {
              x: centerX,
              y: centerY + distance * 0.7,
              z: centerZ + distance * 0.85,
            },
            cameraFar: newFar,
          }, false, 'fitView');
        },

        focusOnNode: (nodeId, animate = true) => {
          const { nodes } = get();
          const node = nodes.get(nodeId);
          if (!node) return;
          
          const target = { x: node.x, y: node.y, z: node.z };
          
          // Calculate optimal distance based on node size and descendants
          const nodeSize = Math.max(node.size || NODE_CONFIG.FOLDER_SIZE, 50);
          const distance = Math.max(nodeSize * 4, 300);
          
          (set as any)({ selectedNodeId: nodeId }, false, 'focusOnNode');
          get().updateNode(nodeId, { isSelected: true });
        },

        resetCamera: () => {
          (set as any)({
            cameraTarget: null,
            cameraPosition: CAMERA_CONFIG.DEFAULT_POSITION,
            cameraNear: CAMERA_CONFIG.NEAR,
            cameraFar: CAMERA_CONFIG.FAR,
          }, false, 'resetCamera');
        },

        updateCameraClipping: (bounds) => {
          const { minX, maxX, minY, maxY, minZ, maxZ } = bounds;
          const size = Math.max(
            maxX - minX,
            maxY - minY,
            maxZ - minZ,
            100
          );
          
          const newNear = Math.max(size * 0.001, CAMERA_CONFIG.NEAR);
          const newFar = Math.max(size * 5, CAMERA_CONFIG.FAR);
          
          (set as any)({ cameraNear: newNear, cameraFar: newFar }, false, 'updateCameraClipping');
        },

        // Settings actions
        updateSettings: (newSettings) => {
          (set as any)((state: any) => ({
            settings: { ...state.settings, ...newSettings },
          }), false, 'updateSettings');
        },

        setMaxDepth: (depth) => {
          get().updateSettings({ maxDepth: depth });
          get().expandToDepth(depth);
        },

        toggleRenderFiles: () => {
          const { settings } = get();
          get().updateSettings({ renderFiles: !settings.renderFiles });
        },

        addExcludePattern: (pattern) => {
          const { settings } = get();
          if (!settings.excludePatterns.includes(pattern)) {
            get().updateSettings({
              excludePatterns: [...settings.excludePatterns, pattern],
            });
          }
        },

        removeExcludePattern: (pattern) => {
          const { settings } = get();
          get().updateSettings({
            excludePatterns: settings.excludePatterns.filter(p => p !== pattern),
          });
        },

        setRespectGitignore: (respect) => {
          get().updateSettings({ respectGitignore: respect });
        },

        togglePerformanceMode: () => {
          const { settings } = get();
          get().updateSettings({ performanceMode: !settings.performanceMode });
        },

        reapplyLayout: () => {
          const { nodes, edges, rootId, settings } = get();
          if (!rootId || nodes.size === 0) return;
          
          try {
            // Apply layout algorithm
            const { applyLayout } = require('@/engine/layout/layoutManager');
            const layoutedNodes = applyLayout(nodes, edges, rootId, settings.layoutAlgorithm);
            
            // Validate positions - filter out NaN values
            const validatedNodes = new Map<string, GraphNode>();
            layoutedNodes.forEach((node: GraphNode, id: string) => {
              if (
                !isNaN(node.x) && isFinite(node.x) &&
                !isNaN(node.y) && isFinite(node.y) &&
                !isNaN(node.z) && isFinite(node.z)
              ) {
                validatedNodes.set(id, node);
              } else {
                // Keep original position if new position is invalid
                const originalNode = nodes.get(id);
                if (originalNode) {
                  validatedNodes.set(id, originalNode);
                }
              }
            });
            
            // Update nodes with new positions
            (set as any)({ nodes: validatedNodes }, false, 'reapplyLayout');
            
            // Auto-fit view
            setTimeout(() => get().fitView(), 100);
          } catch (error) {
            console.error('Failed to reapply layout:', error);
          }
        },

        // Panel actions
        setPanelState: (state) => (set as any)({ panelState: state }, false, 'setPanelState'),
        setActivePanelTab: (tab) => (set as any)({ activePanelTab: tab }, false, 'setActivePanelTab'),
        setPanelWidth: (width) => (set as any)({ panelWidth: width }, false, 'setPanelWidth'),
        setPanelSide: (side) => (set as any)({ panelSide: side }, false, 'setPanelSide'),
        
        togglePanel: () => {
          const { panelState } = get();
          if (panelState === 'collapsed') {
            (set as any)({ panelState: 'expanded' });
          } else {
            (set as any)({ panelState: 'collapsed' });
          }
        },

        // Stats actions
        updateStats: (updates) => {
          (set as any)((state: any) => ({
            stats: { ...state.stats, ...updates },
          }), false, 'updateStats');
        },
        setLayoutComputing: (computing) => (set as any)({ isLayoutComputing: computing }),

        // Search actions
        setSearchQuery: (query) => {
          (set as any)({ searchQuery: query });
          if (query) {
            get().highlightSearchResults();
          } else {
            get().clearSearch();
          }
        },

        highlightSearchResults: () => {
          const { nodes, searchQuery } = get();
          if (!searchQuery) return;
          
          const results: string[] = [];
          const updates = new Map<string, Partial<GraphNode>>();
          const lowerQuery = searchQuery.toLowerCase();
          
          const nodesArray = Array.from(nodes.entries());
          for (const [id, node] of nodesArray) {
            const matches = node.name.toLowerCase().includes(lowerQuery);
            updates.set(id, { isHighlighted: matches, isDimmed: !matches });
            if (matches) results.push(id);
          }
          
          (set as any)({ searchResults: results });
          get().updateNodes(updates);
        },

        clearSearch: () => {
          const { nodes } = get();
          const updates = new Map<string, Partial<GraphNode>>();
          
          const nodesArray = Array.from(nodes.entries());
          for (const [id] of nodesArray) {
            updates.set(id, { isHighlighted: false, isDimmed: false });
          }
          
          (set as any)({ searchQuery: '', searchResults: [] });
          get().updateNodes(updates);
        },

        // Command palette
        toggleCommandPalette: () => {
          (set as any)((state: any) => ({ showCommandPalette: !state.showCommandPalette }));
        },
        setCommandPalette: (show) => (set as any)({ showCommandPalette: show }),

        // Loading actions
        setLoading: (loading, progress = 0, message = '') => {
          (set as any)({ 
            isLoading: loading, 
            loadingProgress: progress,
            loadingMessage: message,
          });
        },

        setError: (error) => (set as any)({ error }),
        setSource: (source) => (set as any)({ source }),

        // Reset
        reset: () => (set as any)(initialState),

        // Helpers
        applyFocusMode: (focusedId) => {
          const { nodes, edges } = get();
          const focused = nodes.get(focusedId);
          if (!focused) return;
          
          const descendantIds = new Set<string>();
          const addDescendants = (nodeId: string) => {
            const edgesArray = Array.from(edges.values());
            for (const edge of edgesArray) {
              if (edge.sourceId === nodeId) {
                descendantIds.add(edge.targetId);
                addDescendants(edge.targetId);
              }
            }
          };
          addDescendants(focusedId);
          
          const ancestorIds = new Set<string>();
          let current = focused;
          while (current) {
            const parentEdge = Array.from(edges.values()).find(e => e.targetId === current!.id);
            if (parentEdge) {
              ancestorIds.add(parentEdge.sourceId);
              const parentNode = nodes.get(parentEdge.sourceId);
              if (!parentNode) break;
              current = parentNode;
            } else {
              break;
            }
          }
          
          const updates = new Map<string, Partial<GraphNode>>();
          const nodesArray = Array.from(nodes.entries());
          for (const [id] of nodesArray) {
            const keep = id === focusedId || descendantIds.has(id) || ancestorIds.has(id);
            updates.set(id, { isDimmed: !keep });
          }
          
          get().updateNodes(updates);
        },

        clearDimming: () => {
          const { nodes } = get();
          const updates = new Map<string, Partial<GraphNode>>();
          
          const nodesArray = Array.from(nodes.entries());
          for (const [id] of nodesArray) {
            updates.set(id, { isDimmed: false });
          }
          
          get().updateNodes(updates);
        },

        getChildren: (nodeId) => {
          const { nodes, edges } = get();
          const children: GraphNode[] = [];
          const edgesArray = Array.from(edges.values());
          for (const edge of edgesArray) {
            if (edge.sourceId === nodeId && edge.type === 'parent-child') {
              const child = nodes.get(edge.targetId);
              if (child) children.push(child);
            }
          }
          return children;
        },

        getParent: (nodeId) => {
          const { nodes, edges } = get();
          const parentEdge = Array.from(edges.values()).find(
            e => e.targetId === nodeId && e.type === 'parent-child'
          );
          return parentEdge ? nodes.get(parentEdge.sourceId) || null : null;
        },

        getSiblings: (nodeId) => {
          const parent = get().getParent(nodeId);
          if (!parent) return [];
          return get().getChildren(parent.id).filter(n => n.id !== nodeId);
        },

        getDescendants: (nodeId) => {
          const { nodes, edges } = get();
          const descendants: GraphNode[] = [];
          
          const collect = (id: string) => {
            const edgesArray = Array.from(edges.values());
            for (const edge of edgesArray) {
              if (edge.sourceId === id && edge.type === 'parent-child') {
                const child = nodes.get(edge.targetId);
                if (child) {
                  descendants.push(child);
                  collect(edge.targetId);
                }
              }
            }
          };
          collect(nodeId);
          return descendants;
        },

        getAncestors: (nodeId) => {
          const { nodes, edges } = get();
          const ancestors: GraphNode[] = [];
          
          let currentId: string | null = nodeId;
          while (currentId) {
            const parentEdge = Array.from(edges.values()).find(
              e => e.targetId === currentId && e.type === 'parent-child'
            );
            if (!parentEdge) break;
            
            const parent = nodes.get(parentEdge.sourceId);
            if (!parent) break;
            
            ancestors.push(parent);
            currentId = parent.id;
          }
          
          return ancestors;
        },

        // Focus Route (new)
        getFocusRouteNodes: (nodeId) => {
          const { nodes, edges } = get();
          const routeNodes = new Set<string>();
          
          // Always include the selected node
          routeNodes.add(nodeId);
          
          // Get ancestors (path from root)
          let currentId: string | null = nodeId;
          while (currentId) {
            const parentEdge = Array.from(edges.values()).find(
              e => e.targetId === currentId && e.type === 'parent-child'
            );
            if (!parentEdge) break;
            routeNodes.add(parentEdge.sourceId);
            currentId = parentEdge.sourceId;
          }
          
          // Get descendants (subtree) if it's a folder
          const node = nodes.get(nodeId);
          if (node?.type === 'directory') {
            const addDescendants = (id: string) => {
              const edgesArray = Array.from(edges.values());
              for (const edge of edgesArray) {
                if (edge.sourceId === id && edge.type === 'parent-child') {
                  routeNodes.add(edge.targetId);
                  addDescendants(edge.targetId);
                }
              }
            };
            addDescendants(nodeId);
          }
          
          return routeNodes;
        },

        applyFocusRoute: (nodeId) => {
          const { nodes, settings } = get();
          
          if (!nodeId || !settings.focusRouteMode) {
            get().clearDimming();
            return;
          }
          
          const routeNodes = get().getFocusRouteNodes(nodeId);
          
          const updates = new Map<string, Partial<GraphNode>>();
          const nodesArray = Array.from(nodes.entries());
          
          for (const [id, node] of nodesArray) {
            const inRoute = routeNodes.has(id);
            const isSelected = id === nodeId; // Selected node is NEVER dimmed
            
            // CRITICAL: Selected node must ALWAYS be bright and visible
            if (isSelected) {
              updates.set(id, { isDimmed: false, isVisible: true });
            } else if (settings.hideOthers && !inRoute) {
              // Hide nodes outside route
              updates.set(id, { isDimmed: false, isVisible: false });
            } else if (!inRoute) {
              // Dim nodes outside route
              updates.set(id, { isDimmed: true });
            } else {
              // Keep route nodes visible and not dimmed
              updates.set(id, { isDimmed: false, isVisible: true });
            }
          }
          
          get().updateNodes(updates);
        },

        toggleFocusRouteMode: () => {
          const { settings, selectedNodeId } = get();
          const newMode = !settings.focusRouteMode;
          get().updateSettings({ focusRouteMode: newMode });
          
          if (newMode && selectedNodeId) {
            get().applyFocusRoute(selectedNodeId);
          } else {
            get().clearDimming();
          }
        },

        toggleHideOthers: () => {
          const { settings, selectedNodeId } = get();
          const newHide = !settings.hideOthers;
          get().updateSettings({ hideOthers: newHide });
          
          if (selectedNodeId) {
            get().applyFocusRoute(selectedNodeId);
          }
        },

        // Adapter actions
        setFileAdapter: (adapter: FileSystemAdapter | null) => (set as any)({ fileAdapter: adapter }),

        readFileText: async (path: string, offset?: number, length?: number) => {
          const { fileAdapter } = get();
          if (!fileAdapter) {
            throw new Error('No file adapter active');
          }
          
          try {
            const bytes = await fileAdapter.readFile(path, offset, length);
            const decoder = new TextDecoder('utf-8');
            return decoder.decode(bytes);
          } catch (error) {
            console.error('Failed to read file:', error);
            throw error;
          }
        },
      }),
      {
        name: 'folderverse-graph-v2',
        partialize: (state) => ({
          settings: state.settings,
          panelState: state.panelState,
          panelWidth: state.panelWidth,
          panelSide: state.panelSide,
          activePanelTab: state.activePanelTab,
        }),
      }
    )
  )
);

// Helper to compute graph stats
function computeStats(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>
): GraphStats {
  let totalFolders = 0;
  let totalFiles = 0;
  let maxDepth = 0;
  const extensionCounts = new Map<string, number>();
  const mimeGroupCounts = new Map<string, number>();
  const folderSizes: Array<{ id: string; name: string; size: number; count: number }> = [];
  
  const nodesArray = Array.from(nodes.values());
  for (const node of nodesArray) {
    if (node.type === 'directory') {
      totalFolders++;
      folderSizes.push({
        id: node.id,
        name: node.name,
        size: node.size_bytes || 0,
        count: node.descendantCount,
      });
    } else {
      totalFiles++;
    }
    
    maxDepth = Math.max(maxDepth, node.depth);
    
    if (node.extension) {
      extensionCounts.set(node.extension, (extensionCounts.get(node.extension) || 0) + 1);
    }
    
    if (node.mimeGroup) {
      mimeGroupCounts.set(node.mimeGroup, (mimeGroupCounts.get(node.mimeGroup) || 0) + 1);
    }
  }
  
  // Sort folders by count (descending)
  folderSizes.sort((a, b) => b.count - a.count);
  
  return {
    totalNodes: nodes.size,
    totalFolders,
    totalFiles,
    totalEdges: edges.size,
    visibleNodes: 0,
    maxDepth,
    indexTime: 0,
    extensionCounts,
    mimeGroupCounts,
    largestFolders: folderSizes.slice(0, 10),
    lastLayoutTime: 0,
    lastFrameTime: 0,
    averageFps: 60,
  };
}
