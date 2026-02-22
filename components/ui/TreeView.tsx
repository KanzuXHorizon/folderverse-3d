'use client';

import { useState, useMemo } from 'react';
import { ChevronRight, ChevronDown, Folder, FolderOpen, File, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGraphStore } from '@/store/useGraphStore';
import { getDepthColor } from '@/constants';
import { Resizable } from 're-resizable';

interface TreeNodeProps {
  nodeId: string;
  depth: number;
  searchQuery: string;
}

function TreeNode({ nodeId, depth, searchQuery }: TreeNodeProps) {
  const { nodes, edges, expandedNodes, selectNode, toggleNode, selectedNodeId } = useGraphStore();
  const node = nodes.get(nodeId);
  
  if (!node) return null;
  
  const isExpanded = expandedNodes.has(nodeId);
  const isSelected = selectedNodeId === nodeId;
  const hasChildren = node.type === 'directory' || node.type === 'cluster';
  
  // Get children
  const children = useMemo(() => {
    const childIds: string[] = [];
    const edgesArray = Array.from(edges.values());
    for (const edge of edgesArray) {
      if (edge.sourceId === nodeId && edge.type === 'parent-child') {
        childIds.push(edge.targetId);
      }
    }
    return childIds
      .map(id => nodes.get(id))
      .filter(n => n !== undefined)
      .sort((a, b) => {
        if (a!.type !== b!.type) return a!.type === 'directory' ? -1 : 1;
        return a!.name.localeCompare(b!.name);
      })
      .map(n => n!.id);
  }, [edges, nodes, nodeId]);
  
  const matchesSearch = searchQuery && node.name.toLowerCase().includes(searchQuery.toLowerCase());
  const depthColor = getDepthColor(node.depth);
  
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className={cn(
          "flex items-center gap-1 py-1 px-2 rounded-lg cursor-pointer transition-all group",
          isSelected && "bg-indigo-500/20 border border-indigo-500/30",
          !isSelected && "hover:bg-slate-800/50",
          matchesSearch && "bg-yellow-500/10 border border-yellow-500/30"
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => {
          selectNode(nodeId);
          if (hasChildren) toggleNode(nodeId);
        }}
      >
        {/* Expand/Collapse button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleNode(nodeId);
          }}
          className={cn(
            "p-0.5 rounded hover:bg-slate-700 transition-colors",
            !hasChildren && "invisible"
          )}
        >
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          )}
        </button>
        
        {/* Icon */}
        <span 
          className="text-base"
          style={{ filter: isSelected ? 'drop-shadow(0 0 4px ' + depthColor.css + ')' : 'none' }}
        >
          {node.type === 'directory' ? (
            isExpanded ? '📂' : '📁'
          ) : node.type === 'cluster' ? (
            '🔸'
          ) : (
            getFileIcon(node.extension, node.mimeGroup)
          )}
        </span>
        
        {/* Name */}
        <span className={cn(
          "text-sm truncate flex-1",
          isSelected ? "text-indigo-300 font-medium" : "text-slate-300",
          matchesSearch && "text-yellow-300"
        )}>
          {node.name}
        </span>
        
        {/* Count badge for folders */}
        {node.type === 'directory' && node.descendantCount > 0 && (
          <span className="text-xs text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded-full">
            {node.descendantCount}
          </span>
        )}
      </motion.div>
      
      {/* Children */}
      <AnimatePresence>
        {isExpanded && children.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children.map(childId => (
              <TreeNode 
                key={childId} 
                nodeId={childId} 
                depth={depth + 1}
                searchQuery={searchQuery}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function getFileIcon(extension?: string, mimeGroup?: string): string {
  if (mimeGroup === 'image') return '🖼️';
  if (mimeGroup === 'code') return '💻';
  if (mimeGroup === 'markdown') return '📝';
  if (mimeGroup === 'pdf') return '📄';
  if (mimeGroup === 'json' || mimeGroup === 'yaml') return '⚙️';
  if (extension === 'md') return '📝';
  return '📄';
}

export function TreeView() {
  const [isOpen, setIsOpen] = useState(true);
  const [width, setWidth] = useState(280);
  const [searchQuery, setSearchQuery] = useState('');
  const { rootId, nodes } = useGraphStore();
  
  if (!rootId) return null;
  
  return (
    <>
      {/* Toggle button when closed */}
      {!isOpen && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(true)}
          className="fixed left-4 top-20 z-50 bg-slate-900/80 backdrop-blur border border-slate-700 hover:bg-slate-800"
        >
          <Folder className="w-5 h-5" />
        </Button>
      )}
      
      {/* Resizable Tree View */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: -width, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -width, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed left-0 top-16 bottom-0 z-50"
          >
            <Resizable
              size={{ width, height: '100%' }}
              onResizeStop={(e, direction, ref, d) => {
                setWidth(width + d.width);
              }}
              minWidth={200}
              maxWidth={500}
              enable={{ right: true }}
              className="bg-slate-900/95 backdrop-blur border-r border-slate-800 flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-3 border-b border-slate-800">
                <h2 className="font-semibold text-slate-100 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-indigo-400" />
                  Tree View
                </h2>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              {/* Search */}
              <div className="p-3 border-b border-slate-800">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    placeholder="Filter..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 bg-slate-800/50 border-slate-700 h-8 text-sm"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2"
                    >
                      <X className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                  )}
                </div>
              </div>
              
              {/* Tree content */}
              <div className="flex-1 overflow-y-auto py-2">
                <TreeNode nodeId={rootId} depth={0} searchQuery={searchQuery} />
              </div>
              
              {/* Stats footer */}
              <div className="p-3 border-t border-slate-800 text-xs text-slate-500">
                {nodes.size.toLocaleString()} items
              </div>
              
              {/* Resize handle visual */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-20 bg-slate-700/50 rounded-full cursor-ew-resize hover:bg-indigo-500/50 transition-colors" />
            </Resizable>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
