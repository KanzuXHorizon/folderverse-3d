'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, Download, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useGraphStore } from '@/store/useGraphStore';
import { FileTypeDetector } from '@/engine/preview/detect';
import { MarkdownPreview } from '@/components/preview-renderers/markdown';
import { CodePreview } from '@/components/preview-renderers/code';
import { TextPreview } from '@/components/preview-renderers/text';
import { ImagePreview } from '@/components/preview-renderers/image';
import { BinaryPreview } from '@/components/preview-renderers/binary';
import { formatFileSize } from '@/lib/utils';
import { Resizable } from 're-resizable';

export function PreviewPanel() {
  const [width, setWidth] = useState(400);
  const [isMinimized, setIsMinimized] = useState(false);
  const [content, setContent] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const { selectedNodeId, nodes, source, selectNode } = useGraphStore();
  const node = selectedNodeId ? nodes.get(selectedNodeId) : null;
  
  useEffect(() => {
    if (!node || node.type !== 'file') {
      setContent(null);
      return;
    }
    
    setIsLoading(true);
    // Simulate loading - in real app would fetch file content
    setTimeout(() => {
      setContent('// File preview content would load here\n// In a real implementation, this would read from the file system');
      setIsLoading(false);
    }, 300);
  }, [node, source]);

  if (!node) return null;
  if (node.type !== 'file') return null;

  const fileType = FileTypeDetector.detect(node.name);

  return (
    <Resizable
      size={{ width: isMinimized ? 60 : width, height: '100%' }}
      onResizeStop={(e, direction, ref, d) => {
        if (!isMinimized) setWidth(width + d.width);
      }}
      minWidth={60}
      maxWidth={600}
      enable={{ left: true }}
      className="fixed right-0 top-16 bottom-0 bg-slate-900/95 backdrop-blur border-l border-slate-800 z-30 flex flex-col"
    >
      <AnimatePresence mode="wait">
        {!isMinimized ? (
          <motion.div
            key="full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col h-full"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center text-xl">
                  {getFileIcon(fileType.mimeGroup)}
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-100 truncate max-w-[180px]">{node.name}</h3>
                  <p className="text-xs text-slate-500">{formatFileSize(node.size_bytes || 0)} • {fileType.mimeType}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setIsMinimized(true)}
                >
                  <EyeOff className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => selectNode(null)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Preview Content */}
            <div className="flex-1 overflow-hidden bg-slate-950/30">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                </div>
              ) : (
                <div className="h-full overflow-auto p-4">
                  {fileType.mimeGroup === 'markdown' && content && (
                    <MarkdownPreview content={content} />
                  )}
                  
                  {(fileType.mimeGroup === 'code' || fileType.language) && content && (
                    <CodePreview 
                      content={content} 
                      language={fileType.language}
                      fileName={node.name}
                    />
                  )}
                  
                  {fileType.mimeGroup === 'text' && content && (
                    <TextPreview content={content} fileName={node.name} />
                  )}
                  
                  {fileType.mimeGroup === 'image' && (
                    <ImagePreview src="" fileName={node.name} />
                  )}
                  
                  {(fileType.mimeGroup === 'binary' || !fileType.isPreviewable) && (
                    <BinaryPreview 
                      fileName={node.name}
                      fileSize={node.size_bytes}
                      mimeType={fileType.mimeType}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-800">
              <Button variant="outline" className="w-full gap-2 rounded-xl">
                <Download className="w-4 h-4" />
                Download File
              </Button>
            </div>

            {/* Resize handle */}
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-20 bg-slate-700/50 rounded-full cursor-ew-resize hover:bg-indigo-500/50 transition-colors" />
          </motion.div>
        ) : (
          <motion.div
            key="minimized"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center py-4"
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMinimized(false)}
              className="mb-4"
            >
              <Eye className="w-5 h-5" />
            </Button>
            <span className="text-xl">{getFileIcon(fileType.mimeGroup)}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </Resizable>
  );
}

function getFileIcon(mimeGroup?: string): string {
  const icons: Record<string, string> = {
    code: '💻',
    markdown: '📝',
    image: '🖼️',
    pdf: '📄',
    text: '📃',
    json: '📋',
    yaml: '⚙️',
    binary: '🔧',
  };
  return icons[mimeGroup || 'binary'] || '📄';
}
