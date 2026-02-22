/**
 * File Ring Layout Engine
 * Places files in rings around their parent folders
 * Stable in world space (doesn't rotate with camera)
 */

import type { GraphNode, GraphEdge } from '@/types';
import { LAYOUT_CONFIG, NODE_CONFIG } from '@/constants';

export interface FileRingConfig {
  baseRadius: number;
  radiusMultiplier: number;
  maxRadius: number;
  minRadius: number;
  yOffset: number;
  maxFilesPerRing: number;
  filesPerShell: number;
}

export interface RingPosition {
  x: number;
  y: number;
  z: number;
  angle: number;
  radius: number;
  shell: number;
}

const DEFAULT_RING_CONFIG: FileRingConfig = {
  baseRadius: 2.4,
  radiusMultiplier: 0.35,
  maxRadius: 10,
  minRadius: 1.5,
  yOffset: LAYOUT_CONFIG.FILE_LANE_Y,
  maxFilesPerRing: 80,
  filesPerShell: 24,
};

/**
 * Calculate file ring positions for files around a parent folder
 */
export function calculateFileRing(
  parentNode: GraphNode,
  files: GraphNode[],
  config: Partial<FileRingConfig> = {}
): Map<string, RingPosition> {
  const fullConfig = { ...DEFAULT_RING_CONFIG, ...config };
  const positions = new Map<string, RingPosition>();
  
  if (files.length === 0) return positions;

  // Sort files by importance (size, name, etc)
  const sortedFiles = [...files].sort((a, b) => {
    // Prioritize by type group, then by name
    const aGroup = a.mimeGroup || 'unknown';
    const bGroup = b.mimeGroup || 'unknown';
    if (aGroup !== bGroup) return aGroup.localeCompare(bGroup);
    return a.name.localeCompare(b.name);
  });

  // Group files by extension for visual organization
  const groups = groupFilesByExtension(sortedFiles);
  
  // Calculate number of shells needed
  const totalFiles = sortedFiles.length;
  const numShells = Math.ceil(totalFiles / fullConfig.filesPerShell);
  
  let fileIndex = 0;
  
  for (let shell = 0; shell < numShells; shell++) {
    // Calculate radius for this shell
    const shellRadius = calculateShellRadius(
      parentNode,
      shell,
      numShells,
      fullConfig
    );
    
    // Files in this shell
    const filesInShell = Math.min(
      fullConfig.filesPerShell,
      totalFiles - fileIndex
    );
    
    // Angular spacing
    const angleStep = (2 * Math.PI) / filesInShell;
    
    // Starting angle - offset per shell to avoid alignment
    const startAngle = shell * (Math.PI / 6);
    
    for (let i = 0; i < filesInShell; i++) {
      const file = sortedFiles[fileIndex];
      if (!file) break;
      
      const angle = startAngle + i * angleStep;
      
      // Calculate position relative to parent
      // Ring lies on XY plane (stable in world space)
      const x = parentNode.x + Math.cos(angle) * shellRadius;
      const z = parentNode.z + Math.sin(angle) * shellRadius;
      const y = parentNode.y + fullConfig.yOffset;
      
      positions.set(file.id, {
        x,
        y,
        z,
        angle,
        radius: shellRadius,
        shell,
      });
      
      fileIndex++;
    }
  }
  
  return positions;
}

/**
 * Calculate radius for a shell based on parent size and shell index
 */
function calculateShellRadius(
  parentNode: GraphNode,
  shellIndex: number,
  totalShells: number,
  config: FileRingConfig
): number {
  // Base radius based on parent node size
  const parentSize = parentNode.size || NODE_CONFIG.FOLDER_SIZE;
  
  // Scale based on descendant count (larger folders get bigger rings)
  const descendantScale = Math.log10(Math.max(parentNode.descendantCount, 10)) / 2;
  
  // Shell expansion
  const shellScale = 1 + shellIndex * 0.6;
  
  const radius = config.baseRadius * descendantScale * shellScale;
  
  return Math.min(Math.max(radius, config.minRadius), config.maxRadius);
}

/**
 * Group files by extension for visual organization
 */
function groupFilesByExtension(files: GraphNode[]): Map<string, GraphNode[]> {
  const groups = new Map<string, GraphNode[]>();
  
  for (const file of files) {
    const ext = file.extension || 'unknown';
    if (!groups.has(ext)) {
      groups.set(ext, []);
    }
    groups.get(ext)!.push(file);
  }
  
  return groups;
}

/**
 * Check if a file position would collide with other nodes
 */
export function checkRingCollisions(
  positions: Map<string, RingPosition>,
  existingNodes: Map<string, GraphNode>,
  minDistance: number = LAYOUT_CONFIG.MIN_NODE_DISTANCE
): Map<string, RingPosition> {
  const adjusted = new Map(positions);
  const nodesArray = Array.from(existingNodes.values());
  
  const adjustedArray = Array.from(adjusted.entries());
  for (const [fileId, pos] of adjustedArray) {
    // Check collision with existing nodes
    for (const node of nodesArray) {
      if (node.type === 'file') continue; // Don't check against other files
      
      const dx = pos.x - node.x;
      const dy = pos.y - node.y;
      const dz = pos.z - node.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      
      if (dist < minDistance) {
        // Push away from collision
        const pushFactor = minDistance / Math.max(dist, 0.1);
        pos.x = node.x + dx * pushFactor;
        pos.z = node.z + dz * pushFactor;
      }
    }
  }
  
  return adjusted;
}

/**
 * Generate ring positions for all expanded folders
 */
export function generateAllFileRings(
  nodes: Map<string, GraphNode>,
  edges: Map<string, GraphEdge>,
  expandedNodes: Set<string>,
  renderFiles: boolean
): Map<string, RingPosition> {
  if (!renderFiles) return new Map();
  
  const allPositions = new Map<string, RingPosition>();
  
  // Find all expanded folders
  const expandedArray = Array.from(expandedNodes);
  for (const nodeId of expandedArray) {
    const folder = nodes.get(nodeId);
    if (!folder || folder.type !== 'directory') continue;
    
    // Find direct file children
    const files: GraphNode[] = [];
    const edgesArray = Array.from(edges.values());
    
    for (const edge of edgesArray) {
      if (edge.sourceId === nodeId && edge.type === 'parent-child') {
        const child = nodes.get(edge.targetId);
        if (child && child.type === 'file' && child.isVisible) {
          files.push(child);
        }
      }
    }
    
    if (files.length > 0) {
      const ringPositions = calculateFileRing(folder, files);
      
      // Merge into all positions
      const ringArray = Array.from(ringPositions.entries());
      for (const [fileId, pos] of ringArray) {
        allPositions.set(fileId, pos);
      }
    }
  }
  
  return allPositions;
}

/**
 * Calculate edge from folder to file in ring
 */
export function calculateRingEdge(
  folderNode: GraphNode,
  filePosition: RingPosition
): { start: { x: number; y: number; z: number }; end: { x: number; y: number; z: number } } {
  return {
    start: {
      x: folderNode.x,
      y: folderNode.y,
      z: folderNode.z,
    },
    end: {
      x: filePosition.x,
      y: filePosition.y,
      z: filePosition.z,
    },
  };
}
