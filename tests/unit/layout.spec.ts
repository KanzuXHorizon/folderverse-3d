import { describe, it, expect } from 'vitest';
import { TidyTreeLayoutEngine } from '@/engine/layout/tidyTree';
import { ClusteringEngine } from '@/engine/layout/clustering';
import type { GraphNode, GraphEdge } from '@/types';

describe('TidyTree Layout Engine', () => {
  const createMockNodes = (): Map<string, GraphNode> => {
    const nodes = new Map<string, GraphNode>();
    
    const root: GraphNode = {
      id: 'root',
      name: 'root',
      path: 'root',
      type: 'directory',
      depth: 0,
      x: 0, y: 0, z: 0,
      color: '#6366f1',
      size: 12,
      descendantCount: 2,
      fileCount: 0,
      folderCount: 2,
      isExpanded: true,
      isVisible: true,
      isHighlighted: false,
      isDimmed: false,
      importanceScore: 100,
      source: 'local',
    };
    
    const child1: GraphNode = {
      id: 'child1',
      name: 'child1',
      path: 'root/child1',
      type: 'directory',
      depth: 1,
      x: 0, y: 0, z: 0,
      color: '#8b5cf6',
      size: 12,
      descendantCount: 0,
      fileCount: 0,
      folderCount: 1,
      isExpanded: true,
      isVisible: true,
      isHighlighted: false,
      isDimmed: false,
      importanceScore: 80,
      source: 'local',
    };
    
    const child2: GraphNode = {
      id: 'child2',
      name: 'child2',
      path: 'root/child2',
      type: 'file',
      depth: 1,
      x: 0, y: 0, z: 0,
      color: '#00d4aa',
      size: 6,
      descendantCount: 0,
      fileCount: 1,
      folderCount: 0,
      isExpanded: false,
      isVisible: true,
      isHighlighted: false,
      isDimmed: false,
      importanceScore: 60,
      source: 'local',
    };
    
    nodes.set('root', root);
    nodes.set('child1', child1);
    nodes.set('child2', child2);
    
    return nodes;
  };

  const createMockEdges = (): Map<string, GraphEdge> => {
    const edges = new Map<string, GraphEdge>();
    edges.set('root--child1', { id: 'root--child1', sourceId: 'root', targetId: 'child1', type: 'parent-child' });
    edges.set('root--child2', { id: 'root--child2', sourceId: 'root', targetId: 'child2', type: 'parent-child' });
    return edges;
  };

  it('should calculate positions for all nodes', () => {
    const engine = new TidyTreeLayoutEngine();
    const nodes = createMockNodes();
    const edges = createMockEdges();
    
    const result = engine.calculate(nodes, edges, 'root');
    
    expect(result.positions.size).toBe(3);
    expect(result.positions.has('root')).toBe(true);
    expect(result.positions.has('child1')).toBe(true);
    expect(result.positions.has('child2')).toBe(true);
  });

  it('should assign different X positions to siblings', () => {
    const engine = new TidyTreeLayoutEngine();
    const nodes = createMockNodes();
    const edges = createMockEdges();
    
    const result = engine.calculate(nodes, edges, 'root');
    
    const child1 = result.positions.get('child1')!;
    const child2 = result.positions.get('child2')!;
    
    expect(child1.x).not.toBe(child2.x);
  });

  it('should assign Z positions based on depth', () => {
    const engine = new TidyTreeLayoutEngine();
    const nodes = createMockNodes();
    const edges = createMockEdges();
    
    const result = engine.calculate(nodes, edges, 'root');
    
    const root = result.positions.get('root')!;
    const child1 = result.positions.get('child1')!;
    
    expect(child1.z).toBeLessThan(root.z);
  });
});

describe('Clustering Engine', () => {
  const createLargeDirectory = (): Map<string, GraphNode> => {
    const nodes = new Map<string, GraphNode>();
    
    // Parent node
    nodes.set('parent', {
      id: 'parent',
      name: 'parent',
      path: 'parent',
      type: 'directory',
      depth: 0,
      x: 0, y: 0, z: 0,
      color: '#6366f1',
      size: 12,
      descendantCount: 100,
      fileCount: 0,
      folderCount: 1,
      isExpanded: true,
      isVisible: true,
      isHighlighted: false,
      isDimmed: false,
      importanceScore: 100,
      source: 'local',
    });
    
    // Create 60 children (above threshold)
    for (let i = 0; i < 60; i++) {
      nodes.set(`child${i}`, {
        id: `child${i}`,
        name: `file${String.fromCharCode(65 + (i % 26))}${i}.txt`,
        path: `parent/file${i}.txt`,
        type: 'file',
        depth: 1,
        x: 0, y: 0, z: 0,
        color: '#00d4aa',
        size: 6,
        descendantCount: 0,
        fileCount: 1,
        folderCount: 0,
        isExpanded: false,
        isVisible: true,
        isHighlighted: false,
        isDimmed: false,
        importanceScore: 50,
        source: 'local',
      });
    }
    
    return nodes;
  };

  it('should cluster large directories', () => {
    const engine = new ClusteringEngine(50);
    const nodes = createLargeDirectory();
    const edges = new Map<string, GraphEdge>();
    
    // Add edges
    for (let i = 0; i < 60; i++) {
      edges.set(`parent--child${i}`, {
        id: `parent--child${i}`,
        sourceId: 'parent',
        targetId: `child${i}`,
        type: 'parent-child',
      });
    }
    
    const result = engine.applyClustering(nodes, edges, new Set(['parent']));
    
    // Should have cluster nodes
    const clusterNodes = Array.from(result.nodes.values()).filter(n => n.type === 'cluster');
    expect(clusterNodes.length).toBeGreaterThan(0);
  });
});
