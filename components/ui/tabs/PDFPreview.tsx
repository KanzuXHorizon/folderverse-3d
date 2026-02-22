'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  ZoomIn, 
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

interface PDFPreviewProps {
  url: string;
  onError?: (error: Error) => void;
}

interface PDFDocument {
  pdf: pdfjsLib.PDFDocumentProxy;
  numPages: number;
}

interface PageViewport {
  width: number;
  height: number;
}

export default function PDFPreview({ url, onError }: PDFPreviewProps) {
  const [pdf, setPdf] = useState<PDFDocument | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [renderedPages, setRenderedPages] = useState<Set<number>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadPDF = async () => {
      try {
        setLoading(true);
        const loadingTask = pdfjsLib.getDocument(url);
        const pdfDoc = await loadingTask.promise;
        setPdf({ pdf: pdfDoc, numPages: pdfDoc.numPages });
        setLoading(false);
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to load PDF');
        setError(error);
        onError?.(error);
        setLoading(false);
      }
    };

    loadPDF();
  }, [url, onError]);

  const zoomIn = () => setScale(s => Math.min(s * 1.2, 3.0));
  const zoomOut = () => setScale(s => Math.max(s / 1.2, 0.5));
  const resetZoom = () => setScale(1.0);

  const goToPage = (page: number) => {
    if (page >= 1 && page <= (pdf?.numPages || 1)) {
      setCurrentPage(page);
      const pageElement = document.getElementById(`pdf-page-${page}`);
      pageElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-3" />
        <p className="text-sm text-slate-400">Loading PDF...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-500">
        <AlertCircle className="w-10 h-10 mb-2 text-red-400" />
        <p className="text-sm">Failed to load PDF</p>
        <p className="text-xs text-slate-600 mt-1">{error.message}</p>
      </div>
    );
  }

  if (!pdf) return null;

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-2 bg-slate-800/50 rounded-lg mb-3">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-slate-300 min-w-[60px] text-center">
            {currentPage} / {pdf.numPages}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= pdf.numPages}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomOut}>
            <span className="text-xs">-</span>
          </Button>
          <span className="text-xs text-slate-400 min-w-[50px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomIn}>
            <span className="text-xs">+</span>
          </Button>
        </div>

        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => window.open(url, '_blank')}>
          <ExternalLink className="w-4 h-4" />
        </Button>
      </div>

      {/* Pages Container */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-auto bg-slate-900/50 rounded-lg"
      >
        <div className="p-4 space-y-4">
          {Array.from({ length: pdf.numPages }, (_, i) => i + 1).map((pageNum) => (
            <PDFPage
              key={pageNum}
              pdf={pdf.pdf}
              pageNum={pageNum}
              scale={scale}
              isVisible={Math.abs(pageNum - currentPage) < 3}
              onRender={() => setRenderedPages(prev => new Set(prev).add(pageNum))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface PDFPageProps {
  pdf: pdfjsLib.PDFDocumentProxy;
  pageNum: number;
  scale: number;
  isVisible: boolean;
  onRender: () => void;
}

function PDFPage({ pdf, pageNum, scale, isVisible, onRender }: PDFPageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!isVisible || !canvasRef.current || rendering) return;

    const renderPage = async () => {
      try {
        setRendering(true);
        const page = await pdf.getPage(pageNum);
        const canvas = canvasRef.current!;
        const context = canvas.getContext('2d');
        
        if (!context) return;

        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
          canvasContext: context,
          viewport,
        } as any).promise;

        onRender();
        setRendering(false);
      } catch (err) {
        console.error(`Failed to render page ${pageNum}:`, err);
        setRendering(false);
      }
    };

    renderPage();
  }, [pdf, pageNum, scale, isVisible, onRender, rendering]);

  if (!isVisible) {
    return (
      <div 
        id={`pdf-page-${pageNum}`}
        className="h-32 bg-slate-800/30 rounded flex items-center justify-center"
      >
        <span className="text-xs text-slate-500">Page {pageNum}</span>
      </div>
    );
  }

  return (
    <div 
      id={`pdf-page-${pageNum}`}
      className="bg-white rounded shadow-lg mx-auto"
      style={{ width: 'fit-content' }}
    >
      <canvas 
        ref={canvasRef}
        className="rounded"
      />
    </div>
  );
}
