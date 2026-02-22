'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GraphScene } from '@/components/3d/GraphScene';
import { SourcePanel } from '@/components/ui/SourcePanel';
import { UnifiedPanel } from '@/components/ui/UnifiedPanel';
import { SearchBar } from '@/components/ui/SearchBar';
import { Breadcrumb } from '@/components/ui/Breadcrumb';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import { ShortcutsHelp } from '@/components/ui/ShortcutsHelp';
import { Onboarding } from '@/components/ui/Onboarding';
import { PerformanceStats } from '@/components/ui/PerformanceStats';
import { NodeHUD } from '@/components/ui/NodeHUD';
import { LayerIndicator } from '@/components/ui/LayerIndicator';
import { useGraphStore } from '@/store/useGraphStore';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useCameraControls } from '@/hooks/useCameraControls';
import { useToast } from '@/components/providers/ToastProvider';

export default function AppContent() {
  const { rootId, error, setError } = useGraphStore();
  const { showToast } = useToast();
  
  // Initialize keyboard shortcuts
  useKeyboard();
  useCameraControls(); // WASD camera controls
  
  // Show error toast
  useEffect(() => {
    if (error) {
      showToast(error, 'error');
      setError(null);
    }
  }, [error, showToast, setError]);

  return (
    <main className="relative w-screen h-screen bg-slate-950 overflow-hidden">
      {/* 3D Canvas - Always render but offset left by panel */}
      <div
        className="absolute inset-0"
        style={{ left: 'var(--panel-offset, 360px)' }}
      >
        <GraphScene />
      </div>

      {/* Loading Overlay */}
      <LoadingOverlay />

      {/* Source Panel Overlay (shown when no data) */}
      <AnimatePresence>
        {!rootId && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-slate-950/95 backdrop-blur-2xl z-50"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 30, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full max-w-lg mx-4"
            >
              {/* Logo */}
              <div className="text-center mb-10">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.1, type: 'spring', damping: 20 }}
                  className="w-28 h-28 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-indigo-500/30"
                >
                  <motion.span 
                    animate={{ 
                      scale: [1, 1.2, 1],
                      rotate: [0, 10, -10, 0]
                    }}
                    transition={{ 
                      duration: 4,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                    className="text-6xl"
                  >
                    🌌
                  </motion.span>
                </motion.div>
                <motion.h1 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mb-3"
                >
                  Folderverse
                </motion.h1>
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="text-slate-400 text-lg"
                >
                  Interactive 3D file system visualization
                </motion.p>
              </div>
              
              <SourcePanel />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main UI - Only show when has data */}
      <AnimatePresence>
        {rootId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Unified Panel - Left side */}
            <UnifiedPanel />
            
            {/* Search */}
            <SearchBar />

            {/* Breadcrumb */}
            <Breadcrumb />
            
            {/* Shortcuts Help */}
            <ShortcutsHelp />
            
            {/* Camera Controls Helper */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1 }}
              className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-slate-900/90 backdrop-blur-xl border border-slate-700 rounded-2xl px-6 py-3 shadow-2xl"
            >
              <div className="flex items-center gap-6 text-sm text-slate-300">
                <div className="flex items-center gap-2">
                  <kbd className="px-2 py-1 bg-slate-800 rounded-lg border border-slate-600 text-xs font-mono">W A S D</kbd>
                  <span>Move</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-2 py-1 bg-slate-800 rounded-lg border border-slate-600 text-xs font-mono">Space</kbd>
                  <span>Up</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-2 py-1 bg-slate-800 rounded-lg border border-slate-600 text-xs font-mono">Shift</kbd>
                  <span>Down</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-2 py-1 bg-slate-800 rounded-lg border border-slate-600 text-xs font-mono">Right Click</kbd>
                  <span>Pan</span>
                </div>
              </div>
            </motion.div>
            
            {/* Onboarding */}
            <Onboarding />
            
            {/* Performance Stats */}
            <PerformanceStats />
            
            {/* Node HUD Tooltip */}
            <NodeHUD />
            
            {/* Layer Indicator (for layered layout) */}
            <LayerIndicator />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
