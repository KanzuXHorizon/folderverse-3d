'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Folder, 
  FileText, 
  Grid3X3, 
  List, 
  ChevronRight,
  SortAsc,
  Filter
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useGraphStore } from '@/store/useGraphStore';
import { formatFileSize } from '@/lib/utils';

type ViewMode = 'grid' | 'list';
type SortBy = 'name' | 'size' | 'type' | 'date';

export function ContentsTab() {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const { selectedNodeId, nodes, edges, selectNode } = useGraphStore();
  
  const selectedNode = selectedNodeId ? nodes.get(selectedNodeId) : null;
  
  // Get children of selected node from edges
  const children = useMemo(() => {
    if (!selectedNodeId) return [];
    
    const childrenIds: string[] = [];
    const edgesArray = Array.from(edges.values());
    
    // Find all edges where selected node is the source (parent)
    for (const edge of edgesArray) {
      if (edge.sourceId === selectedNodeId && edge.type === 'parent-child') {
        childrenIds.push(edge.targetId);
      }
    }
    
    // Get the actual nodes and filter visible
    const childrenNodes = childrenIds
      .map(id => nodes.get(id))
      .filter((n): n is NonNullable<typeof n> => n !== undefined && n.isVisible);
    
    // Sort
    return childrenNodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
      
      switch (sortBy) {
        case 'size':
          return (b.size_bytes || 0) - (a.size_bytes || 0);
        case 'date':
          return new Date(b.lastModified || 0).getTime() - new Date(a.lastModified || 0).getTime();
        case 'type':
          return (a.extension || '').localeCompare(b.extension || '');
        case 'name':
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [selectedNodeId, nodes, edges, sortBy]);

  if (!selectedNode) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4 text-center">
        <Folder className="w-12 h-12 mb-3 opacity-30" />
        <p className="text-sm">Select a folder to view contents</p>
        <p className="text-xs text-slate-600 mt-1">Or use Tree tab to browse</p>
      </div>
    );
  }

  if (selectedNode.type === 'file') {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4 text-center">
        <FileText className="w-12 h-12 mb-3 opacity-30" />
        <p className="text-sm">Files have no contents</p>
        <p className="text-xs text-slate-600 mt-1">{selectedNode.name} is a file</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-slate-800 space-y-3">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <Folder className="w-3 h-3" />
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-300 truncate">{selectedNode.name}</span>
        </div>
        
        {/* Toolbar */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {children.length} items
          </span>
          
          <div className="flex items-center gap-2">
            {/* Sort dropdown */}
            <div className="relative group">
              <button className="p-1.5 rounded hover:bg-slate-800 text-slate-400">
                <SortAsc className="w-4 h-4" />
              </button>
              <div className="absolute top-full right-0 mt-1 py-1 bg-slate-800 rounded-lg shadow-xl border border-slate-700 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 min-w-[100px]">
                {(['name', 'size', 'type', 'date'] as SortBy[]).map((sort) => (
                  <button
                    key={sort}
                    onClick={() => setSortBy(sort)}
                    className={cn(
                      "w-full px-3 py-1.5 text-left text-xs capitalize hover:bg-slate-700",
                      sortBy === sort ? "text-indigo-400" : "text-slate-300"
                    )}
                  >
                    {sort}
                  </button>
                ))}
              </div>
            </div>
            
            {/* View toggle */}
            <div className="flex items-center bg-slate-800 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  "p-1 rounded transition-colors",
                  viewMode === 'grid' ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-300"
                )}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  "p-1 rounded transition-colors",
                  viewMode === 'list' ? "bg-slate-700 text-white" : "text-slate-400 hover:text-slate-300"
                )}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {children.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <Folder className="w-10 h-10 mb-2 opacity-30" />
            <p className="text-xs">Empty folder</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-3 gap-2">
                {children.map((child) => (
                  <GridItem 
                    key={child.id} 
                    node={child} 
                    onClick={() => selectNode(child.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {children.map((child) => (
                  <ListItem 
                    key={child.id} 
                    node={child} 
                    onClick={() => selectNode(child.id)}
                  />
                ))}
              </div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function GridItem({ node, onClick }: { node: any; onClick: () => void }) {
  const isFolder = node.type === 'directory' || node.type === 'cluster';
  
  return (
    <motion.button
      layout
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.8, opacity: 0 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="flex flex-col items-center p-3 rounded-xl bg-slate-800/30 hover:bg-slate-800/50 transition-colors group"
    >
      <span className="text-3xl mb-2 group-hover:scale-110 transition-transform">
        {isFolder ? (node.isExpanded ? '📂' : '📁') : getFileEmoji(node)}
      </span>
      <span className="text-xs text-slate-300 text-center truncate w-full" title={node.name}>
        {node.name}
      </span>
      <span className="text-[10px] text-slate-500 mt-0.5">
        {isFolder ? `${node.descendantCount} items` : (node.size_bytes ? formatFileSize(node.size_bytes) : '—')}
      </span>
    </motion.button>
  );
}

function ListItem({ node, onClick }: { node: any; onClick: () => void }) {
  const isFolder = node.type === 'directory' || node.type === 'cluster';
  
  return (
    <motion.button
      layout
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: -20, opacity: 0 }}
      whileHover={{ x: 4 }}
      onClick={onClick}
      className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/50 transition-colors group text-left"
    >
      <span className="text-xl group-hover:scale-110 transition-transform">
        {isFolder ? (node.isExpanded ? '📂' : '📁') : getFileEmoji(node)}
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-slate-300 truncate" title={node.name}>
          {node.name}
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500">
          {node.extension && <span>.{node.extension}</span>}
          {node.size_bytes && <span>{formatFileSize(node.size_bytes)}</span>}
        </div>
      </div>
    </motion.button>
  );
}

function getFileEmoji(node: any): string {
  if (node.mimeGroup === 'image') return '🖼️';
  if (node.mimeGroup === 'code') return '💻';
  if (node.mimeGroup === 'markdown') return '📝';
  if (node.mimeGroup === 'pdf') return '📄';
  if (node.extension === 'json' || node.extension === 'yaml') return '⚙️';
  return '📄';
}
