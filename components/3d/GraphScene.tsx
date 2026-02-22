'use client';

import { useRef, useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useGraphStore } from '@/store/useGraphStore';
import { Nodes } from './Nodes';
import { Edges } from './Edges';
import { Labels } from './Labels';
import { createRadialLayout } from '@/engine/layout/radialLayout';
import { createLODEngine } from '@/engine/layout/lod';
import { CAMERA_CONFIG } from '@/constants';
import type { GraphNode } from '@/types';

// ─── Camera config override for 360° orbit ─────────────────────────────────
// We unlock polar angle so users can view the graph from any angle
const RADIAL_CAM = {
  DEFAULT_POSITION: { x: 0, y: 600, z: 900 },
  FOV: 55,
  MIN_DIST: 80,
  MAX_DIST: 25000,
  DAMPING: 0.08,
  LERP_SPEED: 0.06,
};

// ─── Scene content ─────────────────────────────────────────────────────────

function SceneContent() {
  const {
    nodes,
    edges,
    rootId,
    expandedNodes,
    cameraTarget,
    cameraPosition,
    cameraNear,
    cameraFar,
    settings,
    updateNodes,
    setCameraPosition,
    setCameraTarget,
    fitView,
    updateCameraClipping,
    setLayoutComputing,
  } = useGraphStore();

  const controlsRef = useRef<any>(null);
  const lodEngine = useMemo(() => createLODEngine(), []);
  const [layoutApplied, setLayoutApplied] = useState(false);
  const [userControlActive, setUserControlActive] = useState(false); // Track user interaction
  const keysPressed = useRef<Set<string>>(new Set()); // WASD keys

  // WASD keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', ' ', 'shift'].includes(key)) {
        e.preventDefault();
        keysPressed.current.add(key);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressed.current.delete(key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Keep LOD thresholds in sync with user settings.
  useEffect(() => {
    const label = settings.labelDistance;
    const hide = settings.lodDistance;
    const detail = Math.min(label * 0.5, hide * 0.5);
    const icon = Math.min(label * 0.75, hide * 0.75);
    const fadeStart = Math.min(label, hide * 0.6);

    lodEngine.setConfig({
      LABEL_VISIBLE_DISTANCE: label as any,
      HIDE_DISTANCE: hide as any,
      DETAIL_DISTANCE: detail as any,
      ICON_DISTANCE: icon as any,
      FADE_START: fadeStart as any,
    });
  }, [lodEngine, settings.labelDistance, settings.lodDistance]);

  // Track user control state to prevent camera override during interaction
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const handleStart = () => {
      setUserControlActive(true);
      // Clear camera target when user starts controlling
      if (cameraTarget) {
        setCameraTarget(null);
      }
    };
    const handleEnd = () => setUserControlActive(false);

    controls.addEventListener('start', handleStart);
    controls.addEventListener('end', handleEnd);

    return () => {
      controls.removeEventListener('start', handleStart);
      controls.removeEventListener('end', handleEnd);
    };
  }, [cameraTarget, setCameraTarget]);

  // ── Layout effect — recalc on expand/collapse ────────────────────────────
  useEffect(() => {
    if (!rootId || nodes.size === 0) {
      setLayoutApplied(false);
      return;
    }

    setLayoutComputing(true);

    // Micro-delay so React can paint loading state
    const timer = setTimeout(() => {
      // Only lay out VISIBLE nodes
      const visibleNodes = new Map<string, GraphNode>();
      nodes.forEach((node, id) => {
        if (node.isVisible) visibleNodes.set(id, node);
      });

      if (visibleNodes.size === 0) {
        setLayoutComputing(false);
        return;
      }

      // Only edges connecting two visible nodes
      const visibleEdges = new Map(edges);
      visibleEdges.forEach((edge, id) => {
        if (!visibleNodes.has(edge.sourceId) || !visibleNodes.has(edge.targetId)) {
          visibleEdges.delete(id);
        }
      });

      const visibleRootId = visibleNodes.has(rootId)
        ? rootId
        : Array.from(visibleNodes.keys())[0];

      // ── Radial layout ──────────────────────────────────────────────────
      const engine = createRadialLayout({
        depthRadius: 280,      // Larger spacing
        minSiblingSpacing: 80,
        rootConeAngle: Math.PI * 2,
        coneNarrowFactor: 0.72,
        yDropPerDepth: 110,    // More vertical separation
        yJitter: 40,
      });

      const layout = engine.calculate(visibleNodes, visibleEdges, visibleRootId);

      // ── Validate non-degenerate (log stats in dev) ──────────────────
      if (process.env.NODE_ENV === 'development') {
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        layout.positions.forEach(({ x, y, z }) => {
          minX = Math.min(minX, x); maxX = Math.max(maxX, x);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
          minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
        });
        const xRange = maxX - minX;
        const yRange = maxY - minY;
        const zRange = maxZ - minZ;
        console.debug('[RadialLayout] Bounds:', {
          x: `${minX.toFixed(0)}…${maxX.toFixed(0)} (${xRange.toFixed(0)})`,
          y: `${minY.toFixed(0)}…${maxY.toFixed(0)} (${yRange.toFixed(0)})`,
          z: `${minZ.toFixed(0)}…${maxZ.toFixed(0)} (${zRange.toFixed(0)})`,
          nodes: layout.positions.size,
          degenerate: zRange < 0.1 * xRange ? '⚠️ YES — flat' : '✅ 3D OK',
        });
      }

      // Update positions in store
      const updates = new Map<string, Partial<GraphNode>>();
      const indexMap = engine.getIndexMap();
      layout.positions.forEach(({ x, y, z }, id) => {
        if (visibleNodes.has(id)) {
          updates.set(id, { x, y, z, indexInParent: indexMap.get(id) ?? 0 });
        }
      });

      if (updates.size > 0) {
        updateNodes(updates);
        updateCameraClipping(layout.bounds);
        setLayoutApplied(true);
        setLayoutComputing(false);

        // Auto-fit view after first layout
        if (!layoutApplied && settings.autoArrangeOnLoad) {
          setTimeout(() => fitView(), 150);
        }
      } else {
        setLayoutComputing(false);
      }
    }, 16);

    return () => clearTimeout(timer);
  // Recalc when: a different folder is loaded, or the expand set changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootId, expandedNodes.size, settings.renderFiles]);

  // ── Camera animation frame with WASD controls ───────────────────────────────────────────────
  useFrame((state) => {
    const camera = state.camera;
    const controls = controlsRef.current;

    // WASD camera movement - SLOWER SPEED
    if (keysPressed.current.size > 0) {
      // Clear camera target when user starts moving
      if (cameraTarget) {
        setCameraTarget(null);
      }
      
      const speed = 15; // Reduced from 30 to 15 for smoother control
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const up = new THREE.Vector3(0, 1, 0);
      
      const movement = new THREE.Vector3();

      if (keysPressed.current.has('w')) movement.add(forward.multiplyScalar(speed));
      if (keysPressed.current.has('s')) movement.add(forward.multiplyScalar(-speed));
      if (keysPressed.current.has('a')) movement.add(right.multiplyScalar(-speed));
      if (keysPressed.current.has('d')) movement.add(right.multiplyScalar(speed));
      if (keysPressed.current.has(' ')) movement.add(up.multiplyScalar(speed));
      if (keysPressed.current.has('shift')) movement.add(up.multiplyScalar(-speed));

      camera.position.add(movement);
      if (controls) {
        controls.target.add(movement); // Move target with camera
      }
    }

    if (controls) {
      // Only apply programmatic camera animation when user is NOT controlling
      if (!userControlActive && cameraTarget) {
        const target = new THREE.Vector3(cameraTarget.x, cameraTarget.y, cameraTarget.z);
        controls.target.lerp(target, RADIAL_CAM.LERP_SPEED);
      }

      if (!userControlActive) {
        const targetPos = new THREE.Vector3(
          cameraPosition.x,
          cameraPosition.y,
          cameraPosition.z
        );
        camera.position.lerp(targetPos, RADIAL_CAM.LERP_SPEED * 0.5);
      }
      
      controls.update();
    }

    // Always sync camera position to store for LOD calculations
    setCameraPosition({
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
    });

    lodEngine.setCameraPosition(camera.position.x, camera.position.y, camera.position.z);
  });

  // LOD state
  // IMPORTANT: LOD depends on camera distance. If we only memoize by `nodes`,
  // labels and visibility will look "stuck" when the user zooms/rotates.
  const lodState = useMemo(
    () => lodEngine.calculateLOD(nodes),
    [
      nodes,
      lodEngine,
      cameraPosition.x,
      cameraPosition.y,
      cameraPosition.z,
      settings.showLabels,
      settings.labelDistance,
      settings.lodDistance,
    ]
  );

  if (!rootId || nodes.size === 0) return null;

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={[RADIAL_CAM.DEFAULT_POSITION.x, RADIAL_CAM.DEFAULT_POSITION.y, RADIAL_CAM.DEFAULT_POSITION.z]}
        fov={RADIAL_CAM.FOV}
        near={cameraNear}
        far={cameraFar}
      />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={RADIAL_CAM.DAMPING}
        minDistance={RADIAL_CAM.MIN_DIST}
        maxDistance={RADIAL_CAM.MAX_DIST}
        // ✅ Full 360° vertical orbit — no polar lock
        maxPolarAngle={Math.PI}
        minPolarAngle={0}
        enablePan={true}
        panSpeed={1.2}
        rotateSpeed={0.8}
        zoomSpeed={1.2}
        mouseButtons={{
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN, // Right-click for pan
        }}
      />

      {/* Ambient fill */}
      {/* @ts-ignore */}
      <ambientLight intensity={settings.presentationMode ? 0.55 : 0.35} />

      {/* Hemisphere light for better node visibility against dark background */}
      {/* @ts-ignore */}
      <hemisphereLight
        args={['#8b5cf6', '#1e3a8a', settings.presentationMode ? 0.6 : 0.8]}
        position={[0, 1, 0]}
      />

      {/* Key light — top-right front */}
      {/* @ts-ignore */}
      <directionalLight
        position={[120, 200, 100]}
        intensity={settings.presentationMode ? 1.0 : 0.85}
        castShadow
        color="#ffffff"
      />

      {/* Fill light — left back, indigo tint */}
      {/* @ts-ignore */}
      <directionalLight
        position={[-100, 80, -120]}
        intensity={0.45}
        color="#6366f1"
      />

      {/* Point light at origin — gives nodes near root a glow */}
      {/* @ts-ignore */}
      <pointLight
        position={[0, 0, 0]}
        intensity={settings.presentationMode ? 0.1 : 0.4}
        color="#8b5cf6"
        distance={800}
        decay={2}
      />

      {/* Background Color — handled in Canvas onCreated for type-safety */}


      {/* Stars background */}
      {!settings.presentationMode && (
        <Stars
          radius={2000}
          depth={1000}
          count={settings.performanceMode ? 800 : 3000}
          factor={6}
          saturation={0.4}
          fade
          speed={0.3}
        />
      )}

      {/* Graph */}
      <Edges edges={edges} nodes={nodes} />
      <Nodes nodes={nodes} lodState={lodState} />
      <Labels nodes={nodes} lodState={lodState} />
    </>
  );
}

// ─── Public component ───────────────────────────────────────────────────────

export function GraphScene() {
  const { settings } = useGraphStore();

  return (
    <div className="w-full h-full">
      <Canvas
        gl={{
          antialias: !settings.performanceMode,
          alpha: false, // Solid background
          powerPreference: settings.performanceMode ? 'low-power' : 'high-performance',
          stencil: false,
          depth: true,
          toneMappingExposure: 1.5, // Increase exposure for better visibility
        }}
        camera={{ position: [0, 600, 900], fov: 55 }}
        dpr={settings.performanceMode ? [1, 1] : [1, 2]}
        style={{
          background: '#020617',
        }}
        onCreated={({ scene, gl }) => {
          scene.background = new THREE.Color('#020617');
          scene.fog = new THREE.FogExp2('#020617', 0.00008); // Reduce fog density
          gl.toneMappingExposure = 1.5; // Better node visibility
        }}
      >
        <SceneContent />
      </Canvas>
    </div>
  );
}
