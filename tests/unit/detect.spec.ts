import { describe, it, expect } from 'vitest';
import { FileTypeDetector } from '@/engine/preview/detect';

describe('FileTypeDetector', () => {
  describe('detect', () => {
    it('should detect code files', () => {
      const result = FileTypeDetector.detect('app.ts');
      expect(result.mimeGroup).toBe('code');
      expect(result.language).toBe('typescript');
    });

    it('should detect markdown files', () => {
      const result = FileTypeDetector.detect('README.md');
      expect(result.mimeGroup).toBe('markdown');
    });

    it('should detect image files', () => {
      const result = FileTypeDetector.detect('photo.png');
      expect(result.mimeGroup).toBe('image');
    });

    it('should detect JSON files', () => {
      const result = FileTypeDetector.detect('package.json');
      expect(result.mimeGroup).toBe('json');
    });

    it('should detect unknown files as binary', () => {
      const result = FileTypeDetector.detect('file.unknown');
      expect(result.mimeGroup).toBe('binary');
    });

    it('should determine previewability', () => {
      expect(FileTypeDetector.detect('app.ts').isPreviewable).toBe(true);
      expect(FileTypeDetector.detect('photo.png').isPreviewable).toBe(true);
      expect(FileTypeDetector.detect('file.bin').isPreviewable).toBe(false);
    });
  });

  describe('detectFromContent', () => {
    it('should detect text content', () => {
      const bytes = new TextEncoder().encode('Hello, World!');
      const result = FileTypeDetector.detectFromContent(bytes);
      
      expect(result.isText).toBe(true);
      expect(result.mimeGroup).toBe('text');
    });

    it('should detect JSON from content', () => {
      const bytes = new TextEncoder().encode('{"key": "value"}');
      const result = FileTypeDetector.detectFromContent(bytes);
      
      expect(result.mimeGroup).toBe('json');
    });

    it('should detect binary content', () => {
      const bytes = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
      const result = FileTypeDetector.detectFromContent(bytes);
      
      expect(result.isText).toBe(false);
    });
  });

  describe('getIcon', () => {
    it('should return appropriate icons', () => {
      expect(FileTypeDetector.getIcon('code', 'ts')).toBe('⚡');
      expect(FileTypeDetector.getIcon('image', 'png')).toBe('🖼️');
      expect(FileTypeDetector.getIcon('markdown')).toBe('📝');
    });
  });

  describe('isTooLarge', () => {
    it('should detect large files', () => {
      expect(FileTypeDetector.isTooLarge(11 * 1024 * 1024, 10 * 1024 * 1024)).toBe(true);
      expect(FileTypeDetector.isTooLarge(5 * 1024 * 1024, 10 * 1024 * 1024)).toBe(false);
    });
  });
});
