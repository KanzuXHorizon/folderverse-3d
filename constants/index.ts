/**
 * Global Constants for Folderverse 3D Enterprise
 * Production-grade configuration
 */

// ============================================
// COLOR SYSTEM - HIERARCHICAL DEPTH COLORS (Enhanced)
// ============================================

export const DEPTH_COLORS = {
  0: { hex: 0x6366f1, css: '#6366f1', name: 'Indigo', emissive: 0x3730a3 },
  1: { hex: 0x8b5cf6, css: '#8b5cf6', name: 'Violet', emissive: 0x6d28d9 },
  2: { hex: 0xa855f7, css: '#a855f7', name: 'Purple', emissive: 0x7e22ce },
  3: { hex: 0xd946ef, css: '#d946ef', name: 'Fuchsia', emissive: 0xa21caf },
  4: { hex: 0xec4899, css: '#ec4899', name: 'Pink', emissive: 0xbe185d },
  5: { hex: 0xf43f5e, css: '#f43f5e', name: 'Rose', emissive: 0xbe123c },
  6: { hex: 0xf97316, css: '#f97316', name: 'Orange', emissive: 0xc2410c },
} as const;

export const getDepthColor = (depth: number): { hex: number; css: string; name: string; emissive: number } => {
  return DEPTH_COLORS[Math.min(depth, 6) as keyof typeof DEPTH_COLORS] || DEPTH_COLORS[6];
};

// ============================================
// FILE TYPE COLORS (Enhanced with emissive)
// ============================================

export const FILE_TYPE_COLORS = {
  code: { hex: 0x22d3ee, css: '#22d3ee', icon: '💻', emissive: 0x0891b2 },
  markdown: { hex: 0xfb923c, css: '#fb923c', icon: '📝', emissive: 0xc2410c },
  image: { hex: 0xf472b6, css: '#f472b6', icon: '🖼️', emissive: 0xbe185d },
  pdf: { hex: 0xef4444, css: '#ef4444', icon: '📄', emissive: 0xb91c1c },
  text: { hex: 0x94a3b8, css: '#94a3b8', icon: '📃', emissive: 0x475569 },
  json: { hex: 0xeab308, css: '#eab308', icon: '📋', emissive: 0xa16207 },
  yaml: { hex: 0x60a5fa, css: '#60a5fa', icon: '⚙️', emissive: 0x2563eb },
  binary: { hex: 0x64748b, css: '#64748b', icon: '🔧', emissive: 0x334155 },
  html: { hex: 0xe34c26, css: '#e34c26', icon: '🌐', emissive: 0xb91c1c },
  css: { hex: 0x264de4, css: '#264de4', icon: '🎨', emissive: 0x1e3a8a },
} as const;

// ============================================
// UI COLORS
// ============================================

export const UI_COLORS = {
  selected: 0xfde047,      // Bright yellow for selection
  selectedEdge: 0xfde047,  // Matching yellow for edges
  hovered: 0x4ade80,
  dimmed: 0x0f172a,        // Very dark for dimmed
  dimmedEdge: 0x1e293b,    // Dark gray for dimmed edges
  edge: 0x475569,
  edgeFocused: 0x6366f1,
  edgeHighlight: 0x22d3ee,
  glow: 0x8b5cf6,
  background: 0x0f172a,
  grid: 0x1e293b,
} as const;

// ============================================
// LAYOUT CONSTANTS (Multiple layout algorithms)
// ============================================

export type LayoutAlgorithm = 'hierarchical' | 'radial' | 'force' | 'tree' | 'circular';

export const LAYOUT_CONFIG = {
  // Current algorithm
  algorithm: 'hierarchical' as LayoutAlgorithm,
  
  // Hierarchical layout (current default)
  hierarchical: {
    DEPTH_GAP: 120,
    SIBLING_GAP: 80,
    LEVEL_HEIGHT: 100,
    FOLDER_LANE_Y: 50,
    FILE_LANE_Y: -50,
    MIN_NODE_DISTANCE: 150,
    COLLISION_ITERATIONS: 5,
    CLUSTER_THRESHOLD: 20,
    CLUSTER_BUCKET_SIZE: 8,
    ADAPTIVE_SPACING: true,
    WEIGHT_FACTOR: 0.4,
  },
  
  // Radial layout (circular from center)
  radial: {
    CENTER_RADIUS: 0,
    RADIUS_INCREMENT: 150,
    ANGULAR_SPACING: 0.3,
    DEPTH_RADIUS_MULTIPLIER: 1.5,
  },
  
  // Force-directed layout (physics-based)
  force: {
    LINK_DISTANCE: 120,
    LINK_STRENGTH: 0.5,
    CHARGE_STRENGTH: -300,
    CENTER_STRENGTH: 0.1,
    COLLISION_RADIUS: 50,
    ALPHA_DECAY: 0.02,
    VELOCITY_DECAY: 0.4,
  },
  
  // Tree layout (traditional tree)
  tree: {
    LEVEL_HEIGHT: 150,
    SIBLING_GAP: 100,
    SUBTREE_SEPARATION: 200,
    PARENT_CHILD_DISTANCE: 150,
  },
  
  // Circular layout (nodes in circles by depth)
  circular: {
    INNER_RADIUS: 200,
    RADIUS_INCREMENT: 180,
    ANGULAR_OFFSET: 0,
  },
} as const;

// ============================================
// CAMERA CONFIG (Adaptive & Stable)
// ============================================

export const CAMERA_CONFIG = {
  DEFAULT_FOV: 50,
  NEAR: 1,
  FAR: 10000,
  MIN_DISTANCE: 100,
  MAX_DISTANCE: 20000,
  DEFAULT_POSITION: { x: 0, y: 500, z: 1200 },
  MAX_POLAR_ANGLE: Math.PI / 2 - 0.05, // Prevent going below ground
  DAMPING: 0.08,
  TRANSITION_SPEED: 0.06,
} as const;

// ============================================
// LOD CONFIG (Level of Detail)
// ============================================

export const LOD_CONFIG = {
  LABEL_VISIBLE_DISTANCE: 1200,
  DETAIL_DISTANCE: 600,
  ICON_DISTANCE: 900,
  HIDE_DISTANCE: 2500,
  FADE_START: 1200,
  MAX_LABELS: 100,
  LABEL_FADE_DISTANCE: 1000,
} as const;

// ============================================
// NODE CONFIG (Visual sizes - Balanced for performance and aesthetics)
// ============================================

export const NODE_CONFIG = {
  FOLDER_SIZE: 22,      // Balanced size
  FILE_SIZE: 14,        // Smaller for distinction
  CLUSTER_SIZE: 30,     // Medium size
  ROOT_SIZE: 40,        // Prominent but not huge
  HOVER_SCALE: 1.4,     // Nice hover effect
  SELECTED_SCALE: 1.7,  // Clear selection
  PULSE_SPEED: 2,
  SELECTION_HALO_SIZE: 2.0,
} as const;

// ============================================
// EXCLUDE PATTERNS (Enterprise defaults)
// ============================================

export const DEFAULT_EXCLUDE_PATTERNS = [
  // Package managers
  'node_modules',
  'bower_components',
  'vendor',
  
  // Build outputs
  'dist',
  'build',
  '.next',
  'out',
  'target',
  'bin',
  'obj',
  
  // Version control
  '.git',
  '.svn',
  '.hg',
  
  // IDE/Editor
  '.vscode',
  '.idea',
  '.vs',
  '*.swp',
  '*.swo',
  '*~',
  
  // Cache/Temp
  '.cache',
  '.turbo',
  '.vercel',
  '.netlify',
  'coverage',
  '.nyc_output',
  
  // Logs
  '*.log',
  'logs',
  
  // OS files
  '.DS_Store',
  'Thumbs.db',
  'desktop.ini',
  
  // Temp files
  '*.tmp',
  '*.temp',
  '.temp',
  'tmp',
  'temp',
  
  // Lock files (optional)
  // 'package-lock.json',
  // 'yarn.lock',
  // 'pnpm-lock.yaml',
] as const;

// ============================================
// FILE TYPE MAPPINGS (Comprehensive)
// ============================================

export const EXTENSION_TO_LANGUAGE: Record<string, string> = {
  // JavaScript/TypeScript
  js: 'javascript', jsx: 'jsx', ts: 'typescript', tsx: 'tsx',
  mjs: 'javascript', cjs: 'javascript', 
  
  // Web
  html: 'html', htm: 'html', xhtml: 'html',
  css: 'css', scss: 'scss', sass: 'sass', less: 'less',
  
  // .NET / Razor
  cshtml: 'html',  // Razor files
  vbhtml: 'html',
  cs: 'csharp',
  vb: 'vbnet',
  fs: 'fsharp',
  
  // Data formats
  json: 'json', jsonc: 'json',
  yaml: 'yaml', yml: 'yaml',
  toml: 'toml',
  xml: 'xml',
  
  // Backend
  py: 'python', pyw: 'python', pyi: 'python',
  java: 'java',
  rb: 'ruby',
  php: 'php',
  go: 'go',
  rs: 'rust',
  c: 'c', cpp: 'cpp', cc: 'cpp', cxx: 'cpp', h: 'c', hpp: 'cpp',
  swift: 'swift',
  kt: 'kotlin', kts: 'kotlin',
  scala: 'scala',
  
  // Shell
  sh: 'bash', bash: 'bash', zsh: 'zsh', fish: 'fish',
  ps1: 'powershell', psd1: 'powershell', psm1: 'powershell',
  bat: 'batch', cmd: 'batch',
  
  // Database
  sql: 'sql',
  prisma: 'prisma',
  
  // Config
  dockerfile: 'dockerfile',
  makefile: 'makefile',
  cmake: 'cmake',
  
  // Documentation
  md: 'markdown', mdx: 'markdown',
};

export const EXTENSION_TO_MIME_GROUP: Record<string, MimeGroup> = {
  // Code
  js: 'code', jsx: 'code', ts: 'code', tsx: 'code', mjs: 'code', cjs: 'code',
  py: 'code', pyw: 'code', pyi: 'code',
  java: 'code',
  rb: 'code',
  php: 'code',
  go: 'code',
  rs: 'code',
  c: 'code', cpp: 'code', cc: 'code', h: 'code', hpp: 'code',
  swift: 'code',
  kt: 'code', kts: 'code',
  scala: 'code',
  sh: 'code', bash: 'code', zsh: 'code', ps1: 'code', bat: 'code',
  sql: 'code',
  
  // HTML/Template
  html: 'html', htm: 'html', xhtml: 'html',
  cshtml: 'html',  // Razor
  vbhtml: 'html',
  
  // CSS
  css: 'css', scss: 'css', sass: 'css', less: 'css',
  
  // Markdown
  md: 'markdown', mdx: 'markdown',
  
  // Images
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image',
  webp: 'image', svg: 'image', bmp: 'image', ico: 'image',
  tiff: 'image', tif: 'image',
  
  // PDF
  pdf: 'pdf',
  
  // JSON
  json: 'json', jsonc: 'json',
  
  // YAML
  yaml: 'yaml', yml: 'yaml',
  
  // Text
  txt: 'text', log: 'text', csv: 'text', tsv: 'text',
  env: 'text', ini: 'text', config: 'text',
};

// Extensions that should be treated as text even with octet-stream mime
export const TEXT_LIKE_EXTENSIONS = new Set([
  'cshtml', 'vbhtml', 'razor',
  'cs', 'vb', 'fs',
  'txt', 'md', 'json', 'xml', 'yaml', 'yml',
  'sql', 'prisma',
  'env', 'ini', 'conf', 'config',
  'sh', 'bash', 'zsh', 'ps1', 'bat', 'cmd',
  'dockerfile', 'makefile', 'cmake',
]);

// ============================================
// INDEXER CONFIG
// ============================================

export const INDEXER_CONFIG = {
  DEFAULT_MAX_DEPTH: 3,        // Conservative default
  MAX_MAX_DEPTH: 12,
  CHUNK_SIZE: 64 * 1024,
  MAX_PREVIEW_SIZE: 1024 * 1024,
  PROGRESS_INTERVAL: 100,
  
  // Default scope
  DEFAULT_RENDER_FILES: true,  // Show files by default
  DEFAULT_FILE_VISIBILITY: 'on-demand' as const,
};

// ============================================
// ANIMATION CONFIG
// ============================================

export const ANIMATION_CONFIG = {
  CAMERA_TRANSITION_DURATION: 800,
  NODE_EXPAND_DURATION: 400,
  HOVER_TRANSITION_DURATION: 200,
  PULSE_DURATION: 2000,
  LAYOUT_ANIMATION_SPEED: 0.08,
};

// ============================================
// STORAGE KEYS
// ============================================

export const STORAGE_KEYS = {
  SETTINGS: 'folderverse:settings:v2',
  PANEL_STATE: 'folderverse:panel:state',
  LAST_FOLDER_HANDLE: 'folderverse:last:folder',
};

// ============================================
// UI CONFIG
// ============================================

export const UI_CONFIG = {
  PANEL_DEFAULT_WIDTH: 360,
  PANEL_MIN_WIDTH: 280,
  PANEL_MAX_WIDTH: 500,
  PANEL_COMPACT_WIDTH: 64,
  TOP_BAR_HEIGHT: 48,
};

// ============================================
// KEYBOARD SHORTCUTS
// ============================================

export const KEYBOARD_SHORTCUTS = {
  // Global
  COMMAND_PALETTE: 'mod+k',
  SEARCH_NODES: 'mod+p',
  
  // Navigation
  FOCUS_NODE: 'f',
  AUTO_ARRANGE: 'a',
  RESET_VIEW: 'r',
  OVERVIEW: 'o',
  
  // Panel
  TOGGLE_PANEL: '\\',
  COLLAPSE_PANEL: '[',
  EXPAND_PANEL: ']',
  
  // Selection
  CLEAR_SELECTION: 'escape',
  EXPAND_NODE: 'enter',
  COLLAPSE_NODE: 'backspace',
  
  // View
  ZOOM_IN: '=',
  ZOOM_OUT: '-',
  TOGGLE_LABELS: 'l',
  TOGGLE_FOG: 'g',
};

// MimeGroup type re-export for convenience
export type MimeGroup = import('@/types').MimeGroup;
