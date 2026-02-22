'use client';

import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { FileText, ChevronDown, ChevronUp } from 'lucide-react';

interface TextPreviewProps {
  content: string;
  fileName?: string;
  maxLines?: number;
  className?: string;
}

export function TextPreview({ 
  content, 
  fileName,
  maxLines = 200,
  className 
}: TextPreviewProps) {
  const [showAll, setShowAll] = useState(false);
  const [wordWrap, setWordWrap] = useState(true);

  const { displayContent, isTruncated, totalLines, totalChars } = useMemo(() => {
    const lines = content.split('\n');
    const isTruncated = lines.length > maxLines && !showAll;
    
    return {
      displayContent: isTruncated ? lines.slice(0, maxLines).join('\n') : content,
      isTruncated,
      totalLines: lines.length,
      totalChars: content.length,
    };
  }, [content, maxLines, showAll]);

  return (
    <div className={cn("flex flex-col h-full bg-slate-900", className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-800 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-slate-400" />
          <span className="text-xs text-slate-400">Plain Text</span>
          {fileName && (
            <span className="text-xs text-slate-500">| {fileName}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => setWordWrap(!wordWrap)}
          >
            {wordWrap ? 'Wrap' : 'No Wrap'}
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="px-3 py-1 bg-slate-800/50 border-b border-slate-700 text-xs text-slate-500">
        {totalLines.toLocaleString()} lines | {totalChars.toLocaleString()} chars
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <pre
          className={cn(
            "p-4 text-sm font-mono text-slate-300 leading-relaxed",
            wordWrap ? "whitespace-pre-wrap break-words" : "whitespace-pre"
          )}
        >
          {displayContent}
        </pre>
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
            <ChevronDown className="w-3 h-3 mr-1" />
            Show all {totalLines.toLocaleString()} lines
          </Button>
        </div>
      )}
      
      {showAll && totalLines > maxLines && (
        <div className="px-3 py-2 bg-slate-800 border-t border-slate-700">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-slate-400 hover:text-slate-200"
            onClick={() => setShowAll(false)}
          >
            <ChevronUp className="w-3 h-3 mr-1" />
            Show less
          </Button>
        </div>
      )}
    </div>
  );
}
