'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Layers, ChevronUp, ChevronDown } from 'lucide-react';
import { useGraphStore } from '@/store/useGraphStore';
import { getLayerColor } from '@/engine/layout/layeredLayout';

export function LayerIndicator() {
  const { settings, updateSettings, nodes } = useGraphStore();
  
  // Only show for layered layout
  if (settings.layoutAlgorithm !== 'layered') {
    return null;
  }
  
  // Get all unique depths
  const depths = Array.from(new Set(Array.from(nodes.values()).map(n => n.depth))).sort((a, b) => a - b);
  const maxDepth = Math.max(...depths, 0);
  
  const visibleRange = settings.visibleDepthRange || { min: 0, max: maxDepth };
  
  const handlePrevLayer = () => {
    if (!settings.visibleDepthRange) {
      // If showing all, start filtering from current view
      updateSettings({
        visibleDepthRange: {
          min: Math.max(0, maxDepth - 3),
          max: maxDepth,
        }
      });
    } else if (visibleRange.min > 0) {
      updateSettings({
        visibleDepthRange: {
          min: visibleRange.min - 1,
          max: visibleRange.max - 1,
        }
      });
    }
  };
  
  const handleNextLayer = () => {
    if (!settings.visibleDepthRange) {
      // If showing all, start filtering from beginning
      updateSettings({
        visibleDepthRange: {
          min: 0,
          max: Math.min(3, maxDepth),
        }
      });
    } else if (visibleRange.max < maxDepth) {
      updateSettings({
        visibleDepthRange: {
          min: visibleRange.min + 1,
          max: visibleRange.max + 1,
        }
      });
    }
  };
  
  const handleShowAll = () => {
    updateSettings({ visibleDepthRange: null });
  };
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20"
      >
        <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl px-4 py-3">
          <div className="flex items-center gap-4">
            {/* Icon */}
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
              <Layers className="w-4 h-4 text-indigo-400" />
            </div>
            
            {/* Layer Info */}
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider">Layers</span>
              <div className="flex items-center gap-2">
                {settings.visibleDepthRange ? (
                  <>
                    <span className="text-sm font-mono text-white">
                      {visibleRange.min} - {visibleRange.max}
                    </span>
                    <span className="text-xs text-slate-500">of {maxDepth}</span>
                  </>
                ) : (
                  <span className="text-sm text-white">All Layers</span>
                )}
              </div>
            </div>
            
            {/* Controls */}
            <div className="flex items-center gap-1 pl-2 border-l border-slate-700">
              <button
                onClick={handlePrevLayer}
                disabled={visibleRange.min === 0}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                title="Previous Layer"
              >
                <ChevronUp className="w-4 h-4 text-slate-300" />
              </button>
              
              <button
                onClick={handleNextLayer}
                disabled={visibleRange.max >= maxDepth}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                title="Next Layer"
              >
                <ChevronDown className="w-4 h-4 text-slate-300" />
              </button>
              
              {settings.visibleDepthRange && (
                <button
                  onClick={handleShowAll}
                  className="ml-1 px-3 h-8 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 text-xs font-medium transition-colors"
                >
                  Show All
                </button>
              )}
            </div>
            
            {/* Layer Color Preview */}
            {settings.visibleDepthRange && (
              <div className="flex gap-1 pl-2 border-l border-slate-700">
                {Array.from({ length: visibleRange.max - visibleRange.min + 1 }, (_, i) => {
                  const depth = visibleRange.min + i;
                  const color = getLayerColor(depth);
                  return (
                    <div
                      key={depth}
                      className="w-6 h-6 rounded-md border border-slate-700"
                      style={{ backgroundColor: color.css }}
                      title={`Layer ${depth}: ${color.name}`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
