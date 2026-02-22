'use client';

import { cn } from '@/lib/utils';
import { FileWarning, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatFileSize } from '@/lib/utils';

interface BinaryPreviewProps {
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  className?: string;
}

export function BinaryPreview({ 
  fileName, 
  fileSize, 
  mimeType,
  className 
}: BinaryPreviewProps) {
  return (
    <div className={cn("flex flex-col h-full bg-slate-900", className)}>
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-800 border-b border-slate-700">
        <FileWarning className="w-4 h-4 text-amber-400" />
        <span className="text-xs text-amber-400">Binary File</span>
        {fileName && (
          <span className="text-xs text-slate-500">| {fileName}</span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
          <FileWarning className="w-8 h-8 text-slate-500" />
        </div>
        
        <h3 className="text-lg font-medium text-slate-300 mb-2">
          No Preview Available
        </h3>
        
        <p className="text-sm text-slate-500 mb-6 max-w-xs">
          This file type cannot be previewed. You can download it to view locally.
        </p>

        {/* Metadata */}
        <div className="bg-slate-800 rounded-lg p-4 mb-6 w-full max-w-xs">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <span className="text-slate-500">Type:</span>
            <span className="text-slate-300 text-right">{mimeType || 'Unknown'}</span>
            
            {fileSize !== undefined && (
              <>
                <span className="text-slate-500">Size:</span>
                <span className="text-slate-300 text-right">{formatFileSize(fileSize)}</span>
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <Button variant="outline" className="gap-2">
          <Download className="w-4 h-4" />
          Download File
        </Button>
      </div>
    </div>
  );
}
