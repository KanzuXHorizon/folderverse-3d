'use client';

import { useRef, useMemo, useCallback, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphNode } from '@/types';
import { useGraphStore } from '@/store/useGraphStore';
import type { LODState } from '@/engine/layout/lod';
import { NODE_CONFIG, getDepthColor, UI_COLORS, FILE_TYPE_COLORS } from '@/constants';

interface NodesProps {
  nodes: Map<string, GraphNode>;
  lodState: LODState;
}

// Pulse effect shader material
const pulseVertexShader = `
  varying vec3 vPosition;
  varying vec3 vNormal;
  void main() {
    vPosition = position;
    vNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const pulseFragmentShader = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uPulseIntensity;
  varying vec3 vPosition;
  varying vec3 vNormal;
  
  void main() {
    float pulse = sin(uTime * 3.0) * 0.5 + 0.5;
    vec3 glow = uColor * (1.0 + pulse * uPulseIntensity);
    
    // Fresnel effect for edge glow
    vec3 viewDirection = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - dot(viewDirection, vNormal), 2.0);
    
    gl_FragColor = vec4(glow + uColor * fresnel * 0.5, 1.0);
  }
`;

export function Nodes({ nodes, lodState }: NodesProps) {
  const folderMeshRef = useRef<THREE.InstancedMesh>(null);
  const fileMeshRef = useRef<THREE.InstancedMesh>(null);
  const clusterMeshRef = useRef<THREE.InstancedMesh>(null);
  const pulseMeshRef = useRef<THREE.InstancedMesh>(null);
  const pingTimestamps = useRef<Map<string, number>>(new Map());
  
  const { 
    selectedNodeId, 
    hoveredNodeId, 
    selectNode, 
    hoverNode, 
    toggleNode,
    expandedNodes,
    settings,
  } = useGraphStore();

  // Track newly expanded nodes for ping effect
  const prevExpandedNodes = useRef<Set<string>>(new Set());
  useEffect(() => {
    const now = Date.now();
    expandedNodes.forEach(nodeId => {
      if (!prevExpandedNodes.current.has(nodeId)) {
        pingTimestamps.current.set(nodeId, now);
      }
    });
    prevExpandedNodes.current = new Set(expandedNodes);
  }, [expandedNodes]);

  // Filter visible nodes by type + create stable instance ID mapping
  const { folders, files, clusters, selected, instanceIdMap } = useMemo(() => {
    const folders: GraphNode[] = [];
    const files: GraphNode[] = [];
    const clusters: GraphNode[] = [];
    const selected: GraphNode[] = [];
    
    const instanceIdMap = {
      folder: new Map<number, string>(),
      file: new Map<number, string>(),
      cluster: new Map<number, string>(),
      pulse: new Map<number, string>(),
    };
    
    const nodesArray = Array.from(nodes.entries());
    for (const [id, node] of nodesArray) {
      if (!node.isVisible || !lodState.visibleNodeIds.has(id)) continue;
      
      // Filter by depth range if layered layout is active
      if (settings.layoutAlgorithm === 'layered' && settings.visibleDepthRange) {
        const { min, max } = settings.visibleDepthRange;
        if (node.depth < min || node.depth > max) continue;
      }
      
      if (node.type === 'directory') {
        instanceIdMap.folder.set(folders.length, id);
        folders.push(node);
      } else if (node.type === 'cluster') {
        instanceIdMap.cluster.set(clusters.length, id);
        clusters.push(node);
      } else {
        instanceIdMap.file.set(files.length, id);
        files.push(node);
      }

      if (id === selectedNodeId) {
        instanceIdMap.pulse.set(selected.length, id);
        selected.push(node);
      }
    }
    
    return { folders, files, clusters, selected, instanceIdMap };
  }, [nodes, lodState, selectedNodeId, settings.layoutAlgorithm, settings.visibleDepthRange]);

  // Geometries - Balanced sizes
  const [folderGeo, fileGeo, clusterGeo, pulseGeo] = useMemo(() => {
    const folderGeometry = new THREE.BoxGeometry(1.4, 1.1, 1.4, 3, 3, 3);
    const fileGeometry = new THREE.OctahedronGeometry(1.0, 0);
    const clusterGeometry = new THREE.DodecahedronGeometry(1.2, 0);
    const pulseGeometry = new THREE.SphereGeometry(1.5, 48, 48);
    
    return [folderGeometry, fileGeometry, clusterGeometry, pulseGeometry];
  }, []);

  // Materials
  const [folderMat, fileMat, clusterMat, pulseMat] = useMemo(() => {
    const createMat = (baseEmissive: number, intensity: number) => new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: new THREE.Color(baseEmissive),
      emissiveIntensity: intensity,
    });
    
    const pulseMaterial = new THREE.ShaderMaterial({
      vertexShader: pulseVertexShader,
      fragmentShader: pulseFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(UI_COLORS.selected) },
        uPulseIntensity: { value: 0.8 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    
    return [
      createMat(0x3730a3, 1.0),
      createMat(0x0891b2, 1.2),
      createMat(0x6d28d9, 1.0),
      pulseMaterial
    ];
  }, []);

  // Animation loop
  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    
    if (pulseMat.uniforms) {
      pulseMat.uniforms.uTime.value = time;
    }
    
    updateInstances(folderMeshRef, folders, time, 'folder');
    updateInstances(fileMeshRef, files, time, 'file');
    updateInstances(clusterMeshRef, clusters, time, 'cluster');
    updateInstances(pulseMeshRef, selected, time, 'pulse');
  });

  const updateInstances = (
    meshRef: React.RefObject<THREE.InstancedMesh | null>,
    nodeList: GraphNode[],
    time: number,
    type: 'folder' | 'file' | 'cluster' | 'pulse'
  ) => {
    if (!meshRef.current || nodeList.length === 0) return;
    
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    
    nodeList.forEach((node, index) => {
      const isHovered = node.id === hoveredNodeId;
      const isSelected = node.id === selectedNodeId;
      const isDimmed = node.isDimmed;
      
      // Position
      dummy.position.set(node.x, node.y, node.z);
      
      // Scale
      let baseScale = node.size;
      if (type === 'folder') baseScale = NODE_CONFIG.FOLDER_SIZE;
      else if (type === 'file') baseScale = NODE_CONFIG.FILE_SIZE;
      else if (type === 'cluster') baseScale = NODE_CONFIG.CLUSTER_SIZE;
      else if (type === 'pulse') baseScale = node.size * 1.5;
      
      if (isHovered) baseScale *= NODE_CONFIG.HOVER_SCALE;
      if (isSelected && type !== 'pulse') {
        baseScale *= NODE_CONFIG.SELECTED_SCALE;
        const breathe = 1 + Math.sin(time * 2) * 0.05;
        baseScale *= breathe;
      }
      
      // Ping effect
      const pingTime = pingTimestamps.current.get(node.id);
      if (pingTime && type !== 'pulse') {
        const elapsed = Date.now() - pingTime;
        if (elapsed < 1000) {
          const progress = elapsed / 1000;
          const pingScale = 1 + Math.sin(progress * Math.PI) * 0.3;
          baseScale *= pingScale;
        } else {
          pingTimestamps.current.delete(node.id);
        }
      }
      
      if (type === 'pulse') {
        const pulseScale = 1 + Math.sin(time * NODE_CONFIG.PULSE_SPEED) * 0.1;
        baseScale *= pulseScale;
      }
      
      dummy.scale.set(baseScale, baseScale, baseScale);
      
      // Rotation
      if (type === 'file') {
        dummy.rotation.y = time * 0.5;
        dummy.rotation.z = Math.sin(time) * 0.1;
      } else if (type === 'cluster') {
        dummy.rotation.y = time * 0.3;
        dummy.rotation.x = Math.sin(time * 0.5) * 0.2;
      }
      
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(index, dummy.matrix);
      
      // Color with dim support
      let depthColor;
      if (settings.layoutAlgorithm === 'layered') {
        // Use layer-specific colors for layered layout
        const { getLayerColor } = require('@/engine/layout/layeredLayout');
        depthColor = getLayerColor(node.depth);
      } else {
        depthColor = getDepthColor(node.depth);
      }
      color.setHex(depthColor.hex);
      
      // Sibling variation
      if (node.indexInParent !== undefined && node.indexInParent > 0) {
        const hueShift = (node.indexInParent * 0.08) % 0.3;
        const hsl = { h: 0, s: 0, l: 0 };
        color.getHSL(hsl);
        color.setHSL((hsl.h + hueShift) % 1.0, Math.min(hsl.s * 1.1, 1), hsl.l);
      }
      
      // File type colors
      if (type === 'file' && node.mimeGroup) {
        const fileTypeColor = FILE_TYPE_COLORS[node.mimeGroup as keyof typeof FILE_TYPE_COLORS];
        if (fileTypeColor) {
          color.setHex(fileTypeColor.hex);
          color.multiplyScalar(1.3); // Brighten
          
          if (node.indexInParent !== undefined && node.indexInParent > 0) {
            const hsl = { h: 0, s: 0, l: 0 };
            color.getHSL(hsl);
            const hueShift = (node.indexInParent * 0.08) % 0.25;
            color.setHSL((hsl.h + hueShift) % 1.0, Math.min(hsl.s * 1.15, 1), Math.min(hsl.l * 1.1, 0.9));
          }
        }
      }
      
      // State overrides - IMPORTANT: Apply in correct order
      if (isSelected) {
        // Selected: bright yellow - HIGHEST PRIORITY
        color.setHex(UI_COLORS.selected);
        color.multiplyScalar(1.8); // Very bright for visibility
      } else if (isHovered) {
        // Hovered: green
        color.setHex(UI_COLORS.hovered);
        color.multiplyScalar(1.3);
      } else if (isDimmed) {
        // Dimmed: very dark - ONLY if not selected/hovered
        color.setHex(UI_COLORS.dimmed);
        color.multiplyScalar(0.15); // Extra dim for strong contrast
      }
      
      meshRef.current!.setColorAt(index, color);
    });
    
    meshRef.current.count = nodeList.length;
    meshRef.current.instanceMatrix.needsUpdate = true;
    meshRef.current.computeBoundingSphere();
    if (meshRef.current.instanceColor) {
      meshRef.current.instanceColor.needsUpdate = true;
    }
  };

  // Event handlers
  const handleClick = useCallback((event: any, type: 'folder' | 'file' | 'cluster' | 'pulse') => {
    event.stopPropagation();
    const instanceId = event.instanceId;
    if (instanceId === undefined) return;
    
    const nodeId = instanceIdMap[type].get(instanceId);
    if (!nodeId) return;
    
    const node = nodes.get(nodeId);
    if (!node) return;
    
    if (node.type === 'directory' || node.type === 'cluster') {
      toggleNode(node.id);
    }
    selectNode(node.id);
  }, [instanceIdMap, nodes, selectNode, toggleNode]);

  const handleDoubleClick = useCallback((event: any, type: 'folder' | 'file' | 'cluster' | 'pulse') => {
    event.stopPropagation();
    const instanceId = event.instanceId;
    if (instanceId === undefined) return;
    
    const nodeId = instanceIdMap[type].get(instanceId);
    if (!nodeId) return;
    
    const node = nodes.get(nodeId);
    if (!node) return;
    
    selectNode(node.id);
    if (node.type === 'directory' || node.type === 'cluster') {
      toggleNode(node.id);
    }
  }, [instanceIdMap, nodes, selectNode, toggleNode]);

  const handlePointerMove = useCallback((event: any, type: 'folder' | 'file' | 'cluster' | 'pulse') => {
    const instanceId = event.instanceId;
    if (instanceId === undefined) return;
    
    const nodeId = instanceIdMap[type].get(instanceId);
    if (!nodeId) return;
    
    const node = nodes.get(nodeId);
    if (node) {
      hoverNode(node.id);
      document.body.style.cursor = 'pointer';
    }
  }, [instanceIdMap, nodes, hoverNode]);

  const handlePointerOut = useCallback(() => {
    hoverNode(null);
    document.body.style.cursor = 'default';
  }, [hoverNode]);

  return (
    <>
      {/* @ts-ignore */}
      <instancedMesh
        ref={folderMeshRef}
        args={[folderGeo, folderMat, 10000]}
        onClick={(e: any) => handleClick(e, 'folder')}
        onDoubleClick={(e: any) => handleDoubleClick(e, 'folder')}
        onPointerMove={(e: any) => handlePointerMove(e, 'folder')}
        onPointerOut={handlePointerOut}
        castShadow
        receiveShadow
        frustumCulled={true}
      />
      
      {/* @ts-ignore */}
      <instancedMesh
        ref={fileMeshRef}
        args={[fileGeo, fileMat, 10000]}
        onClick={(e: any) => handleClick(e, 'file')}
        onDoubleClick={(e: any) => handleDoubleClick(e, 'file')}
        onPointerMove={(e: any) => handlePointerMove(e, 'file')}
        onPointerOut={handlePointerOut}
        castShadow
        receiveShadow
        frustumCulled={true}
      />
      
      {/* @ts-ignore */}
      <instancedMesh
        ref={clusterMeshRef}
        args={[clusterGeo, clusterMat, 1000]}
        onClick={(e: any) => handleClick(e, 'cluster')}
        onDoubleClick={(e: any) => handleDoubleClick(e, 'cluster')}
        onPointerMove={(e: any) => handlePointerMove(e, 'cluster')}
        onPointerOut={handlePointerOut}
        castShadow
        receiveShadow
        frustumCulled={true}
      />
      
      {/* @ts-ignore */}
      <instancedMesh
        ref={pulseMeshRef}
        args={[pulseGeo, pulseMat, 100]}
        onClick={(e: any) => handleClick(e, 'pulse')}
        onDoubleClick={(e: any) => handleDoubleClick(e, 'pulse')}
        onPointerMove={(e: any) => handlePointerMove(e, 'pulse')}
        onPointerOut={handlePointerOut}
        frustumCulled={false}
      />
    </>
  );
}
