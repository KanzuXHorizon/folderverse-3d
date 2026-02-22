/**
 * Radial Spherical Layout Engine for Folderverse
 * ─────────────────────────────────────────────
 * Produces a true 3D "cone-tree / mindmap" layout:
 *   • Root at world origin (0, 0, 0)
 *   • Depth-1 children fanned 360° around the root on the XZ plane
 *   • Deeper levels use a shrinking cone half-angle so subtrees
 *     don't overlap each other
 *   • Y axis adds a downward step per depth so the tree "droops"
 *     like a real mind-map viewed from above at a slight angle
 *   • A small Y jitter (golden-ratio based) breaks the flat-plane
 *     degeneracy and gives a genuine 3D feel
 *
 * Result: rotating the camera 360° always shows distinct branches.
 */

import type { GraphNode, GraphEdge } from '@/types';

// ─── Config ───────────────────────────────────────────────────────────────────

export interface RadialLayoutConfig {
  /** Distance between depth levels (radius grows per depth) */
  depthRadius: number;
  /** Minimum arc length between siblings (world units) */
  minSiblingSpacing: number;
  /** Max cone half-angle at root (radians). 2×π = full sphere. */
  rootConeAngle: number;
  /** How much the cone narrows per depth level (factor 0-1) */
  coneNarrowFactor: number;
  /** Y drop per depth level */
  yDropPerDepth: number;
  /** Slight random Y jitter to break coplanarity */
  yJitter: number;
}

const DEFAULT_CONFIG: RadialLayoutConfig = {
  depthRadius: 220,
  minSiblingSpacing: 80,
  rootConeAngle: Math.PI * 2, // full 360° at root
  coneNarrowFactor: 0.72,     // cone narrows to 72% per level
  yDropPerDepth: 80,
  yJitter: 30,
};

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RadialLayoutResult {
  positions: Map<string, { x: number; y: number; z: number }>;
  bounds: {
    minX: number; maxX: number;
    minY: number; maxY: number;
    minZ: number; maxZ: number;
  };
}

// Golden angle used for Y jitter to avoid periodicity
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// ─── Engine ───────────────────────────────────────────────────────────────────

export class RadialLayoutEngine {
  private config: RadialLayoutConfig;
  private positions: Map<string, { x: number; y: number; z: number }>;
  private childMap: Map<string, string[]>;
  private nodes: Map<string, GraphNode>;

  constructor(config: Partial<RadialLayoutConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.positions = new Map();
    this.childMap = new Map();
    this.nodes = new Map();
  }

  /**
   * Main entry point — calculate positions for all VISIBLE nodes
   */
  calculate(
    nodes: Map<string, GraphNode>,
    edges: Map<string, GraphEdge>,
    rootId: string
  ): RadialLayoutResult {
    this.positions = new Map();
    this.childMap = new Map();
    this.nodes = nodes;

    // Build adjacency (parent → children), respecting only parent-child edges
    nodes.forEach((_, id) => this.childMap.set(id, []));
    edges.forEach((edge) => {
      if (edge.type !== 'parent-child') return;
      if (!nodes.has(edge.sourceId) || !nodes.has(edge.targetId)) return;
      const children = this.childMap.get(edge.sourceId) ?? [];
      children.push(edge.targetId);
      this.childMap.set(edge.sourceId, children);
    });

    // Sort children: directories first, then alphabetical — stable ordering
    this.childMap.forEach((children, parentId) => {
      children.sort((a, b) => {
        const na = nodes.get(a);
        const nb = nodes.get(b);
        if (!na || !nb) return 0;
        if (na.type !== nb.type) return na.type === 'directory' ? -1 : 1;
        return na.name.localeCompare(nb.name);
      });
    });

    // Place root at origin
    this.positions.set(rootId, { x: 0, y: 0, z: 0 });

    // Recursively place children
    // For the root, we want a full 360° spread (azimuthHalfRange = PI)
    this.placeChildren(
      rootId,
      /*parentX*/ 0, /*parentY*/ 0, /*parentZ*/ 0,
      /*azimuth center*/ 0,
      /*azimuth half-range*/ Math.PI,
      /*isFullCircle*/ true,
      /*depth*/ 0
    );

    return {
      positions: this.positions,
      bounds: this.calculateBounds(),
    };
  }

  // ─── Recursive placement ───────────────────────────────────────────────────

  private placeChildren(
    nodeId: string,
    parentX: number,
    parentY: number,
    parentZ: number,
    azimuthCenter: number,
    azimuthHalfRange: number,
    isFullCircle: boolean,
    depth: number
  ) {
    const children = this.childMap.get(nodeId) ?? [];
    if (children.length === 0) return;

    const n = children.length;
    const { depthRadius, minSiblingSpacing, yDropPerDepth, yJitter, coneNarrowFactor } = this.config;

    // Radius grows with depth, but also add a bit of scale to avoid overcrowding
    const radius = depthRadius * (1 + depth * 0.2);

    // If it's a full circle (root level), distribute evenly 0..2PI
    // Otherwise, distribute within the allocated sector
    const spread = isFullCircle ? Math.PI * 2 : azimuthHalfRange * 2;
    const angleStep = isFullCircle ? spread / n : (n === 1 ? 0 : spread / (n - 1));
    const startAngle = isFullCircle ? 0 : azimuthCenter - azimuthHalfRange;

    // Y descent - increases with depth
    const yBase = parentY - yDropPerDepth;

    children.forEach((childId, index) => {
      // Calculate angle
      const azimuth = isFullCircle
        ? startAngle + angleStep * index
        : (n === 1 ? azimuthCenter : startAngle + angleStep * index);

      // Add a slight spiral elevation to break the flat plane
      const spiralOffset = (index / n) * Math.PI * 0.15;
      const yOffset = (Math.sin(index * GOLDEN_ANGLE) * yJitter) + (Math.cos(azimuth + spiralOffset) * 20);

      const x = parentX + Math.sin(azimuth) * radius;
      const y = yBase + yOffset;
      const z = parentZ + Math.cos(azimuth) * radius;

      this.positions.set(childId, { x, y, z });

      // Update node with its index in parent for stable branch coloring
      if (!(this as any)._indices) (this as any)._indices = new Map();
      (this as any)._indices.set(childId, index);

      // Grandchildren inherit narrower sector
      const nextHalfRange = (isFullCircle ? Math.PI / Math.sqrt(n) : azimuthHalfRange / 2) * coneNarrowFactor;

      this.placeChildren(
        childId,
        x, y, z,
        azimuth,
        nextHalfRange,
        false, // nested are not full circles
        depth + 1
      );
    });
  }

  public getIndexMap(): Map<string, number> {
    return (this as any)._indices || new Map();
  }

  // ─── Bounds ────────────────────────────────────────────────────────────────

  private calculateBounds() {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    this.positions.forEach(({ x, y, z }) => {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    });

    const pad = this.config.depthRadius;
    return {
      minX: minX - pad, maxX: maxX + pad,
      minY: minY - pad, maxY: maxY + pad,
      minZ: minZ - pad, maxZ: maxZ + pad,
    };
  }
}

export function createRadialLayout(config?: Partial<RadialLayoutConfig>): RadialLayoutEngine {
  return new RadialLayoutEngine(config);
}
