'use client';

import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { cn } from '@/lib/utils';

interface MarkdownPreviewProps {
  content: string;
  className?: string;
}

export function MarkdownPreview({ content, className }: MarkdownPreviewProps) {
  const processedContent = useMemo(() => {
    // Truncate if too long (MarkdownRenderer handles large files)
    if (content.length > 100000) {
      return content.slice(0, 100000) + '\n\n*... (content truncated, file too large) ...*';
    }
    return content;
  }, [content]);

  return (
    <div className={cn("prose prose-invert prose-sm max-w-none text-left", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '');
            return !inline && match ? (
              <pre className="bg-slate-800 rounded p-2 overflow-x-auto">
                <code className={className} {...props}>
                  {children}
                </code>
              </pre>
            ) : (
              <code className="bg-slate-800 px-1 py-0.5 rounded text-sm" {...props}>
                {children}
              </code>
            );
          },
          p({ children, ...props }: any) {
            return <p className="text-left" {...props}>{children}</p>;
          },
          li({ children, ...props }: any) {
            return <li className="text-left" {...props}>{children}</li>;
          },
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}
