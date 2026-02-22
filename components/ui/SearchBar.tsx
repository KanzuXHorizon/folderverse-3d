'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ChevronUp, ChevronDown, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useGraphStore } from '@/store/useGraphStore';
import { debounce } from '@/lib/utils';

export function SearchBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const { 
    searchQuery, 
    searchResults, 
    setSearchQuery, 
    selectNode, 
    nodes,
  } = useGraphStore();

  const debouncedSearch = useCallback(
    debounce((value: string) => {
      setSearchQuery(value);
      setCurrentIndex(0);
    }, 150),
    [setSearchQuery]
  );

  useEffect(() => {
    debouncedSearch(query);
  }, [query, debouncedSearch]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNext = () => {
    if (searchResults.length === 0) return;
    const nextIndex = (currentIndex + 1) % searchResults.length;
    setCurrentIndex(nextIndex);
    selectNode(searchResults[nextIndex]);
  };

  const handlePrev = () => {
    if (searchResults.length === 0) return;
    const prevIndex = (currentIndex - 1 + searchResults.length) % searchResults.length;
    setCurrentIndex(prevIndex);
    selectNode(searchResults[prevIndex]);
  };

  if (!isOpen) {
    return (
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed top-4 right-6 z-[35]"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(true)}
          className="bg-slate-900/80 backdrop-blur border border-slate-700 hover:bg-slate-800 hover:border-indigo-500/50 transition-all shadow-lg rounded-xl px-4"
        >
          <Search className="w-4 h-4 mr-2 text-slate-400" />
          <span className="text-slate-300">Search</span>
          <kbd className="ml-3 px-2 py-0.5 text-[10px] bg-slate-800 rounded-md text-slate-500 border border-slate-700">
            ⌘K
          </kbd>
        </Button>
      </motion.div>
    );
  }

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -10 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
      >
        <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
          <div className="flex items-center px-4 py-3">
            <Search className="w-5 h-5 text-indigo-400 mr-3" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search files and folders..."
              className="flex-1 border-0 bg-transparent focus-visible:ring-0 text-slate-100 placeholder:text-slate-500 text-base"
              autoFocus
            />
            
            {searchResults.length > 0 && (
              <div className="flex items-center gap-2 mr-3 text-sm text-slate-400">
                <span className="font-mono text-indigo-400">{currentIndex + 1}</span>
                <span className="text-slate-600">/</span>
                <span>{searchResults.length}</span>
                <div className="flex gap-1 ml-2">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handlePrev}>
                    <ChevronUp className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={handleNext}>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
            
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="h-8 w-8">
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Results */}
          <AnimatePresence>
            {query && (
              <motion.div 
                initial={{ height: 0 }}
                animate={{ height: 'auto' }}
                exit={{ height: 0 }}
                className="max-h-72 overflow-y-auto border-t border-slate-800"
              >
                {searchResults.length > 0 ? (
                  searchResults.slice(0, 8).map((nodeId, index) => {
                    const node = nodes.get(nodeId);
                    if (!node) return null;
                    
                    return (
                      <motion.button
                        key={nodeId}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ delay: index * 0.03 }}
                        onClick={() => {
                          selectNode(nodeId);
                          setCurrentIndex(index);
                        }}
                        className={cn(
                          "w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-slate-800/50 transition-colors border-b border-slate-800/50 last:border-0",
                          index === currentIndex && "bg-indigo-500/10 border-l-2 border-l-indigo-500"
                        )}
                      >
                        <span className="text-xl">{node.type === 'directory' ? '📁' : '📄'}</span>
                        <div className="flex-1 min-w-0">
                          <span className="text-sm text-slate-200 block truncate">{node.name}</span>
                          <span className="text-xs text-slate-500 block truncate">{node.path}</span>
                        </div>
                        {index === currentIndex && (
                          <Sparkles className="w-4 h-4 text-indigo-400" />
                        )}
                      </motion.button>
                    );
                  })
                ) : (
                  <div className="px-4 py-8 text-center text-slate-500">
                    <p>No results found for &quot;{query}&quot;</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
