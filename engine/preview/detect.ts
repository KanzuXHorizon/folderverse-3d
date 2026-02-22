/**
 * Production-Grade File Type Detection Engine
 * Handles edge cases like .cshtml with application/octet-stream mime
 */

import type { MimeGroup } from '@/types';
import { EXTENSION_TO_MIME_GROUP, EXTENSION_TO_LANGUAGE, TEXT_LIKE_EXTENSIONS } from '@/constants';
import { getFileExtension } from '@/lib/utils';

export interface FileTypeInfo {
  mimeGroup: MimeGroup;
  language?: string;
  mimeType: string;
  isPreviewable: boolean;
  isText: boolean;
  extension: string;
}

// Extended MIME type mappings including .cshtml and other template files
const MIME_TYPES: Record<string, string> = {
  // Images
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  tiff: 'image/tiff',
  tif: 'image/tiff',
  
  // Documents
  pdf: 'application/pdf',
  
  // Text
  txt: 'text/plain',
  md: 'text/markdown',
  mdx: 'text/markdown',
  csv: 'text/csv',
  log: 'text/plain',
  
  // Web/Template files (CRITICAL: .cshtml support)
  html: 'text/html',
  htm: 'text/html',
  xhtml: 'application/xhtml+xml',
  cshtml: 'text/html',           // Razor view files
  vbhtml: 'text/html',           // VB Razor view files
  razor: 'text/html',            // Razor components
  aspx: 'text/html',             // ASP.NET Web Forms
  ascx: 'text/html',             // ASP.NET User Controls
  master: 'text/html',           // ASP.NET Master Pages
  
  // CSS
  css: 'text/css',
  scss: 'text/x-scss',
  sass: 'text/x-sass',
  less: 'text/x-less',
  
  // Code - JavaScript/TypeScript
  js: 'application/javascript',
  jsx: 'application/javascript',
  ts: 'application/typescript',
  tsx: 'application/typescript',
  mjs: 'application/javascript',
  cjs: 'application/javascript',
  
  // Code - Data formats
  json: 'application/json',
  jsonc: 'application/json',
  xml: 'application/xml',
  yaml: 'application/yaml',
  yml: 'application/yaml',
  toml: 'application/toml',
  
  // Code - .NET
  cs: 'text/x-csharp',
  vb: 'text/x-vbnet',
  fs: 'text/x-fsharp',
  fsx: 'text/x-fsharp',
  
  // Code - Other languages
  py: 'text/x-python',
  pyw: 'text/x-python',
  pyi: 'text/x-python',
  java: 'text/x-java',
  rb: 'text/x-ruby',
  php: 'text/x-php',
  go: 'text/x-go',
  rs: 'text/x-rust',
  swift: 'text/x-swift',
  kt: 'text/x-kotlin',
  kts: 'text/x-kotlin',
  scala: 'text/x-scala',
  c: 'text/x-c',
  cpp: 'text/x-c++',
  cc: 'text/x-c++',
  cxx: 'text/x-c++',
  h: 'text/x-c',
  hpp: 'text/x-c++',
  
  // Shell scripts
  sh: 'application/x-sh',
  bash: 'application/x-sh',
  zsh: 'application/x-zsh',
  fish: 'application/x-fish',
  ps1: 'application/x-powershell',
  psd1: 'application/x-powershell',
  psm1: 'application/x-powershell',
  bat: 'application/x-bat',
  cmd: 'application/x-bat',
  
  // Config files
  sql: 'application/x-sql',
  prisma: 'application/x-prisma',
  env: 'text/x-properties',
  ini: 'text/x-properties',
  conf: 'text/x-properties',
  config: 'text/x-properties',
  properties: 'text/x-properties',
  
  // Docker/Make
  dockerfile: 'text/x-dockerfile',
  makefile: 'text/x-makefile',
  cmake: 'text/x-cmake',
  
  // Binary
  exe: 'application/octet-stream',
  dll: 'application/octet-stream',
  so: 'application/octet-stream',
  dylib: 'application/octet-stream',
  bin: 'application/octet-stream',
  dat: 'application/octet-stream',
};

// Binary file signatures for magic byte detection
const BINARY_SIGNATURES = [
  { signature: [0x89, 0x50, 0x4E, 0x47], ext: 'png' },      // PNG
  { signature: [0xFF, 0xD8, 0xFF], ext: 'jpg' },           // JPEG
  { signature: [0x47, 0x49, 0x46, 0x38], ext: 'gif' },     // GIF
  { signature: [0x52, 0x49, 0x46, 0x46], ext: 'webp' },    // WEBP
  { signature: [0x25, 0x50, 0x44, 0x46], ext: 'pdf' },     // PDF
  { signature: [0x50, 0x4B, 0x03, 0x04], ext: 'zip' },     // ZIP
  { signature: [0x1F, 0x8B], ext: 'gz' },                  // GZIP
  { signature: [0x42, 0x4D], ext: 'bmp' },                 // BMP
];

// Extensions that are always text-like even with octet-stream mime
const ALWAYS_TEXT_EXTENSIONS = new Set([
  // Web templates
  'cshtml', 'vbhtml', 'razor', 'aspx', 'ascx', 'master',
  // Source code
  'cs', 'vb', 'fs', 'fsx',
  // Web
  'html', 'htm', 'css', 'scss', 'sass', 'less',
  // Data
  'json', 'xml', 'yaml', 'yml', 'toml',
  // Config
  'env', 'ini', 'conf', 'config', 'properties',
  // Scripts
  'sql', 'prisma', 'dockerfile', 'makefile', 'cmake',
  // Documentation
  'md', 'mdx', 'txt', 'log', 'csv',
]);

export class FileTypeDetector {
  /**
   * Main detect method - handles extension + mime fallback
   */
  static detect(filename: string, mimeType?: string): FileTypeInfo {
    const ext = getFileExtension(filename).toLowerCase();
    
    // Priority 1: Check if extension is in our known mappings
    let detectedGroup = (EXTENSION_TO_MIME_GROUP[ext] as MimeGroup);
    let detectedLanguage: string | undefined = EXTENSION_TO_LANGUAGE[ext];
    let detectedMime = MIME_TYPES[ext] || mimeType || 'application/octet-stream';
    
    // Priority 2: Handle application/octet-stream fallback
    // Many servers return octet-stream for unknown text files like .cshtml
    if (mimeType === 'application/octet-stream' || !detectedGroup) {
      if (ALWAYS_TEXT_EXTENSIONS.has(ext)) {
        // Force text-like detection
        detectedGroup = this.inferGroupFromExtension(ext);
        detectedLanguage = (EXTENSION_TO_LANGUAGE[ext] || this.inferLanguageFromExtension(ext)) as string | undefined;
        detectedMime = MIME_TYPES[ext] || `text/x-${ext}`;
      }
    }
    
    // Priority 3: Check mime type patterns
    if (!detectedGroup && mimeType) {
      detectedGroup = this.inferGroupFromMimeType(mimeType, ext);
    }
    
    // Default to binary if still unknown
    if (!detectedGroup) {
      detectedGroup = 'binary';
    }
    
    // Determine if previewable
    const isPreviewable = this.isPreviewable(detectedGroup, ext);
    const isText = detectedGroup !== 'binary' && detectedGroup !== 'image' && detectedGroup !== 'pdf';
    
    return {
      mimeGroup: detectedGroup,
      language: detectedLanguage,
      mimeType: detectedMime,
      isPreviewable,
      isText,
      extension: ext,
    };
  }
  
  /**
   * Infer MIME group from extension when not in main map
   */
  private static inferGroupFromExtension(ext: string): MimeGroup {
    // Template files
    if (['cshtml', 'vbhtml', 'razor', 'aspx', 'ascx', 'master'].includes(ext)) {
      return 'html';
    }
    // Source code
    if (['cs', 'vb', 'fs', 'fsx', 'java', 'py', 'rb', 'go', 'rs', 'swift', 'kt', 'scala'].includes(ext)) {
      return 'code';
    }
    // Scripts
    if (['sh', 'bash', 'zsh', 'ps1', 'bat', 'cmd'].includes(ext)) {
      return 'code';
    }
    // Config
    if (['env', 'ini', 'conf', 'properties', 'sql', 'prisma'].includes(ext)) {
      return 'text';
    }
    // Data
    if (['json', 'yaml', 'yml', 'toml', 'xml'].includes(ext)) {
      return ext as MimeGroup;
    }
    // Web
    if (['html', 'htm', 'css', 'scss', 'sass', 'less'].includes(ext)) {
      return ext === 'css' || ext === 'scss' || ext === 'sass' || ext === 'less' ? 'css' : 'html';
    }
    // Markdown
    if (['md', 'mdx'].includes(ext)) {
      return 'markdown';
    }
    
    return 'text';
  }
  
  /**
   * Infer language from extension
   */
  private static inferLanguageFromExtension(ext: string): string | undefined {
    const langMap: Record<string, string> = {
      cshtml: 'html',
      vbhtml: 'html',
      razor: 'html',
      aspx: 'html',
      ascx: 'html',
      master: 'html',
      cs: 'csharp',
      vb: 'vbnet',
      fs: 'fsharp',
      fsx: 'fsharp',
      env: 'properties',
      ini: 'properties',
      conf: 'properties',
      config: 'xml',
      properties: 'properties',
      prisma: 'prisma',
      dockerfile: 'dockerfile',
      makefile: 'makefile',
      cmake: 'cmake',
    };
    return langMap[ext];
  }
  
  /**
   * Infer group from MIME type
   */
  private static inferGroupFromMimeType(mimeType: string, ext: string): MimeGroup {
    const lower = mimeType.toLowerCase();
    
    if (lower.startsWith('image/')) return 'image';
    if (lower === 'application/pdf') return 'pdf';
    if (lower.includes('json')) return 'json';
    if (lower.includes('yaml') || lower.includes('yml')) return 'yaml';
    if (lower.includes('xml')) return 'text';
    if (lower.includes('html')) return 'html';
    if (lower.includes('css')) return 'css';
    if (lower.startsWith('text/')) {
      if (lower.includes('markdown')) return 'markdown';
      return 'text';
    }
    if (lower.includes('javascript') || lower.includes('typescript')) return 'code';
    
    // Check extension as fallback
    return this.inferGroupFromExtension(ext);
  }

  /**
   * Detect from file content (for files without extension or with wrong extension)
   */
  static detectFromContent(bytes: Uint8Array, filename?: string): FileTypeInfo {
    // Try to detect from magic bytes first
    const extFromSignature = this.detectFromSignature(bytes);
    
    if (extFromSignature) {
      const mockFilename = `file.${extFromSignature}`;
      return this.detect(mockFilename);
    }
    
    // Try to detect if it's text
    const isText = this.isTextContent(bytes);
    
    if (isText) {
      // Try to detect specific type from content
      const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 2000));
      
      // XML detection
      if (text.trimStart().startsWith('<?xml')) {
        return {
          mimeGroup: 'text',
          mimeType: 'application/xml',
          isPreviewable: true,
          isText: true,
          extension: 'xml',
        };
      }
      
      // HTML detection
      if (text.includes('<!DOCTYPE html') || text.includes('<html')) {
        return {
          mimeGroup: 'html',
          language: 'html',
          mimeType: 'text/html',
          isPreviewable: true,
          isText: true,
          extension: 'html',
        };
      }
      
      // JSON detection
      const trimmed = text.trim();
      if ((trimmed.startsWith('{') || trimmed.startsWith('['))) {
        try {
          JSON.parse(trimmed.slice(0, 1000));
          return {
            mimeGroup: 'json',
            language: 'json',
            mimeType: 'application/json',
            isPreviewable: true,
            isText: true,
            extension: 'json',
          };
        } catch {
          // Not valid JSON
        }
      }
      
      // Shebang detection
      if (trimmed.startsWith('#!')) {
        const shebang = trimmed.split('\n')[0];
        const lang = this.detectFromShebang(shebang);
        if (lang) {
          return {
            mimeGroup: 'code',
            language: lang,
            mimeType: 'text/x-script',
            isPreviewable: true,
            isText: true,
            extension: lang,
          };
        }
      }
      
      return {
        mimeGroup: 'text',
        mimeType: 'text/plain',
        isPreviewable: true,
        isText: true,
        extension: 'txt',
      };
    }
    
    // Binary
    return {
      mimeGroup: 'binary',
      mimeType: 'application/octet-stream',
      isPreviewable: false,
      isText: false,
      extension: 'bin',
    };
  }
  
  /**
   * Detect language from shebang line
   */
  private static detectFromShebang(shebang: string): string | undefined {
    const lower = shebang.toLowerCase();
    if (lower.includes('python')) return 'python';
    if (lower.includes('node')) return 'javascript';
    if (lower.includes('bash') || lower.includes('sh')) return 'bash';
    if (lower.includes('ruby')) return 'ruby';
    if (lower.includes('perl')) return 'perl';
    if (lower.includes('php')) return 'php';
    return undefined;
  }

  /**
   * Detect file extension from signature bytes
   */
  private static detectFromSignature(bytes: Uint8Array): string | null {
    for (const { signature, ext } of BINARY_SIGNATURES) {
      if (bytes.length >= signature.length) {
        const match = signature.every((byte, i) => bytes[i] === byte);
        if (match) return ext;
      }
    }
    return null;
  }

  /**
   * Check if content is text (heuristic)
   */
  private static isTextContent(bytes: Uint8Array): boolean {
    // Check for null bytes (indicates binary)
    const sampleSize = Math.min(bytes.length, 8000);
    let nullBytes = 0;
    
    for (let i = 0; i < sampleSize; i++) {
      if (bytes[i] === 0) {
        nullBytes++;
      }
    }
    
    // If more than 1% null bytes, likely binary
    if (nullBytes > sampleSize * 0.01) {
      return false;
    }
    
    // Try to decode as UTF-8
    try {
      const decoder = new TextDecoder('utf-8', { fatal: true });
      decoder.decode(bytes.slice(0, sampleSize));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if file type is previewable
   */
  private static isPreviewable(mimeGroup: MimeGroup, ext: string): boolean {
    const previewableGroups: MimeGroup[] = [
      'code', 'markdown', 'image', 'pdf', 'text', 'json', 'yaml', 'html', 'css'
    ];
    
    // Special case: .cshtml and other templates ARE previewable
    if (['cshtml', 'vbhtml', 'razor', 'aspx', 'ascx'].includes(ext)) {
      return true;
    }
    
    return previewableGroups.includes(mimeGroup);
  }

  /**
   * Get icon for file type
   */
  static getIcon(mimeGroup: MimeGroup, ext?: string): string {
    // Special cases first
    if (ext === 'cshtml' || ext === 'vbhtml' || ext === 'razor') return '🌐';
    if (ext === 'cs' || ext === 'vb' || ext === 'fs') return '🔷';
    if (ext === 'md' || ext === 'mdx') return '📝';
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '')) return '🖼️';
    if (ext === 'pdf') return '📄';
    if (['js', 'ts', 'jsx', 'tsx'].includes(ext || '')) return '⚡';
    if (['py', 'java', 'go', 'rs'].includes(ext || '')) return '🔧';
    
    const iconMap: Record<MimeGroup, string> = {
      code: '💻',
      markdown: '📝',
      image: '🖼️',
      pdf: '📄',
      text: '📃',
      json: '📋',
      yaml: '⚙️',
      binary: '🔧',
      html: '🌐',
      css: '🎨',
    };
    
    return iconMap[mimeGroup] || '📄';
  }

  /**
   * Check if file is too large for preview
   */
  static isTooLarge(size: number, maxSize: number = 10 * 1024 * 1024): boolean {
    return size > maxSize;
  }
}

/**
 * Chunked file reader for large files
 */
export class ChunkedFileReader {
  private file: File;
  private chunkSize: number;
  private position = 0;

  constructor(file: File, chunkSize: number = 64 * 1024) {
    this.file = file;
    this.chunkSize = chunkSize;
  }

  /**
   * Read next chunk
   */
  async readNext(): Promise<{ data: Uint8Array; done: boolean }> {
    if (this.position >= this.file.size) {
      return { data: new Uint8Array(0), done: true };
    }

    const chunk = this.file.slice(this.position, this.position + this.chunkSize);
    const arrayBuffer = await chunk.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);
    
    this.position += data.length;
    
    return {
      data,
      done: this.position >= this.file.size,
    };
  }

  /**
   * Read specific range
   */
  async readRange(start: number, length: number): Promise<Uint8Array> {
    const chunk = this.file.slice(start, Math.min(start + length, this.file.size));
    const arrayBuffer = await chunk.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  }

  /**
   * Read first N bytes
   */
  async readHead(bytes: number): Promise<Uint8Array> {
    return this.readRange(0, bytes);
  }

  /**
   * Read last N bytes
   */
  async readTail(bytes: number): Promise<Uint8Array> {
    const start = Math.max(0, this.file.size - bytes);
    return this.readRange(start, bytes);
  }

  /**
   * Reset position
   */
  reset(): void {
    this.position = 0;
  }

  /**
   * Get progress percentage
   */
  getProgress(): number {
    return (this.position / this.file.size) * 100;
  }
}
