'use client';

import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { motion } from 'framer-motion';
import type { GraphNode } from '@/types';
import { useGraphStore } from '@/store/useGraphStore';
import type { LODState } from '@/engine/layout/lod';
import { getDepthColor } from '@/constants';

interface LabelsProps {
  nodes: Map<string, GraphNode>;
  lodState: LODState;
}

export function Labels({ nodes, lodState }: LabelsProps) {
  const { settings, selectedNodeId, hoveredNodeId } = useGraphStore();
  
  const labelsToShow = useMemo(() => {
    const result: { node: GraphNode; priority: number }[] = [];

    // If the user explicitly requests "all" labels, the expected behavior is:
    // show labels for currently visible nodes (still capped for performance),
    // not only those passing the internal LOD label heuristic.
    const candidateIds = settings.showLabels === 'all'
      ? Array.from(lodState.visibleNodeIds)
      : Array.from(lodState.labeledNodeIds);

    for (const nodeId of candidateIds) {
      const node = nodes.get(nodeId);
      if (!node || !node.isVisible) continue;
      
      let priority = node.importanceScore;
      
      switch (settings.showLabels) {
        case 'all':
          result.push({ node, priority });
          break;
        case 'folders':
          if (node.type === 'directory' || nodeId === selectedNodeId || nodeId === hoveredNodeId) {
            if (nodeId === selectedNodeId) priority += 1000;
            if (nodeId === hoveredNodeId) priority += 500;
            result.push({ node, priority });
          }
          break;
        case 'focused':
          if (nodeId === selectedNodeId || nodeId === hoveredNodeId) {
            priority += 1000;
            result.push({ node, priority });
          }
          break;
      }
    }
    
    result.sort((a, b) => b.priority - a.priority);
    return result.slice(0, 70); // Increased from 40 for more detail
  }, [lodState.visibleNodeIds, lodState.labeledNodeIds, nodes, settings.showLabels, selectedNodeId, hoveredNodeId]);
  
  if (labelsToShow.length === 0) return null;
  
  return (
    <>
      {labelsToShow.map(({ node }) => (
        <Label key={node.id} node={node} />
      ))}
    </>
  );
}

function Label({ node }: { node: GraphNode }) {
  const { selectedNodeId, hoveredNodeId } = useGraphStore();
  const isSelected = node.id === selectedNodeId;
  const isHovered = node.id === hoveredNodeId;
  const depthColor = getDepthColor(node.depth);
  
  const yOffset = node.size + 20;
  
  return (
    <Html
      position={[node.x, node.y + yOffset, node.z]}
      center
      distanceFactor={3} // Smaller = larger at all distances
      zIndexRange={[100, 0]}
      style={{ pointerEvents: 'none', userSelect: 'none' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 5 }}
        animate={{ 
          opacity: isSelected ? 1 : isHovered ? 0.98 : 0.95,
          y: 0,
          scale: isSelected ? 1.8 : isHovered ? 1.5 : 1.3 // Even larger
        }}
        transition={{ duration: 0.15 }}
        className={`
          px-7 py-3.5 rounded-2xl text-xl font-bold whitespace-nowrap
          shadow-2xl backdrop-blur-xl border-2
          ${isSelected 
            ? 'bg-yellow-500/60 text-yellow-50 border-yellow-200/95 ring-4 ring-yellow-300/50' 
            : isHovered 
              ? 'bg-indigo-500/60 text-indigo-50 border-indigo-200/95 ring-3 ring-indigo-300/50'
              : node.type === 'directory'
                ? 'bg-slate-900/98 text-slate-50 border-slate-400/95 shadow-slate-900/80'
                : 'bg-slate-900/95 text-slate-100 border-slate-500/95 shadow-black/50'
          }
        `}
        style={{
          boxShadow: isSelected 
            ? `0 0 60px ${depthColor.css}95, 0 15px 60px rgba(0,0,0,0.9)` 
            : isHovered
              ? `0 0 45px ${depthColor.css}80, 0 10px 40px rgba(0,0,0,0.7)`
              : '0 10px 35px rgba(0,0,0,0.7)',
          textShadow: isSelected || isHovered ? '0 0 15px rgba(255,255,255,0.7), 0 3px 10px rgba(0,0,0,1)' : '0 4px 8px rgba(0,0,0,1)',
          minWidth: '160px',
          fontSize: isSelected ? '24px' : isHovered ? '21px' : '19px',
          fontWeight: '700',
          letterSpacing: '0.03em'
        }}
      >
        <span className="mr-3 text-2xl">
          {node.type === 'directory' ? (isSelected ? '📂' : '📁') : node.type === 'cluster' ? '🔱' : getFileIcon(node)}
        </span>
        <span className="font-bold tracking-tight">
          {node.name}
        </span>
        {node.type === 'cluster' && node.childIds && (
          <span className="ml-3 text-indigo-100 bg-indigo-500/40 px-2.5 py-1 rounded-lg text-sm font-bold">
            {node.childIds.length}
          </span>
        )}
      </motion.div>
    </Html>
  );
}

function getFileIcon(node: GraphNode): string {
  if (node.mimeGroup === 'image') return '🖼️';
  if (node.mimeGroup === 'code') return '💻';
  if (node.mimeGroup === 'markdown') return '📝';
  if (node.mimeGroup === 'pdf') return '📄';
  if (node.extension === 'json' || node.extension === 'yaml') return '⚙️';
  return '📄';
}
