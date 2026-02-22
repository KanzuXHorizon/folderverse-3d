'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { ImageIcon, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ImagePreviewProps {
  src: string;
  alt?: string;
  fileName?: string;
  className?: string;
}

export function ImagePreview({ src, alt, fileName, className }: ImagePreviewProps) {
  const [zoom, setZoom] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleZoomIn = () => setZoom(z => Math.min(z * 1.2, 5));
  const handleZoomOut = () => setZoom(z => Math.max(z / 1.2, 0.2));
  const handleReset = () => setZoom(1);

  return (
    <div className={cn("flex flex-col h-full bg-slate-900", className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-800 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-slate-400" />
          <span className="text-xs text-slate-400">Image</span>
          {fileName && (
            <span className="text-xs text-slate-500">| {fileName}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleZoomOut}
            disabled={zoom <= 0.2}
          >
            <ZoomOut className="w-3 h-3" />
          </Button>
          <span className="text-xs text-slate-400 w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={handleZoomIn}
            disabled={zoom >= 5}
          >
            <ZoomIn className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 ml-2"
            onClick={handleReset}
          >
            <RotateCcw className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Image */}
      <div className="flex-1 overflow-auto flex items-center justify-center bg-slate-950">
        {isLoading && (
          <div className="flex items-center gap-2 text-slate-500">
            <div className="w-4 h-4 border-2 border-slate-600 border-t-slate-400 rounded-full animate-spin" />
            Loading...
          </div>
        )}
        
        {error && (
          <div className="text-red-400 text-sm">
            Failed to load image: {error}
          </div>
        )}
        
        <img
          src={src}
          alt={alt || fileName || 'Preview'}
          className={cn(
            "max-w-none transition-transform duration-200",
            isLoading && "hidden"
          )}
          style={{ 
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
          }}
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setError('Could not load image');
          }}
        />
      </div>
    </div>
  );
}
