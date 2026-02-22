'use client';

import { useMemo, useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';

interface CodePreviewProps {
  content: string;
  language?: string;
  fileName?: string;
  maxLines?: number;
  className?: string;
}

export function CodePreview({ 
  content, 
  language = 'text', 
  fileName,
  maxLines = 500,
  className 
}: CodePreviewProps) {
  const [copied, setCopied] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const { displayContent, isTruncated, totalLines } = useMemo(() => {
    const lines = content.split('\n');
    const isTruncated = lines.length > maxLines && !showAll;
    
    if (isTruncated) {
      return {
        displayContent: lines.slice(0, maxLines).join('\n'),
        isTruncated: true,
        totalLines: lines.length,
      };
    }
    
    return {
      displayContent: content,
      isTruncated: false,
      totalLines: lines.length,
    };
  }, [content, maxLines, showAll]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-800 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-mono">
            {language.toUpperCase()}
          </span>
          {fileName && (
            <span className="text-xs text-slate-500">| {fileName}</span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs"
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="w-3 h-3 mr-1" />
          ) : (
            <Copy className="w-3 h-3 mr-1" />
          )}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>

      {/* Code */}
      <div className="flex-1 overflow-auto">
        <SyntaxHighlighter
          language={language}
          style={vscDarkPlus}
          customStyle={{
            margin: 0,
            padding: '1rem',
            fontSize: '0.85rem',
            lineHeight: '1.5',
            background: 'transparent',
          }}
          showLineNumbers
          lineNumberStyle={{
            minWidth: '3em',
            paddingRight: '1em',
            color: '#475569',
          }}
        >
          {displayContent}
        </SyntaxHighlighter>
      </div>

      {/* Footer */}
      {isTruncated && (
        <div className="px-3 py-2 bg-slate-800 border-t border-slate-700">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-slate-400 hover:text-slate-200"
            onClick={() => setShowAll(true)}
          >
            Show all {totalLines} lines
          </Button>
        </div>
      )}
    </div>
  );
}
