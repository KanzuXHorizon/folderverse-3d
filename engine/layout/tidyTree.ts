/**
 * Production-Grade Tree Layout Engine
 * Reingold-Tilford Tidy Tree + Collision Detection + Adaptive Spacing
 */

import type { GraphNode, GraphEdge } from '@/types';
import { LAYOUT_CONFIG } from '@/constants';

interface LayoutNode {
  id: string;
  x: number;
  y: number;
  z: number;
  depth: number;
  type: 'folder' | 'file' | 'cluster';
  width: number;
  subtreeWeight: number;
  children: LayoutNode[];
  parent: LayoutNode | null;
  mod: number;
  prelim: number;
  change: number;
  shift: number;
  thread: LayoutNode | null;
  ancestor: LayoutNode;
  leftMostSibling: LayoutNode | null;
}

export interface LayoutResult {
  positions: Map<string, { x: number; y: number; z: number; lane: 'folder' | 'file' }>;
  bounds: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number };
  collisionCount: number;
}

export class TidyTreeLayoutEngine {
  private nodeMap = new Map<string, LayoutNode>();
  private root: LayoutNode | null = null;
  private config = LAYOUT_CONFIG;
  private collisionCount = 0;

  /**
   * Main entry: Calculate layout with collision detection
   */
  calculate(
    nodes: Map<string, GraphNode>,
    edges: Map<string, GraphEdge>,
    rootId: string,
    options?: { renderFiles?: boolean }
  ): LayoutResult {
    this.nodeMap.clear();
    this.collisionCount = 0;

    // Build tree structure from edges
    this.buildTreeFromEdges(nodes, edges, rootId);

    if (!this.root) {
      return {
        positions: new Map(),
        bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 },
        collisionCount: 0,
      };
    }

    // Calculate subtree weights for adaptive spacing
    this.calculateSubtreeWeights(this.root);

    // Tidy tree algorithm (two-pass)
    this.firstWalk(this.root);
    this.secondWalk(this.root, 0);

    // Apply to 3D world coordinates
    const positions = this.applyWorldCoordinates(nodes, options?.renderFiles ?? false);

    // Collision detection and resolution (multi-pass)
    for (let i = 0; i < this.config.COLLISION_ITERATIONS; i++) {
      const collisions = this.detectAndResolveCollisions(positions);
      this.collisionCount += collisions;
      if (collisions === 0) break;
    }

    // Calculate bounds
    const bounds = this.calculateBounds(positions);

    return {
      positions,
      bounds,
      collisionCount: this.collisionCount,
    };
  }

  /**
   * Build tree structure from graph edges (not paths)
   */
  private buildTreeFromEdges(
    nodes: Map<string, GraphNode>,
    edges: Map<string, GraphEdge>,
    rootId: string
  ): void {
    // Create layout nodes
    const nodesArray = Array.from(nodes.entries());
    for (const [id, node] of nodesArray) {
      this.nodeMap.set(id, {
        id,
        x: 0,
        y: 0,
        z: 0,
        depth: node.depth,
        type: node.type === 'directory' ? 'folder' : node.type === 'cluster' ? 'cluster' : 'file',
        width: this.calculateNodeWidth(node),
        subtreeWeight: 1,
        children: [],
        parent: null,
        mod: 0,
        prelim: 0,
        change: 0,
        shift: 0,
        thread: null,
        ancestor: null as any,
        leftMostSibling: null,
      });
    }

    this.root = this.nodeMap.get(rootId) || null;
    if (this.root) {
      this.root.ancestor = this.root;
    }

    // Build parent-child from edges
    const edgesArray = Array.from(edges.values());
    for (const edge of edgesArray) {
      if (edge.type !== 'parent-child') continue;

      const parent = this.nodeMap.get(edge.sourceId);
      const child = this.nodeMap.get(edge.targetId);

      if (parent && child) {
        parent.children.push(child);
        child.parent = parent;
        child.ancestor = child;
      }
    }

    // Sort children by name for stable ordering
    const allNodes = Array.from(this.nodeMap.values());
    for (const node of allNodes) {
      node.children.sort((a, b) => {
        const nodeA = nodes.get(a.id);
        const nodeB = nodes.get(b.id);
        return (nodeA?.name || '').localeCompare(nodeB?.name || '');
      });

      // Set leftMostSibling
      if (node.parent && node.parent.children.length > 1) {
        node.leftMostSibling = node.parent.children[0];
      }
    }
  }

  /**
   * Calculate node width based on size and type
   */
  private calculateNodeWidth(node: GraphNode): number {
    const baseSize = node.type === 'directory' ? 1.2 : 0.8;
    const scaleFactor = Math.log10(Math.max(node.descendantCount, 10)) / 2;
    return baseSize * scaleFactor;
  }

  /**
   * Calculate subtree weights for adaptive spacing
   */
  private calculateSubtreeWeights(node: LayoutNode): number {
    if (node.children.length === 0) {
      node.subtreeWeight = 1;
      return 1;
    }

    let totalWeight = 1;
    for (const child of node.children) {
      totalWeight += this.calculateSubtreeWeights(child);
    }

    node.subtreeWeight = totalWeight;
    return totalWeight;
  }

  /**
   * First walk: post-order traversal to calculate preliminary positions
   */
  private firstWalk(node: LayoutNode): void {
    if (node.children.length === 0) {
      // Leaf node
      if (node.leftMostSibling) {
        const spacing = this.getAdaptiveSpacing(node, node.leftMostSibling);
        node.prelim = node.leftMostSibling.prelim + spacing;
      } else {
        node.prelim = 0;
      }
    } else {
      // Internal node
      let defaultAncestor = node.children[0];

      for (const child of node.children) {
        this.firstWalk(child);
        defaultAncestor = this.apportion(child, defaultAncestor);
      }

      this.executeShifts(node);

      const midpoint = (node.children[0].prelim + node.children[node.children.length - 1].prelim) / 2;

      if (node.leftMostSibling) {
        const spacing = this.getAdaptiveSpacing(node, node.leftMostSibling);
        node.prelim = node.leftMostSibling.prelim + spacing;
        node.mod = node.prelim - midpoint;
      } else {
        node.prelim = midpoint;
      }
    }
  }

  /**
   * Second walk: pre-order traversal to apply modifiers
   */
  private secondWalk(node: LayoutNode, modSum: number): void {
    node.x = node.prelim + modSum;

    for (const child of node.children) {
      this.secondWalk(child, modSum + node.mod);
    }
  }

  /**
   * Apportion: handle overlapping subtrees
   */
  private apportion(node: LayoutNode, defaultAncestor: LayoutNode): LayoutNode {
    if (!node.leftMostSibling) {
      return defaultAncestor;
    }

    let leftSibling = node.leftMostSibling;
    let leftmost: LayoutNode | null = node;
    let rightmost: LayoutNode | null = node;
    let leftmostAncestor: LayoutNode | null = leftSibling;

    let moveDistance = 0;
    let modSumLeft = 0;
    let modSumRight = 0;

    while (leftmostAncestor && leftmost && rightmost && this.nextLeft(leftmost) && this.nextRight(rightmost)) {
      const nl = this.nextLeft(leftmost);
      const nr = this.nextRight(rightmost);
      const na = this.nextRight(leftmostAncestor);

      if (!nl || !nr || !na) break;

      leftmost = nl;
      rightmost = nr;
      leftmostAncestor = na;

      modSumRight += rightmost.mod;
      modSumLeft += leftmost.mod;

      const spacing = this.getAdaptiveSpacing(leftmostAncestor, leftmost);
      const distance = (leftmostAncestor.prelim + modSumRight) - (leftmost.prelim + modSumLeft) + spacing;

      if (distance > 0) {
        const ancestor = this.ancestor(leftmost, node, defaultAncestor);
        this.moveSubtree(ancestor, node, moveDistance + distance);
        moveDistance += distance;
      }
    }

    return defaultAncestor;
  }

  /**
   * Get adaptive spacing between nodes based on weights
   */
  private getAdaptiveSpacing(left: LayoutNode | null, right: LayoutNode | null): number {
    if (!this.config.ADAPTIVE_SPACING) {
      return this.config.SIBLING_GAP;
    }

    // Guard against null nodes
    if (!left || !right) {
      return this.config.SIBLING_GAP;
    }

    const leftWeight = left?.subtreeWeight ?? 1;
    const rightWeight = right?.subtreeWeight ?? 1;
    const avgWeight = (leftWeight + rightWeight) / 2;
    const weightBonus = Math.log10(Math.max(avgWeight, 1)) * this.config.WEIGHT_FACTOR;
    return this.config.SIBLING_GAP * (1 + weightBonus);
  }

  /**
   * Move a subtree by a given shift amount
   */
  private moveSubtree(left: LayoutNode, right: LayoutNode, shift: number): void {
    const subtrees = right.prelim - left.prelim;
    if (subtrees === 0) return;

    right.change -= shift / subtrees;
    right.shift += shift;
    left.change += shift / subtrees;
    right.prelim += shift;
    right.mod += shift;
  }

  /**
   * Execute accumulated shifts
   */
  private executeShifts(node: LayoutNode): void {
    let shift = 0;
    let change = 0;

    for (let i = node.children.length - 1; i >= 0; i--) {
      const child = node.children[i];
      child.prelim += shift;
      child.mod += shift;
      change += child.change;
      shift += child.shift + change;
    }
  }

  /**
   * Get next left node (for contour traversal)
   */
  private nextLeft(node: LayoutNode): LayoutNode | null {
    return node.children.length > 0 ? node.children[0] : node.thread;
  }

  /**
   * Get next right node (for contour traversal)
   */
  private nextRight(node: LayoutNode): LayoutNode | null {
    return node.children.length > 0 ? node.children[node.children.length - 1] : node.thread;
  }

  /**
   * Find ancestor for apportioning
   */
  private ancestor(left: LayoutNode, node: LayoutNode, defaultAncestor: LayoutNode): LayoutNode {
    if (left.parent === node.parent) {
      return left.ancestor;
    }
    return defaultAncestor;
  }

  /**
   * Apply world coordinates with lane separation
   */
  private applyWorldCoordinates(
    nodes: Map<string, GraphNode>,
    renderFiles: boolean
  ): Map<string, { x: number; y: number; z: number; lane: 'folder' | 'file' }> {
    const positions = new Map<string, { x: number; y: number; z: number; lane: 'folder' | 'file' }>();

    const layoutNodes = Array.from(this.nodeMap.entries());
    for (const [id, layoutNode] of layoutNodes) {
      const graphNode = nodes.get(id);
      if (!graphNode) continue;

      // Determine lane
      const isFolder = layoutNode.type === 'folder' || layoutNode.type === 'cluster';
      const lane: 'folder' | 'file' = isFolder ? 'folder' : 'file';

      // Calculate Y position based on lane
      const laneY = isFolder ? this.config.FOLDER_LANE_Y : this.config.FILE_LANE_Y;

      // Scale X and set Z based on depth
      const x = layoutNode.x * this.config.SIBLING_GAP;
      const y = laneY;
      const z = -layoutNode.depth * this.config.DEPTH_GAP;

      positions.set(id, { x, y, z, lane });
    }

    return positions;
  }

  /**
   * Detect and resolve collisions between nodes at the same depth
   */
  private detectAndResolveCollisions(
    positions: Map<string, { x: number; y: number; z: number; lane: 'folder' | 'file' }>
  ): number {
    let collisionCount = 0;

    // Group by depth and lane
    const byDepthAndLane = new Map<string, Array<{ id: string; x: number; width: number }>>();

    const positionsArray = Array.from(positions.entries());
    for (const [id, pos] of positionsArray) {
      const layoutNode = this.nodeMap.get(id);
      if (!layoutNode) continue;

      const key = `${pos.z}_${pos.lane}`;
      if (!byDepthAndLane.has(key)) {
        byDepthAndLane.set(key, []);
      }

      byDepthAndLane.get(key)!.push({
        id,
        x: pos.x,
        width: layoutNode.width * this.config.SIBLING_GAP * 0.5,
      });
    }

    // Check each depth/lane group for collisions
    const groups = Array.from(byDepthAndLane.values());
    for (const group of groups) {
      // Sort by X position
      group.sort((a, b) => a.x - b.x);

      // Check adjacent pairs
      for (let i = 0; i < group.length - 1; i++) {
        const left = group[i];
        const right = group[i + 1];

        const distance = right.x - left.x;
        const minDistance = this.config.MIN_NODE_DISTANCE;

        if (distance < minDistance) {
          collisionCount++;

          // Resolve by pushing apart (stable: maintain relative order)
          const overlap = minDistance - distance;
          const pushLeft = overlap * 0.5;
          const pushRight = overlap * 0.5;

          // Update positions
          const leftPos = positions.get(left.id)!;
          const rightPos = positions.get(right.id)!;

          leftPos.x -= pushLeft;
          rightPos.x += pushRight;

          // Update group array for next iteration
          left.x -= pushLeft;
          right.x += pushRight;
        }
      }
    }

    return collisionCount;
  }

  /**
   * Calculate bounding box
   */
  private calculateBounds(
    positions: Map<string, { x: number; y: number; z: number; lane: 'folder' | 'file' }>
  ): { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number } {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    const positionsArray = Array.from(positions.values());
    for (const pos of positionsArray) {
      minX = Math.min(minX, pos.x);
      maxX = Math.max(maxX, pos.x);
      minY = Math.min(minY, pos.y);
      maxY = Math.max(maxY, pos.y);
      minZ = Math.min(minZ, pos.z);
      maxZ = Math.max(maxZ, pos.z);
    }

    // Add padding
    const padding = this.config.SIBLING_GAP;
    return {
      minX: minX - padding,
      maxX: maxX + padding,
      minY: minY - padding,
      maxY: maxY + padding,
      minZ: minZ - padding,
      maxZ: maxZ + padding,
    };
  }
}

/**
 * Factory function
 */
export function createTidyTreeLayout(): TidyTreeLayoutEngine {
  return new TidyTreeLayoutEngine();
}

// Need to import LOD_CONFIG for the store - adding here for reference
const LOD_CONFIG = {
  LABEL_VISIBLE_DISTANCE: 600,
  DETAIL_DISTANCE: 500,
  ICON_DISTANCE: 700,
  HIDE_DISTANCE: 2000,
  FADE_START: 1000,
  MAX_LABELS: 50,
  LABEL_FADE_DISTANCE: 800,
};
