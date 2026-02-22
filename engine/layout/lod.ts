/**
 * Level of Detail (LOD) Engine
 * Manages visibility and detail level based on camera distance
 */

import type { GraphNode } from '@/types';
import { LOD_CONFIG, NODE_CONFIG } from '@/constants';

export interface LODLevel {
  distance: number;
  showLabels: boolean;
  showIcons: boolean;
  showGeometry: boolean;
  labelOpacity: number;
}

export interface LODState {
  visibleNodeIds: Set<string>;
  labeledNodeIds: Set<string>;
  detailedNodeIds: Set<string>;
  opacityMap: Map<string, number>;
}

export class LODEngine {
  // Use a mutable copy so runtime settings can override distances.
  private config: typeof LOD_CONFIG = { ...LOD_CONFIG };
  private cameraPosition = { x: 0, y: 0, z: 0 };
  private focusedNodeId: string | null = null;

  /**
   * Override LOD configuration at runtime.
   * This is intentionally shallow-merged to keep defaults stable.
   */
  setConfig(overrides: Partial<typeof LOD_CONFIG>): void {
    this.config = { ...this.config, ...overrides };
  }

  /** Read current config (useful for debugging / telemetry) */
  getConfig(): typeof LOD_CONFIG {
    return this.config;
  }

  /**
   * Update camera position
   */
  setCameraPosition(x: number, y: number, z: number): void {
    this.cameraPosition = { x, y, z };
  }

  /**
   * Set focused node
   */
  setFocusedNode(nodeId: string | null): void {
    this.focusedNodeId = nodeId;
  }

  /**
   * Calculate LOD for all nodes
   */
  calculateLOD(nodes: Map<string, GraphNode>): LODState {
    const visibleNodeIds = new Set<string>();
    const labeledNodeIds = new Set<string>();
    const detailedNodeIds = new Set<string>();
    const opacityMap = new Map<string, number>();

    const nodesArray = Array.from(nodes.entries());
    for (const [id, node] of nodesArray) {
      if (!node.isVisible) continue;

      const distance = this.calculateDistance(node);
      
      // Determine visibility
      if (distance > this.config.HIDE_DISTANCE) {
        continue;
      }

      visibleNodeIds.add(id);

      // Calculate opacity based on distance
      let opacity = 1;
      if (distance > this.config.FADE_START) {
        opacity = 1 - (distance - this.config.FADE_START) / (this.config.HIDE_DISTANCE - this.config.FADE_START);
        opacity = Math.max(0.2, opacity);
      }
      opacityMap.set(id, opacity);

      // Determine label visibility
      const showLabel = this.shouldShowLabel(node, distance);
      if (showLabel) {
        labeledNodeIds.add(id);
      }

      // Determine detail level
      if (distance <= this.config.DETAIL_DISTANCE) {
        detailedNodeIds.add(id);
      }
    }

    return {
      visibleNodeIds,
      labeledNodeIds,
      detailedNodeIds,
      opacityMap,
    };
  }

  /**
   * Calculate distance from camera to node
   */
  private calculateDistance(node: GraphNode): number {
    const dx = node.x - this.cameraPosition.x;
    const dy = node.y - this.cameraPosition.y;
    const dz = node.z - this.cameraPosition.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Determine if a node's label should be shown
   */
  private shouldShowLabel(node: GraphNode, distance: number): boolean {
    // Always show focused node label
    if (node.id === this.focusedNodeId) return true;
    
    // Beyond label distance, no labels
    if (distance > this.config.LABEL_VISIBLE_DISTANCE) return false;
    
    // Folders are more important
    if (node.type === 'directory') {
      // Show folder labels within medium distance
      return distance < this.config.LABEL_VISIBLE_DISTANCE * 0.7;
    }
    
    // For files, only show if very close or high importance
    if (distance < this.config.DETAIL_DISTANCE && node.importanceScore > 70) {
      return true;
    }
    
    return false;
  }

  /**
   * Get label opacity based on importance and distance
   */
  getLabelOpacity(node: GraphNode, distance: number): number {
    if (node.id === this.focusedNodeId) return 1;
    
    // Base opacity on importance
    let opacity = node.importanceScore / 100;
    
    // Fade with distance
    const fadeStart = this.config.DETAIL_DISTANCE;
    const fadeEnd = this.config.LABEL_VISIBLE_DISTANCE;
    
    if (distance > fadeEnd) {
      opacity = 0;
    } else if (distance > fadeStart) {
      const fadeFactor = 1 - (distance - fadeStart) / (fadeEnd - fadeStart);
      opacity *= fadeFactor;
    }
    
    return Math.max(0.3, opacity);
  }

  /**
   * Get node scale based on state
   */
  getNodeScale(node: GraphNode, isHovered: boolean, isSelected: boolean): number {
    let scale = 1;
    
    if (isSelected) {
      scale = NODE_CONFIG.SELECTED_SCALE;
    } else if (isHovered) {
      scale = NODE_CONFIG.HOVER_SCALE;
    }
    
    // Slight scale based on importance
    scale += (node.importanceScore / 100) * 0.3;
    
    return scale;
  }

  /**
   * Filter nodes for instanced mesh rendering
   */
  getInstancedRenderList(nodes: Map<string, GraphNode>): GraphNode[] {
    const result: GraphNode[] = [];
    
    const nodeValues = Array.from(nodes.values());
    for (const node of nodeValues) {
      if (!node.isVisible) continue;
      
      const distance = this.calculateDistance(node);
      if (distance > this.config.HIDE_DISTANCE) continue;
      
      result.push(node);
    }
    
    return result;
  }

  /**
   * Get nodes sorted by importance for label rendering priority
   */
  getLabelPriorityList(nodes: Map<string, GraphNode>, maxLabels: number = 50): GraphNode[] {
    const candidates: GraphNode[] = [];
    
    const nodeValues = Array.from(nodes.values());
    for (const node of nodeValues) {
      if (!node.isVisible) continue;
      
      const distance = this.calculateDistance(node);
      if (!this.shouldShowLabel(node, distance)) continue;
      
      candidates.push(node);
    }
    
    // Sort by importance score descending
    candidates.sort((a, b) => b.importanceScore - a.importanceScore);
    
    // Limit to max labels
    return candidates.slice(0, maxLabels);
  }

  /**
   * Check if node is in frustum (basic sphere check)
   */
  isInFrustum(
    node: GraphNode, 
    cameraPosition: { x: number; y: number; z: number },
    viewDistance: number
  ): boolean {
    const dx = node.x - cameraPosition.x;
    const dy = node.y - cameraPosition.y;
    const dz = node.z - cameraPosition.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    
    return distance < viewDistance;
  }
}

/**
 * Factory function
 */
export function createLODEngine(): LODEngine {
  return new LODEngine();
}
