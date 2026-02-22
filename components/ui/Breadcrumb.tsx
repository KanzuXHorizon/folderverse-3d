'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useGraphStore } from '@/store/useGraphStore';
import { getDepthColor } from '@/constants';

export function Breadcrumb() {
  const { nodes, selectedNodeId, focusNode, rootId } = useGraphStore();
  
  const selectedNode = selectedNodeId ? nodes.get(selectedNodeId) : null;
  
  const path = useMemo(() => {
    if (!selectedNode) return [];
    
    const result: typeof selectedNode[] = [selectedNode];
    let current = selectedNode;
    
    while (current) {
      const parentPath = current.path.split('/').slice(0, -1).join('/');
      if (!parentPath) break;
      
      const parent = Array.from(nodes.values()).find(n => n.path === parentPath);
      if (!parent) break;
      
      result.unshift(parent);
      current = parent;
    }
    
    return result;
  }, [selectedNode, nodes]);

  if (!selectedNode) {
    return null; // Don't show anything when no selection
  }

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed top-4 z-[35] max-w-2xl"
      style={{ 
        left: 'calc(var(--panel-offset, 360px) + 1rem)',
        right: '14rem', // Leave space for search button
      }}
    >
      <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-xl px-3 py-2 shadow-lg">
        <ol className="flex items-center gap-1 text-sm">
          <li>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => rootId && focusNode(rootId)}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-indigo-400 transition-colors"
            >
              <Home className="w-4 h-4" />
            </motion.button>
          </li>
          
          {path.slice(0, 4).map((node, index) => {
            const depthColor = getDepthColor(node.depth);
            const isLast = index === path.length - 1;
            
            return (
              <li key={node.id} className="flex items-center">
                <ChevronRight className="w-4 h-4 text-slate-600 mx-1" />
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => focusNode(node.id)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg hover:bg-slate-800 truncate max-w-[120px] transition-all flex items-center gap-1.5",
                    isLast 
                      ? "text-slate-100 font-medium bg-slate-800/50" 
                      : "text-slate-400 hover:text-slate-200"
                  )}
                  title={node.name}
                >
                  <span 
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: depthColor.css }}
                  />
                  <span className="truncate">{node.name}</span>
                </motion.button>
              </li>
            );
          })}
          
          {path.length > 4 && (
            <li className="flex items-center">
              <ChevronRight className="w-4 h-4 text-slate-600 mx-1" />
              <span className="px-2 text-slate-500">...</span>
            </li>
          )}
        </ol>
      </div>
    </motion.nav>
  );
}
