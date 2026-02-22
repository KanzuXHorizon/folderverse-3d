/**
 * Layout Manager - Unified interface for multiple layout algorithms
 */

import type { GraphNode, GraphEdge } from '@/types';
import { LAYOUT_CONFIG } from '@/constants';
import { createRadialLayout } from './radialLayout';
import { TidyTreeLayoutEngine } from './tidyTree';
import { computeLayeredLayout } from './layeredLayout';

export type LayoutAlgorithm = 'hierarchical' | 'radial' | 'force' | 'tree' | 'circular' | 'layered';

/**
 * Apply layout algorithm to graph nodes
 */
export function applyLayout(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>,
  rootId: string,
  algorithm: LayoutAlgorithm = 'hierarchical'
): Map<string, GraphNode> {
  switch (algorithm) {
    case 'hierarchical':
      return applyHierarchicalLayout(nodes, edges, rootId);
    case 'radial':
      return applyRadialLayout(nodes, edges, rootId);
    case 'tree':
      return applyTreeLayout(nodes, edges, rootId);
    case 'circular':
      return applyCircularLayout(nodes, edges, rootId);
    case 'force':
      return applyForceLayout(nodes, edges, rootId);
    case 'layered':
      return computeLayeredLayout(nodes, edges, rootId);
    default:
      return applyHierarchicalLayout(nodes, edges, rootId);
  }
}

/**
 * Radial layout wrapper
 */
function applyRadialLayout(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>,
  rootId: string
): Map<string, GraphNode> {
  const engine = createRadialLayout();
  const result = engine.calculate(nodes, edges, rootId);
  
  const updatedNodes = new Map(nodes);
  result.positions.forEach((pos, nodeId) => {
    const node = updatedNodes.get(nodeId);
    if (node) {
      updatedNodes.set(nodeId, { ...node, x: pos.x, y: pos.y, z: pos.z });
    }
  });
  
  return updatedNodes;
}

/**
 * Tree layout wrapper
 */
function applyTreeLayout(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>,
  rootId: string
): Map<string, GraphNode> {
  const engine = new TidyTreeLayoutEngine();
  const result = engine.calculate(nodes, edges, rootId);
  
  const updatedNodes = new Map(nodes);
  result.positions.forEach((pos, nodeId) => {
    const node = updatedNodes.get(nodeId);
    if (node) {
      updatedNodes.set(nodeId, { ...node, x: pos.x, y: pos.y, z: pos.z });
    }
  });
  
  return updatedNodes;
}

/**
 * Hierarchical layout (current default)
 * Depth-based with collision avoidance
 */
function applyHierarchicalLayout(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>,
  rootId: string
): Map<string, GraphNode> {
  const config = LAYOUT_CONFIG.hierarchical;
  const updatedNodes = new Map(nodes);
  
  // Position root at origin
  const root = updatedNodes.get(rootId);
  if (!root) return updatedNodes;
  
  updatedNodes.set(rootId, { ...root, x: 0, y: 0, z: 0 });
  
  // Build parent-child relationships
  const childrenMap = new Map<string, string[]>();
  edges.forEach(edge => {
    if (edge.type === 'parent-child') {
      const children = childrenMap.get(edge.sourceId) || [];
      children.push(edge.targetId);
      childrenMap.set(edge.sourceId, children);
    }
  });
  
  // BFS layout
  const queue: string[] = [rootId];
  const positioned = new Set<string>([rootId]);
  
  while (queue.length > 0) {
    const parentId = queue.shift()!;
    const parent = updatedNodes.get(parentId);
    if (!parent) continue;
    
    const children = childrenMap.get(parentId) || [];
    if (children.length === 0) continue;
    
    // Calculate positions for children
    const totalWidth = (children.length - 1) * config.SIBLING_GAP;
    const startX = parent.x - totalWidth / 2;
    
    children.forEach((childId, index) => {
      const child = updatedNodes.get(childId);
      if (!child || positioned.has(childId)) return;
      
      const x = startX + index * config.SIBLING_GAP;
      const y = child.type === 'directory' ? config.FOLDER_LANE_Y : config.FILE_LANE_Y;
      const z = parent.z + config.DEPTH_GAP;
      
      updatedNodes.set(childId, { ...child, x, y, z });
      positioned.add(childId);
      queue.push(childId);
    });
  }
  
  // Collision avoidance
  for (let iter = 0; iter < config.COLLISION_ITERATIONS; iter++) {
    const nodesArray = Array.from(updatedNodes.values());
    
    for (let i = 0; i < nodesArray.length; i++) {
      for (let j = i + 1; j < nodesArray.length; j++) {
        const n1 = nodesArray[i];
        const n2 = nodesArray[j];
        
        const dx = n2.x - n1.x;
        const dy = n2.y - n1.y;
        const dz = n2.z - n1.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        if (dist < config.MIN_NODE_DISTANCE && dist > 0) {
          const push = (config.MIN_NODE_DISTANCE - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;
          
          updatedNodes.set(n1.id, {
            ...n1,
            x: n1.x - nx * push,
            y: n1.y - ny * push,
            z: n1.z - nz * push,
          });
          
          updatedNodes.set(n2.id, {
            ...n2,
            x: n2.x + nx * push,
            y: n2.y + ny * push,
            z: n2.z + nz * push,
          });
        }
      }
    }
  }
  
  return updatedNodes;
}

/**
 * Circular layout - nodes arranged in circles by depth
 */
function applyCircularLayout(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>,
  rootId: string
): Map<string, GraphNode> {
  const config = LAYOUT_CONFIG.circular;
  const updatedNodes = new Map(nodes);
  
  // Group nodes by depth
  const depthGroups = new Map<number, GraphNode[]>();
  nodes.forEach(node => {
    const group = depthGroups.get(node.depth) || [];
    group.push(node);
    depthGroups.set(node.depth, group);
  });
  
  // Position each depth level in a circle
  depthGroups.forEach((group, depth) => {
    const radius = depth === 0 ? 0 : config.INNER_RADIUS + depth * config.RADIUS_INCREMENT;
    const angleStep = (2 * Math.PI) / Math.max(group.length, 1);
    
    group.forEach((node, index) => {
      if (depth === 0) {
        // Root at center
        updatedNodes.set(node.id, { ...node, x: 0, y: 0, z: 0 });
      } else {
        const angle = index * angleStep + config.ANGULAR_OFFSET;
        const x = radius * Math.cos(angle);
        const z = radius * Math.sin(angle);
        const y = node.type === 'directory' ? 20 : -20;
        
        updatedNodes.set(node.id, { ...node, x, y, z });
      }
    });
  });
  
  return updatedNodes;
}

/**
 * Force-directed layout (simplified physics simulation)
 */
function applyForceLayout(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>,
  rootId: string
): Map<string, GraphNode> {
  const config = LAYOUT_CONFIG.force;
  const updatedNodes = new Map(nodes);
  
  // Initialize random positions
  nodes.forEach(node => {
    if (node.id === rootId) {
      updatedNodes.set(node.id, { ...node, x: 0, y: 0, z: 0 });
    } else {
      const angle = Math.random() * 2 * Math.PI;
      const radius = 100 + Math.random() * 200;
      updatedNodes.set(node.id, {
        ...node,
        x: radius * Math.cos(angle),
        y: (Math.random() - 0.5) * 100,
        z: radius * Math.sin(angle),
      });
    }
  });
  
  // Simulate forces (simplified - 50 iterations)
  for (let iter = 0; iter < 50; iter++) {
    const forces = new Map<string, { x: number; y: number; z: number }>();
    
    // Initialize forces
    nodes.forEach(node => {
      forces.set(node.id, { x: 0, y: 0, z: 0 });
    });
    
    // Repulsion between all nodes
    const nodesArray = Array.from(updatedNodes.values());
    for (let i = 0; i < nodesArray.length; i++) {
      for (let j = i + 1; j < nodesArray.length; j++) {
        const n1 = nodesArray[i];
        const n2 = nodesArray[j];
        
        const dx = n2.x - n1.x;
        const dy = n2.y - n1.y;
        const dz = n2.z - n1.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        
        const force = config.CHARGE_STRENGTH / (dist * dist);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        const fz = (dz / dist) * force;
        
        const f1 = forces.get(n1.id)!;
        const f2 = forces.get(n2.id)!;
        
        f1.x -= fx;
        f1.y -= fy;
        f1.z -= fz;
        f2.x += fx;
        f2.y += fy;
        f2.z += fz;
      }
    }
    
    // Attraction along edges
    edges.forEach(edge => {
      if (edge.type !== 'parent-child') return;
      
      const source = updatedNodes.get(edge.sourceId);
      const target = updatedNodes.get(edge.targetId);
      if (!source || !target) return;
      
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const dz = target.z - source.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      
      const force = (dist - config.LINK_DISTANCE) * config.LINK_STRENGTH;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      const fz = (dz / dist) * force;
      
      const fs = forces.get(source.id)!;
      const ft = forces.get(target.id)!;
      
      fs.x += fx;
      fs.y += fy;
      fs.z += fz;
      ft.x -= fx;
      ft.y -= fy;
      ft.z -= fz;
    });
    
    // Apply forces
    updatedNodes.forEach((node, id) => {
      if (id === rootId) return; // Keep root fixed
      
      const force = forces.get(id)!;
      const vx = force.x * config.VELOCITY_DECAY;
      const vy = force.y * config.VELOCITY_DECAY;
      const vz = force.z * config.VELOCITY_DECAY;
      
      updatedNodes.set(id, {
        ...node,
        x: node.x + vx,
        y: node.y + vy,
        z: node.z + vz,
      });
    });
  }
  
  return updatedNodes;
}
