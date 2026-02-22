'use client';

import { useEffect, useCallback } from 'react';
import { useGraphStore } from '@/store/useGraphStore';

export function useKeyboard() {
  const {
    selectedNodeId,
    nodes,
    edges,
    selectNode,
    toggleNode,
    expandedNodes,
    setMaxDepth,
    fitView,
  } = useGraphStore();

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // Ignore if typing in input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const currentNode = selectedNodeId ? nodes.get(selectedNodeId) : null;

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          if (currentNode) {
            const parentEdge = Array.from(edges.values()).find(
              (edge) => edge.targetId === currentNode.id
            );
            if (parentEdge) {
              selectNode(parentEdge.sourceId);
            }
          }
          break;

        case 'ArrowDown':
          e.preventDefault();
          if (currentNode) {
            const childEdges = Array.from(edges.values()).filter(
              (edge) => edge.sourceId === currentNode.id && edge.type === 'parent-child'
            );
            if (childEdges.length > 0) {
              selectNode(childEdges[0].targetId);
            }
          }
          break;

        case 'ArrowLeft':
        case 'ArrowRight':
          e.preventDefault();
          if (currentNode && (currentNode.type === 'directory' || currentNode.type === 'cluster')) {
            toggleNode(currentNode.id);
          }
          break;

        case 'Enter':
        case ' ':
          e.preventDefault();
          if (currentNode && (currentNode.type === 'directory' || currentNode.type === 'cluster')) {
            toggleNode(currentNode.id);
          }
          break;

        case 'f':
        case 'F':
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            fitView();
          }
          break;

        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
        case '8':
        case '9':
          if (!e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            setMaxDepth(parseInt(e.key, 10));
          }
          break;

        case 'Home':
          e.preventDefault();
          const rootNode = Array.from(nodes.values()).find((n) => n.depth === 0);
          if (rootNode) {
            selectNode(rootNode.id);
          }
          break;
      }
    },
    [
      selectedNodeId,
      nodes,
      edges,
      selectNode,
      toggleNode,
      setMaxDepth,
      fitView,
    ]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}
