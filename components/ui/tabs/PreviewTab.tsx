'use client';

import { useState, useEffect, useCallback, useRef, Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { 
  FileText, 
  Download, 
  WrapText, 
  Eye, 
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useGraphStore } from '@/store/useGraphStore';
import { FileTypeDetector } from '@/engine/preview/detect';
import type { FilePreview, MimeGroup } from '@/types';
import { INDEXER_CONFIG } from '@/constants';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

// Lazy load PDF preview to avoid SSR issues
const PDFPreview = lazy(() => import('./PDFPreview'));

// Simple syntax highlighting component
function CodeBlock({ content, language, showLineNumbers, wrapText }: { 
  content: string; 
  language?: string;
  showLineNumbers?: boolean;
  wrapText?: boolean;
}) {
  return (
    <div className="font-mono text-xs leading-relaxed overflow-auto h-full max-w-full">
      <SyntaxHighlighter
        language={language?.toLowerCase() || 'javascript'}
        style={atomDark}
        showLineNumbers={showLineNumbers}
        wrapLines={wrapText}
        wrapLongLines={wrapText}
        customStyle={{
          margin: 0,
          padding: '1rem',
          background: 'transparent',
          fontSize: '0.75rem',
          lineHeight: '1.5',
          maxWidth: '100%',
          overflowX: wrapText ? 'hidden' : 'auto',
        }}
        lineNumberStyle={{
          minWidth: '2.5em',
          paddingRight: '1em',
          color: '#4b5563',
          textAlign: 'right',
          userSelect: 'none',
        }}
        codeTagProps={{
          style: {
            whiteSpace: wrapText ? 'pre-wrap' : 'pre',
            wordBreak: wrapText ? 'break-word' : 'normal',
          }
        }}
      >
        {content}
      </SyntaxHighlighter>
    </div>
  );
}

function MarkdownPreview({ content }: { content: string }) {
  const renderMarkdown = (text: string) => {
    return text
      .replace(/^### (.*$)/gim, '<h3 class="text-lg font-semibold text-slate-200 mt-4 mb-2">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-xl font-semibold text-slate-200 mt-5 mb-3">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold text-slate-100 mt-6 mb-4">$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-slate-200">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="text-slate-300">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="bg-slate-800 px-1.5 py-0.5 rounded text-xs text-indigo-300">$1</code>')
      .replace(/```([\s\S]*?)```/g, '<pre class="bg-slate-800 p-3 rounded-lg overflow-x-auto my-3"><code>$1</code></pre>')
      .replace(/- (.*$)/gim, '<li class="ml-4 text-slate-300">$1</li>')
      .replace(/\n/g, '<br />');
  };

  return (
    <div 
      className="prose prose-invert prose-sm max-w-none"
      dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
    />
  );
}

function ImagePreview({ nodeId, extension }: { nodeId: string; extension?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setUrl(null);
  }, [nodeId]);

  if (error || !url) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-slate-800/50 rounded-lg">
        <span className="text-4xl mb-2">🖼️</span>
        <p className="text-slate-400 text-sm">Image preview</p>
        <p className="text-slate-500 text-xs">.{extension}</p>
      </div>
    );
  }

  return (
    <img 
      src={url} 
      alt="Preview" 
      className="max-w-full h-auto rounded-lg"
      onError={() => setError(true)}
    />
  );
}

function BinaryPreview({ size }: { size?: number }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 bg-slate-800/50 rounded-lg">
      <span className="text-4xl mb-2">📦</span>
      <p className="text-slate-400 text-sm">Binary file</p>
      {size && (
        <p className="text-slate-500 text-xs mt-1">
          {(size / 1024).toFixed(1)} KB
        </p>
      )}
      <Button variant="outline" size="sm" className="mt-4">
        <Download className="w-4 h-4 mr-2" />
        Download
      </Button>
    </div>
  );
}

export function PreviewTab() {
  const { selectedNodeId, nodes, source, readFileText, fileAdapter } = useGraphStore();
  const [preview, setPreview] = useState<FilePreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wrapText, setWrapText] = useState(true);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [expanded, setExpanded] = useState(true);
  const [loadedChunks, setLoadedChunks] = useState(1); // Track loaded chunks
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const node = selectedNodeId ? nodes.get(selectedNodeId) : null;
  
  // Constants for chunking
  const CHUNK_SIZE = 50000; // 50KB per chunk
  const MAX_INITIAL_SIZE = 100000; // 100KB initial load

  useEffect(() => {
    if (!node || node.type !== 'file') {
      setPreview(null);
      setLoadedChunks(1);
      return;
    }

    const loadPreview = async () => {
      setLoading(true);
      setError(null);
      setLoadedChunks(1);

      try {
        const detection = FileTypeDetector.detect(node.name, node.extension);
        
        if (detection.mimeGroup !== 'binary' && detection.mimeGroup !== 'image' && detection.extension !== 'pdf') {
          try {
            if (!fileAdapter) {
              throw new Error('FileSystem connection lost. Please re-open your folder.');
            }
            
            // Load only first chunk for large files
            const fileSize = node.size_bytes || 0;
            const shouldChunk = fileSize > MAX_INITIAL_SIZE;
            const bytesToLoad = shouldChunk ? MAX_INITIAL_SIZE : undefined;
            
            const content = await readFileText(node.path, 0, bytesToLoad);
            
            setPreview({
              nodeId: node.id,
              content: content,
              mimeGroup: detection.mimeGroup as MimeGroup,
              language: detection.language,
              isTruncated: shouldChunk,
              totalSize: fileSize,
              loadedBytes: content.length,
              canLoadMore: shouldChunk && content.length < fileSize,
            });
          } catch (fileErr) {
            console.error('Failed to read file for preview:', fileErr);
            setError('Could not read file content. It might be too large or inaccessible.');
          }
        } else {
          setPreview({
            nodeId: node.id,
            content: '',
            mimeGroup: detection.mimeGroup as MimeGroup,
            isTruncated: false,
            totalSize: node.size_bytes || 0,
            loadedBytes: 0,
            canLoadMore: false,
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load preview');
      } finally {
        setLoading(false);
      }
    };

    loadPreview();
  }, [node]);
  
  // Load more content
  const handleLoadMore = useCallback(async () => {
    if (!preview || !preview.canLoadMore || !node || isLoadingMore) return;
    
    setIsLoadingMore(true);
    try {
      const nextChunk = await readFileText(
        node.path,
        preview.loadedBytes,
        CHUNK_SIZE
      );
      
      setPreview(prev => {
        if (!prev) return null;
        const newContent = prev.content + nextChunk;
        const newLoadedBytes = newContent.length;
        const canLoadMore = newLoadedBytes < prev.totalSize;
        
        return {
          ...prev,
          content: newContent,
          loadedBytes: newLoadedBytes,
          canLoadMore,
          isTruncated: canLoadMore,
        };
      });
      
      setLoadedChunks(c => c + 1);
    } catch (err) {
      setError('Failed to load more content');
    } finally {
      setIsLoadingMore(false);
    }
  }, [preview, node, readFileText, isLoadingMore]);

  if (!node) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4 text-center">
        <FileText className="w-12 h-12 mb-3 opacity-30" />
        <p className="text-sm">Select a file to preview</p>
      </div>
    );
  }

  if (node.type !== 'file') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4 text-center">
        <FileText className="w-12 h-12 mb-3 opacity-30" />
        <p className="text-sm">Folders cannot be previewed</p>
        <p className="text-xs text-slate-600 mt-1">{node.name} is a folder</p>
      </div>
    );
  }

  const isPDF = node.extension?.toLowerCase() === 'pdf' || preview?.mimeGroup === 'pdf';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-slate-800 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl">
            {preview?.mimeGroup === 'image' ? '🖼️' :
             preview?.mimeGroup === 'markdown' ? '📝' :
             preview?.mimeGroup === 'code' ? '💻' :
             preview?.mimeGroup === 'pdf' ? '📄' :
             preview?.mimeGroup === 'json' ? '📋' :
             preview?.mimeGroup === 'yaml' ? '⚙️' :
             preview?.mimeGroup === 'binary' ? '📦' : '📄'}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-slate-200 truncate" title={node.name}>
              {node.name}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {node.extension && <span>.{node.extension}</span>}
              {node.size_bytes && (
                <span>{(node.size_bytes / 1024).toFixed(1)} KB</span>
              )}
              {preview?.language && (
                <span className="text-indigo-400">{preview.language}</span>
              )}
            </div>
          </div>
        </div>

        {preview?.mimeGroup !== 'binary' && preview?.mimeGroup !== 'image' && !isPDF && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <Switch
                  checked={wrapText}
                  onCheckedChange={setWrapText}
                  className="scale-75"
                />
                <span className="text-xs text-slate-400">Wrap</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Switch
                  checked={showLineNumbers}
                  onCheckedChange={setShowLineNumbers}
                  className="scale-75"
                />
                <span className="text-xs text-slate-400">Lines</span>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <Download className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-3">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <AlertCircle className="w-10 h-10 mb-2 text-red-400" />
            <p className="text-sm">{error}</p>
          </div>
        ) : preview ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            {isPDF ? (
              <Suspense fallback={
                <div className="flex items-center justify-center h-64">
                  <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                </div>
              }>
                <PDFPreview 
                  url={`https://example.com/placeholder.pdf`}
                  onError={(err) => setError(err.message)}
                />
              </Suspense>
            ) : preview.mimeGroup === 'image' ? (
              <ImagePreview nodeId={node.id} extension={node.extension} />
            ) : preview.mimeGroup === 'binary' ? (
              <BinaryPreview size={node.size_bytes} />
            ) : preview.mimeGroup === 'markdown' ? (
              <div className="prose prose-invert prose-sm max-w-none">
                <MarkdownPreview content={preview.content} />
              </div>
            ) : (
              <div className={cn(
                "bg-slate-900 rounded-lg border border-slate-800 overflow-auto",
                "max-w-full" // Ensure it respects panel width
              )}>
                <CodeBlock 
                  content={preview.content} 
                  language={preview.language} 
                  showLineNumbers={showLineNumbers}
                  wrapText={wrapText}
                />
              </div>
            )}

            {preview.isTruncated && (
              <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-yellow-400 font-medium">
                      Large file - Showing {(preview.loadedBytes / 1024).toFixed(1)} KB of {(preview.totalSize / 1024).toFixed(1)} KB
                    </p>
                    <p className="text-xs text-yellow-300/70 mt-1">
                      {Math.round((preview.loadedBytes / preview.totalSize) * 100)}% loaded • {loadedChunks} chunk(s)
                    </p>
                  </div>
                  {preview.canLoadMore && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 text-xs"
                      onClick={handleLoadMore}
                      disabled={isLoadingMore}
                    >
                      {isLoadingMore ? (
                        <>
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          Loading...
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3 h-3 mr-1" />
                          Load More
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        ) : null}
      </div>
    </div>
  );
}
