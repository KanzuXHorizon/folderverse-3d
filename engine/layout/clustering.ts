/**
 * Clustering Engine for Large Directories
 * Groups children into clusters when count exceeds threshold
 */

import type { GraphNode, GraphEdge } from '@/types';
import { LAYOUT_CONFIG, NODE_CONFIG, UI_COLORS } from '@/constants';
import { createAlphabeticalBuckets, groupBy } from '@/lib/utils';

export type ClusterType = 'alphabetical' | 'type' | 'extension';

export interface Cluster {
  id: string;
  name: string;
  type: 'cluster';
  nodeIds: string[];
  childNodes: GraphNode[];
}

export interface ClusteringResult {
  nodes: Map<string, GraphNode>;
  edges: Map<string, GraphEdge>;
  clusters: Map<string, Cluster>;
}

export class ClusteringEngine {
  private threshold: number;
  private clusterCounter = 0;

  constructor(threshold: number = LAYOUT_CONFIG.CLUSTER_THRESHOLD) {
    this.threshold = threshold;
  }

  /**
   * Apply clustering to nodes that exceed threshold
   */
  applyClustering(
    nodes: Map<string, GraphNode>,
    edges: Map<string, GraphEdge>,
    expandedNodes: Set<string>
  ): ClusteringResult {
    const resultNodes = new Map(nodes);
    const resultEdges = new Map(edges);
    const clusters = new Map<string, Cluster>();

    // Find directories with too many children
    const nodesArray = Array.from(nodes.values());
    for (const node of nodesArray) {
      if (node.type !== 'directory') continue;
      if (!expandedNodes.has(node.id) && node.depth > 0) continue;

      const children = this.getChildren(node.id, nodes, edges);
      
      if (children.length > this.threshold) {
        // Create clusters
        const clustersForNode = this.createClusters(node.id, children);
        
        // Replace children with cluster nodes
        for (const cluster of clustersForNode) {
          const clusterNode = this.createClusterNode(cluster, node.depth + 1);
          resultNodes.set(clusterNode.id, clusterNode);
          clusters.set(cluster.id, cluster);
          
          // Add edge from parent to cluster
          const edgeId = `${node.id}--${clusterNode.id}`;
          resultEdges.set(edgeId, {
            id: edgeId,
            sourceId: node.id,
            targetId: clusterNode.id,
            type: 'cluster',
          });
          
          // Remove original children edges
          for (const childId of cluster.nodeIds) {
            const oldEdgeId = `${node.id}--${childId}`;
            resultEdges.delete(oldEdgeId);
          }
        }
        
        // Mark original children as not visible
        for (const cluster of clustersForNode) {
          for (const childId of cluster.nodeIds) {
            const child = resultNodes.get(childId);
            if (child) {
              child.isVisible = false;
            }
          }
        }
      }
    }

    return { nodes: resultNodes, edges: resultEdges, clusters };
  }

  /**
   * Get direct children of a node
   */
  private getChildren(
    nodeId: string, 
    nodes: Map<string, GraphNode>,
    edges: Map<string, GraphEdge>
  ): GraphNode[] {
    const children: GraphNode[] = [];
    const edgesArray = Array.from(edges.values());
    
    for (const edge of edgesArray) {
      if (edge.sourceId === nodeId && edge.type === 'parent-child') {
        const child = nodes.get(edge.targetId);
        if (child) {
          children.push(child);
        }
      }
    }
    
    return children;
  }

  /**
   * Create clusters for a set of children
   */
  private createClusters(parentId: string, children: GraphNode[]): Cluster[] {
    // Try type-based clustering first
    const byType = groupBy(children, 'type');
    
    if (byType['directory']?.length > this.threshold / 2) {
      // Too many directories, use alphabetical
      return this.createAlphabeticalClusters(parentId, children);
    }
    
    if (Object.keys(byType).length > 1) {
      // Mixed types - cluster by type
      return this.createTypeClusters(parentId, children);
    }
    
    // Same type - use alphabetical
    return this.createAlphabeticalClusters(parentId, children);
  }

  /**
   * Create clusters by type (folders vs files)
   */
  private createTypeClusters(parentId: string, children: GraphNode[]): Cluster[] {
    const byType = groupBy(children, 'type');
    const clusters: Cluster[] = [];
    
    for (const [type, items] of Object.entries(byType)) {
      if (items.length > this.threshold) {
        // Sub-cluster by alphabetical
        const subClusters = this.createAlphabeticalClusters(
          parentId, 
          items, 
          type === 'directory' ? '📁' : '📄'
        );
        clusters.push(...subClusters);
      } else {
        clusters.push({
          id: `cluster-${parentId}-${this.clusterCounter++}`,
          name: type === 'directory' ? `📁 Folders (${items.length})` : `📄 Files (${items.length})`,
          type: 'cluster',
          nodeIds: items.map(n => n.id),
          childNodes: items,
        });
      }
    }
    
    return clusters;
  }

  /**
   * Create alphabetical clusters
   */
  private createAlphabeticalClusters(
    parentId: string, 
    children: GraphNode[],
    prefix: string = ''
  ): Cluster[] {
    const buckets = createAlphabeticalBuckets(
      children.map(c => c.name), 
      6 // ALPHABET_BUCKET_SIZE
    );
    
    const clusters: Cluster[] = [];
    
    for (const [bucketName, names] of Object.entries(buckets)) {
      const items = children.filter(c => names.includes(c.name));
      
      clusters.push({
        id: `cluster-${parentId}-${this.clusterCounter++}`,
        name: `${prefix} [${bucketName}] (${items.length})`,
        type: 'cluster',
        nodeIds: items.map(n => n.id),
        childNodes: items,
      });
    }
    
    return clusters.sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Create cluster node
   */
  private createClusterNode(cluster: Cluster, depth: number): GraphNode {
    return {
      id: cluster.id,
      name: cluster.name,
      path: `cluster://${cluster.id}`,
      type: 'cluster',
      depth,
      x: 0,
      y: 0,
      z: 0,
      color: '#64748b', // Slate for clusters
      size: NODE_CONFIG.CLUSTER_SIZE,
      descendantCount: cluster.nodeIds.length,
      fileCount: cluster.childNodes.filter(n => n.type === 'file').length,
      folderCount: cluster.childNodes.filter(n => n.type === 'directory').length,
      isExpanded: false,
      isVisible: true,
      isHighlighted: false,
      isDimmed: false,
      importanceScore: 50,
      childIds: cluster.nodeIds,
      source: 'local',
    };
  }

  /**
   * Expand a cluster to show its children
   */
  expandCluster(
    clusterId: string,
    nodes: Map<string, GraphNode>,
    edges: Map<string, GraphEdge>,
    clusters: Map<string, Cluster>
  ): { nodes: Map<string, GraphNode>; edges: Map<string, GraphEdge> } {
    const resultNodes = new Map(nodes);
    const resultEdges = new Map(edges);
    
    const cluster = clusters.get(clusterId);
    const clusterNode = resultNodes.get(clusterId);
    
    if (!cluster || !clusterNode) {
      return { nodes: resultNodes, edges: resultEdges };
    }

    // Find parent
    let parentId: string | null = null;
    const edgesArray = Array.from(edges.values());
    for (const edge of edgesArray) {
      if (edge.targetId === clusterId) {
        parentId = edge.sourceId;
        break;
      }
    }

    // Make children visible
    for (const childId of cluster.nodeIds) {
      const child = resultNodes.get(childId);
      if (child) {
        child.isVisible = true;
        
        // Add edge from parent to child
        if (parentId) {
          const edgeId = `${parentId}--${childId}`;
          resultEdges.set(edgeId, {
            id: edgeId,
            sourceId: parentId,
            targetId: childId,
            type: 'parent-child',
          });
        }
      }
    }

    // Mark cluster as expanded
    clusterNode.isExpanded = true;

    return { nodes: resultNodes, edges: resultEdges };
  }

  /**
   * Set clustering threshold
   */
  setThreshold(threshold: number): void {
    this.threshold = threshold;
  }
}

/**
 * Factory function
 */
export function createClusteringEngine(threshold?: number): ClusteringEngine {
  return new ClusteringEngine(threshold);
}
