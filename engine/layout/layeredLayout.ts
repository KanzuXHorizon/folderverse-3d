/**
 * Layered Layout - Each depth is a separate horizontal layer
 * Perfect for visualizing hierarchical structures
 */

import type { GraphNode, GraphEdge } from '@/types';
import { LAYOUT_CONFIG } from '@/constants';

export interface LayeredLayoutConfig {
  LAYER_HEIGHT: number;        // Vertical distance between layers
  NODE_SPACING: number;         // Horizontal spacing between nodes
  RADIAL_SPACING: boolean;      // Use radial arrangement within layer
  LAYER_RADIUS_BASE: number;    // Base radius for radial layers
  LAYER_RADIUS_INCREMENT: number; // Radius increase per depth
}

const DEFAULT_CONFIG: LayeredLayoutConfig = {
  LAYER_HEIGHT: 200,
  NODE_SPACING: 120,           // Increased from 80
  RADIAL_SPACING: true,
  LAYER_RADIUS_BASE: 150,
  LAYER_RADIUS_INCREMENT: 100,
};

/**
 * Compute layered layout
 * Each depth level is positioned on a separate Y layer
 */
export function computeLayeredLayout(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>,
  rootId: string,
  config: Partial<LayeredLayoutConfig> = {}
): Map<string, GraphNode> {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const updatedNodes = new Map(nodes);
  
  // Group nodes by depth
  const depthLayers = new Map<number, GraphNode[]>();
  let maxDepth = 0;
  
  nodes.forEach(node => {
    const layer = depthLayers.get(node.depth) || [];
    layer.push(node);
    depthLayers.set(node.depth, layer);
    maxDepth = Math.max(maxDepth, node.depth);
  });
  
  // Position each layer
  depthLayers.forEach((layerNodes, depth) => {
    const y = -depth * cfg.LAYER_HEIGHT; // Negative Y = going down
    
    if (cfg.RADIAL_SPACING) {
      // Radial arrangement within layer
      positionLayerRadial(updatedNodes, layerNodes, y, depth, cfg);
    } else {
      // Grid arrangement within layer
      positionLayerGrid(updatedNodes, layerNodes, y, cfg);
    }
  });
  
  return updatedNodes;
}

/**
 * Position nodes in a layer using radial arrangement
 */
function positionLayerRadial(
  updatedNodes: Map<string, GraphNode>,
  layerNodes: GraphNode[],
  y: number,
  depth: number,
  config: LayeredLayoutConfig
) {
  if (layerNodes.length === 0) return;
  
  // Root at center
  if (depth === 0) {
    const root = layerNodes[0];
    updatedNodes.set(root.id, { ...root, x: 0, y: 0, z: 0 });
    return;
  }
  
  // Use grid layout for better spacing and no overlap
  const cols = Math.ceil(Math.sqrt(layerNodes.length * 1.5)); // More spread out
  const rows = Math.ceil(layerNodes.length / cols);
  
  const spacing = config.NODE_SPACING * 1.5; // Extra spacing
  const totalWidth = (cols - 1) * spacing;
  const totalDepth = (rows - 1) * spacing;
  
  const startX = -totalWidth / 2;
  const startZ = -totalDepth / 2;
  
  // Separate folders and files
  const folders = layerNodes.filter(n => n.type === 'directory');
  const files = layerNodes.filter(n => n.type === 'file');
  
  let index = 0;
  
  // Position folders first
  folders.forEach((node) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    
    const x = startX + col * spacing;
    const z = startZ + row * spacing;
    
    updatedNodes.set(node.id, { ...node, x, y, z });
    index++;
  });
  
  // Position files (slightly lower Y)
  files.forEach((node) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    
    const x = startX + col * spacing;
    const z = startZ + row * spacing;
    
    updatedNodes.set(node.id, { ...node, x, y: y - 30, z });
    index++;
  });
}

/**
 * Position nodes in a layer using grid arrangement
 */
function positionLayerGrid(
  updatedNodes: Map<string, GraphNode>,
  layerNodes: GraphNode[],
  y: number,
  config: LayeredLayoutConfig
) {
  if (layerNodes.length === 0) return;
  
  // Calculate grid dimensions
  const cols = Math.ceil(Math.sqrt(layerNodes.length));
  const rows = Math.ceil(layerNodes.length / cols);
  
  const totalWidth = (cols - 1) * config.NODE_SPACING;
  const totalDepth = (rows - 1) * config.NODE_SPACING;
  
  const startX = -totalWidth / 2;
  const startZ = -totalDepth / 2;
  
  layerNodes.forEach((node, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    
    const x = startX + col * config.NODE_SPACING;
    const z = startZ + row * config.NODE_SPACING;
    
    updatedNodes.set(node.id, { ...node, x, y, z });
  });
}

/**
 * Get layer color based on depth
 * Each layer gets a distinct color
 */
export function getLayerColor(depth: number): { hex: number; css: string; name: string } {
  const colors = [
    { hex: 0x6366f1, css: '#6366f1', name: 'Indigo' },      // Depth 0
    { hex: 0x8b5cf6, css: '#8b5cf6', name: 'Violet' },      // Depth 1
    { hex: 0xa855f7, css: '#a855f7', name: 'Purple' },      // Depth 2
    { hex: 0xd946ef, css: '#d946ef', name: 'Fuchsia' },     // Depth 3
    { hex: 0xec4899, css: '#ec4899', name: 'Pink' },        // Depth 4
    { hex: 0xf43f5e, css: '#f43f5e', name: 'Rose' },        // Depth 5
    { hex: 0xf97316, css: '#f97316', name: 'Orange' },      // Depth 6
    { hex: 0xfbbf24, css: '#fbbf24', name: 'Amber' },       // Depth 7
    { hex: 0xa3e635, css: '#a3e635', name: 'Lime' },        // Depth 8
    { hex: 0x4ade80, css: '#4ade80', name: 'Green' },       // Depth 9
    { hex: 0x2dd4bf, css: '#2dd4bf', name: 'Teal' },        // Depth 10
    { hex: 0x22d3ee, css: '#22d3ee', name: 'Cyan' },        // Depth 11
    { hex: 0x38bdf8, css: '#38bdf8', name: 'Sky' },         // Depth 12
    { hex: 0x60a5fa, css: '#60a5fa', name: 'Blue' },        // Depth 13
    { hex: 0x818cf8, css: '#818cf8', name: 'Indigo' },      // Depth 14
    { hex: 0xa78bfa, css: '#a78bfa', name: 'Violet' },      // Depth 15
  ];
  
  return colors[depth % colors.length];
}

/**
 * Get all unique depths in the graph
 */
export function getGraphDepths(nodes: Map<string, GraphNode>): number[] {
  const depths = new Set<number>();
  nodes.forEach(node => depths.add(node.depth));
  return Array.from(depths).sort((a, b) => a - b);
}

/**
 * Filter nodes by visible depth range
 */
export function filterNodesByDepthRange(
  nodes: Map<string, GraphNode>,
  minDepth: number,
  maxDepth: number
): Set<string> {
  const visibleIds = new Set<string>();
  
  nodes.forEach((node, id) => {
    if (node.depth >= minDepth && node.depth <= maxDepth) {
      visibleIds.add(id);
    }
  });
  
  return visibleIds;
}
