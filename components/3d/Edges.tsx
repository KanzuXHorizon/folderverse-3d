'use client';

import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import type { GraphNode, GraphEdge } from '@/types';
import { useGraphStore } from '@/store/useGraphStore';
import { getDepthColor, UI_COLORS } from '@/constants';

interface EdgesProps {
  nodes: Map<string, GraphNode>;
  edges: Map<string, GraphEdge>;
}

export function Edges({ nodes, edges }: EdgesProps) {
  const linesRef = useRef<THREE.LineSegments>(null);
  const { selectedNodeId, settings } = useGraphStore();
  
  // Filter visible edges
  const visibleEdges = useMemo(() => {
    const result: GraphEdge[] = [];
    const edgesArray = Array.from(edges.values());
    for (const edge of edgesArray) {
      const source = nodes.get(edge.sourceId);
      const target = nodes.get(edge.targetId);
      if (source?.isVisible && target?.isVisible) {
        result.push(edge);
      }
    }
    return result;
  }, [edges, nodes]);
  
  // Create line geometry with gradient colors and dim support
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(visibleEdges.length * 6);
    const colors = new Float32Array(visibleEdges.length * 6);
    const color = new THREE.Color();
    
    visibleEdges.forEach((edge, index) => {
      const source = nodes.get(edge.sourceId);
      const target = nodes.get(edge.targetId);
      
      if (!source || !target) return;
      
      const i = index * 6;
      
      // Positions
      positions[i] = source.x;
      positions[i + 1] = source.y;
      positions[i + 2] = source.z;
      positions[i + 3] = target.x;
      positions[i + 4] = target.y;
      positions[i + 5] = target.z;
      
      // Determine colors based on selection and dim mode
      const isSelected = edge.sourceId === selectedNodeId || edge.targetId === selectedNodeId;
      // CRITICAL: Edge is only dimmed if BOTH endpoints are dimmed AND neither is selected
      const isDimmed = !isSelected && (source.isDimmed || target.isDimmed) && settings.focusRouteMode;
      
      if (isSelected) {
        // Selected: bright yellow - HIGHEST PRIORITY
        color.setHex(UI_COLORS.selectedEdge);
        color.multiplyScalar(2.0); // Very bright
      } else if (isDimmed) {
        // Dimmed: very dark
        color.setHex(UI_COLORS.dimmedEdge);
        color.multiplyScalar(0.3); // Extra dim
      } else {
        // Normal: vibrant gradient from source to target
        const sourceColor = getDepthColor(source.depth);
        const targetColor = getDepthColor(target.depth);
        
        // Source point color (brighter)
        const sourceC = new THREE.Color(sourceColor.hex);
        sourceC.multiplyScalar(1.3);
        
        // Target point color (brighter)
        const targetC = new THREE.Color(targetColor.hex);
        targetC.multiplyScalar(1.3);
        
        colors[i] = sourceC.r;
        colors[i + 1] = sourceC.g;
        colors[i + 2] = sourceC.b;
        colors[i + 3] = targetC.r;
        colors[i + 4] = targetC.g;
        colors[i + 5] = targetC.b;
        
        return; // Skip setting color below
      }
      
      // Apply color to both points
      colors[i] = color.r;
      colors[i + 1] = color.g;
      colors[i + 2] = color.b;
      colors[i + 3] = color.r;
      colors[i + 4] = color.g;
      colors[i + 5] = color.b;
    });
    
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    return geo;
  }, [visibleEdges, nodes, selectedNodeId, settings.focusRouteMode]);
  
  // Material with enhanced glow effect
  const material = useMemo(() => {
    return new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      linewidth: 2,
      depthWrite: false, // Performance optimization
    });
  }, []);
  
  if (visibleEdges.length === 0) {
    return null;
  }
  
  return (
    // @ts-ignore - React 19 intrinsic element type issue
    <lineSegments 
      ref={linesRef} 
      geometry={geometry} 
      material={material}
      raycast={() => null} // Disable raycast to prevent blocking node clicks
    />
  );
}
