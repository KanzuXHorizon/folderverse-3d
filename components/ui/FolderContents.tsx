'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Folder, File, Grid3X3, List, SortAsc, SortDesc } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useGraphStore } from '@/store/useGraphStore';
import { Resizable } from 're-resizable';
import { useState } from 'react';

type ViewMode = 'grid' | 'list';
type SortBy = 'name' | 'type' | 'size';
type SortOrder = 'asc' | 'desc';

export function FolderContents() {
  const [isOpen, setIsOpen] = useState(true);
  const [width, setWidth] = useState(320);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  
  const { 
    selectedNodeId, 
    nodes, 
    edges, 
    selectNode, 
    toggleNode,
    expandedNodes,
  } = useGraphStore();
  
  const selectedNode = selectedNodeId ? nodes.get(selectedNodeId) : null;
  
  // Get children of selected folder
  const children = useMemo(() => {
    if (!selectedNode || selectedNode.type === 'file') return [];
    
    const childIds: string[] = [];
    const edgesArray = Array.from(edges.values());
    for (const edge of edgesArray) {
      if (edge.sourceId === selectedNodeId && edge.type === 'parent-child') {
        childIds.push(edge.targetId);
      }
    }
    
    return childIds
      .map(id => nodes.get(id))
      .filter((n): n is NonNullable<typeof n> => n !== undefined)
      .sort((a, b) => {
        let comparison = 0;
        
        switch (sortBy) {
          case 'name':
            comparison = a.name.localeCompare(b.name);
            break;
          case 'type':
            comparison = a.type.localeCompare(b.type);
            break;
          case 'size':
            comparison = (a.size_bytes || 0) - (b.size_bytes || 0);
            break;
        }
        
        return sortOrder === 'asc' ? comparison : -comparison;
      });
  }, [selectedNode, selectedNodeId, edges, nodes, sortBy, sortOrder]);
  
  // Group by type
  const grouped = useMemo(() => {
    const groups: Record<string, typeof children> = {
      folder: [],
      file: [],
      cluster: [],
    };
    
    children.forEach(child => {
      if (groups[child.type]) {
        groups[child.type].push(child);
      }
    });
    
    return groups;
  }, [children]);
  
  if (!selectedNode || selectedNode.type === 'file') {
    return (
      <div className="fixed right-80 top-16 bottom-0 w-80 bg-slate-900/95 backdrop-blur border-l border-slate-800 z-30 flex flex-col">
        <div className="flex-1 flex items-center justify-center text-slate-500">
          <div className="text-center">
            <Folder className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Select a folder to view contents</p>
          </div>
        </div>
      </div>
    );
  }
  
  if (!isOpen) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="fixed right-[340px] top-20 z-50 bg-slate-900/80 backdrop-blur border border-slate-700"
      >
        <Grid3X3 className="w-4 h-4 mr-2" />
        Contents
      </Button>
    );
  }
  
  return (
    <Resizable
      size={{ width, height: '100%' }}
      onResizeStop={(e, direction, ref, d) => {
        setWidth(width + d.width);
      }}
      minWidth={250}
      maxWidth={500}
      enable={{ left: true }}
      className="fixed right-[320px] top-16 bottom-0 bg-slate-900/95 backdrop-blur border-l border-slate-800 z-30 flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800">
        <div>
          <h3 className="font-semibold text-slate-100 flex items-center gap-2">
            <span className="text-xl">📂</span>
            {selectedNode.name}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {children.length} items
          </p>
        </div>
        <Button 
          variant="ghost" 
          size="icon"
          className="h-8 w-8"
          onClick={() => setIsOpen(false)}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
      
      {/* Toolbar */}
      <div className="flex items-center justify-between p-3 border-b border-slate-800 bg-slate-800/30">
        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => setViewMode('list')}
            className={cn(
              "p-1.5 rounded transition-colors",
              viewMode === 'list' ? "bg-slate-700 text-slate-100" : "text-slate-400 hover:text-slate-200"
            )}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={cn(
              "p-1.5 rounded transition-colors",
              viewMode === 'grid' ? "bg-slate-700 text-slate-100" : "text-slate-400 hover:text-slate-200"
            )}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
        </div>
        
        {/* Sort */}
        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-slate-300"
          >
            <option value="name">Name</option>
            <option value="type">Type</option>
            <option value="size">Size</option>
          </select>
          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="p-1.5 rounded bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-200"
          >
            {sortOrder === 'asc' ? <SortAsc className="w-3.5 h-3.5" /> : <SortDesc className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3">
        <AnimatePresence mode="popLayout">
          {viewMode === 'list' ? (
            // List view
            <div className="space-y-1">
              {/* Folders first */}
              {grouped.folder.length > 0 && (
                <div className="mb-2">
                  <div className="text-xs font-medium text-slate-500 uppercase tracking-wider px-2 py-1">
                    Folders ({grouped.folder.length})
                  </div>
                  {grouped.folder.map((child) => (
                    <ListItem 
                      key={child.id} 
                      node={child} 
                      onClick={() => {
                        selectNode(child.id);
                        toggleNode(child.id);
                      }}
                    />
                  ))}
                </div>
              )}
              
              {/* Then files */}
              {grouped.file.length > 0 && (
                <div>
                  <div className="text-xs font-medium text-slate-500 uppercase tracking-wider px-2 py-1">
                    Files ({grouped.file.length})
                  </div>
                  {grouped.file.map((child) => (
                    <ListItem 
                      key={child.id} 
                      node={child} 
                      onClick={() => selectNode(child.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            // Grid view
            <div className="grid grid-cols-3 gap-2">
              {children.map((child) => (
                <GridItem 
                  key={child.id} 
                  node={child}
                  onClick={() => {
                    selectNode(child.id);
                    if (child.type === 'directory') toggleNode(child.id);
                  }}
                />
              ))}
            </div>
          )}
        </AnimatePresence>
        
        {children.length === 0 && (
          <div className="text-center py-8 text-slate-500">
            <p className="text-sm">This folder is empty</p>
          </div>
        )}
      </div>
      
      {/* Resize handle */}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-20 bg-slate-700/50 rounded-full cursor-ew-resize hover:bg-indigo-500/50 transition-colors" />
    </Resizable>
  );
}

function ListItem({ node, onClick }: { node: any; onClick: () => void }) {
  const isExpanded = useGraphStore.getState().expandedNodes.has(node.id);
  
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-all group",
        "hover:bg-slate-800/50"
      )}
    >
      <span className="text-lg">
        {node.type === 'directory' ? (isExpanded ? '📂' : '📁') : getFileIcon(node)}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-200 truncate">{node.name}</p>
        {node.size_bytes && (
          <p className="text-xs text-slate-500">{formatSize(node.size_bytes)}</p>
        )}
      </div>
    </motion.div>
  );
}

function GridItem({ node, onClick }: { node: any; onClick: () => void }) {
  const isExpanded = useGraphStore.getState().expandedNodes.has(node.id);
  
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      onClick={onClick}
      className={cn(
        "flex flex-col items-center p-3 rounded-xl cursor-pointer transition-all",
        "hover:bg-slate-800/50 border border-transparent hover:border-slate-700"
      )}
    >
      <span className="text-3xl mb-2">
        {node.type === 'directory' ? (isExpanded ? '📂' : '📁') : getFileIcon(node)}
      </span>
      <p className="text-xs text-slate-300 text-center truncate w-full">{node.name}</p>
    </motion.div>
  );
}

function getFileIcon(node: any): string {
  if (node.mimeGroup === 'image') return '🖼️';
  if (node.mimeGroup === 'code') return '💻';
  if (node.mimeGroup === 'markdown') return '📝';
  if (node.mimeGroup === 'pdf') return '📄';
  if (node.extension === 'json' || node.extension === 'yaml') return '⚙️';
  return '📄';
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
