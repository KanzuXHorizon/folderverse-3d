'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const shortcuts = [
  { key: '⌘/Ctrl + K', description: 'Open search' },
  { key: 'Esc', description: 'Close panels / Cancel' },
  { key: '↑ / ↓', description: 'Navigate up/down in tree' },
  { key: '← / →', description: 'Collapse/expand folder' },
  { key: 'Enter', description: 'Select / Toggle expand' },
  { key: 'Space', description: 'Toggle folder expansion' },
  { key: 'F', description: 'Fit view to all nodes' },
  { key: 'H', description: 'Toggle this help' },
  { key: 'T', description: 'Toggle Tree View' },
  { key: 'S', description: 'Toggle Settings' },
  { key: 'I', description: 'Toggle Inspector' },
  { key: '1-9', description: 'Expand to depth level' },
];

export function ShortcutsHelp() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        if (!e.metaKey && !e.ctrlKey && !e.altKey) {
          e.preventDefault();
          setIsOpen(prev => !prev);
        }
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      {/* Toggle Button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 left-4 z-50 bg-slate-900/80 backdrop-blur border border-slate-700 hover:bg-slate-800"
      >
        <Keyboard className="w-5 h-5" />
      </Button>

      {/* Help Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4"
            onClick={() => setIsOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                  <Keyboard className="w-5 h-5 text-indigo-400" />
                  Keyboard Shortcuts
                </h2>
                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {shortcuts.map(({ key, description }) => (
                  <div
                    key={key}
                    className="flex items-center justify-between py-2 border-b border-slate-800/50 last:border-0"
                  >
                    <span className="text-slate-400 text-sm">{description}</span>
                    <kbd className="px-2 py-1 bg-slate-800 rounded-lg text-xs font-mono text-slate-300 border border-slate-700">
                      {key}
                    </kbd>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs text-slate-500 text-center">
                Press <kbd className="px-1 bg-slate-800 rounded">H</kbd> to toggle this help
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
