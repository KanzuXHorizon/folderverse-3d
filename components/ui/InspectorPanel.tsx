'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, Folder, FileText, Hash, Calendar, Ruler, Layers, FolderOpen, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useGraphStore } from '@/store/useGraphStore';
import { formatFileSize, formatDate } from '@/lib/utils';
import { getDepthColor } from '@/constants';
import { useState } from 'react';
import { Resizable } from 're-resizable';

export function InspectorPanel() {
  const [width, setWidth] = useState(340);
  const [isMinimized, setIsMinimized] = useState(false);
  
  const { 
    selectedNodeId, 
    nodes, 
    selectNode, 
    toggleNode,
    expandedNodes,
  } = useGraphStore();
  
  const node = selectedNodeId ? nodes.get(selectedNodeId) : null;
  const isExpanded = node ? expandedNodes.has(node.id) : false;
  
  if (!node) {
    return (
      <div className="fixed right-0 top-16 bottom-0 w-80 bg-slate-900/95 backdrop-blur border-l border-slate-800 z-40 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <h2 className="text-lg font-semibold text-slate-100">Inspector</h2>
        </div>
        <div className="flex-1 flex items-center justify-center text-slate-500">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-800/50 flex items-center justify-center">
              <FileText className="w-8 h-8 text-slate-600" />
            </div>
            <p className="text-sm">Select a node to view details</p>
          </div>
        </div>
      </div>
    );
  }

  const depthColor = getDepthColor(node.depth);

  return (
    <Resizable
      size={{ width: isMinimized ? 60 : width, height: '100%' }}
      onResizeStop={(e, direction, ref, d) => {
        if (!isMinimized) setWidth(width + d.width);
      }}
      minWidth={60}
      maxWidth={450}
      enable={{ left: true }}
      className="fixed right-0 top-16 bottom-0 bg-slate-900/95 backdrop-blur border-l border-slate-800 z-40 flex flex-col"
    >
      <AnimatePresence mode="wait">
        {!isMinimized ? (
          <motion.div
            key="full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col h-full"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <h2 className="text-lg font-semibold text-slate-100">Inspector</h2>
              <div className="flex items-center gap-1">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8"
                  onClick={() => setIsMinimized(true)}
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8"
                  onClick={() => selectNode(null)}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* Icon & Name */}
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center"
              >
                <motion.div 
                  whileHover={{ scale: 1.05 }}
                  className="w-24 h-24 mx-auto mb-4 rounded-3xl flex items-center justify-center text-5xl shadow-2xl"
                  style={{ 
                    background: `linear-gradient(135deg, ${depthColor.css}30, ${depthColor.css}10)`,
                    border: `2px solid ${depthColor.css}50`,
                    boxShadow: `0 0 30px ${depthColor.css}30`
                  }}
                >
                  {node.type === 'directory' ? (isExpanded ? '📂' : '📁') : node.type === 'cluster' ? '🔸' : getFileIcon(node)}
                </motion.div>
                <h3 className="text-xl font-semibold text-slate-100 break-all leading-tight">{node.name}</h3>
                <p className="text-sm text-slate-500 mt-1 capitalize flex items-center justify-center gap-2">
                  <span 
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: depthColor.css }}
                  />
                  {node.type === 'directory' ? 'Folder' : node.type === 'cluster' ? 'Cluster' : 'File'} • Depth {node.depth}
                </p>
              </motion.div>

              {/* Actions */}
              {(node.type === 'directory' || node.type === 'cluster') && (
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <Button
                    variant="outline"
                    className="w-full gap-2 rounded-xl"
                    onClick={() => toggleNode(node.id)}
                  >
                    {isExpanded ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        Collapse
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        Expand
                      </>
                    )}
                  </Button>
                </motion.div>
              )}

              {/* Metadata */}
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 }}
                className="space-y-3"
              >
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Metadata</h4>
                
                <div className="space-y-2 bg-slate-800/30 rounded-2xl p-4">
                  <MetadataRow icon={<Hash className="w-4 h-4" />} label="Path" value={node.path} />
                  {node.size_bytes !== undefined && (
                    <MetadataRow icon={<Ruler className="w-4 h-4" />} label="Size" value={formatFileSize(node.size_bytes)} />
                  )}
                  {node.lastModified && (
                    <MetadataRow icon={<Calendar className="w-4 h-4" />} label="Modified" value={formatDate(node.lastModified)} />
                  )}
                  {node.extension && (
                    <MetadataRow icon={<FileText className="w-4 h-4" />} label="Extension" value={`.${node.extension}`} isCode />
                  )}
                  {node.mimeGroup && (
                    <MetadataRow icon={<Layers className="w-4 h-4" />} label="Type" value={node.mimeGroup} capitalize />
                  )}
                </div>
              </motion.div>

              {/* Statistics */}
              {node.type === 'directory' && (
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="space-y-3"
                >
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Statistics</h4>
                  
                  <div className="grid grid-cols-3 gap-3">
                    <StatCard value={node.descendantCount} label="Items" color="slate" />
                    <StatCard value={node.fileCount} label="Files" color="indigo" />
                    <StatCard value={node.folderCount} label="Folders" color="purple" />
                  </div>
                </motion.div>
              )}

              {/* Importance Score */}
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Importance Score</span>
                  <span className="text-xs font-mono text-slate-300">{Math.round(node.importanceScore)}/100</span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${node.importanceScore}%` }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                    className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-full"
                  />
                </div>
              </motion.div>
            </div>

            {/* Resize handle */}
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-20 bg-slate-700/50 rounded-full cursor-ew-resize hover:bg-indigo-500/50 transition-colors" />
          </motion.div>
        ) : (
          <motion.div
            key="minimized"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center py-4"
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMinimized(false)}
              className="mb-4"
            >
              <ChevronRight className="w-5 h-5 rotate-180" />
            </Button>
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
              style={{ backgroundColor: `${depthColor.css}30` }}
            >
              {node.type === 'directory' ? '📁' : '📄'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Resizable>
  );
}

function MetadataRow({ icon, label, value, isCode, capitalize }: { 
  icon: React.ReactNode; 
  label: string; 
  value: string; 
  isCode?: boolean;
  capitalize?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-800/50 last:border-0">
      <span className="text-sm text-slate-400 flex items-center gap-2">{icon} {label}</span>
      {isCode ? (
        <code className="text-xs text-slate-300 bg-slate-800 px-2 py-1 rounded-lg font-mono">{value}</code>
      ) : (
        <span className={cn("text-sm text-slate-300 truncate max-w-[150px]", capitalize && "capitalize")} title={value}>
          {value}
        </span>
      )}
    </div>
  );
}

function StatCard({ value, label, color }: { value: number; label: string; color: 'slate' | 'indigo' | 'purple' }) {
  const colorClasses = {
    slate: 'bg-slate-800/50 border-slate-700/50',
    indigo: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300',
    purple: 'bg-purple-500/10 border-purple-500/20 text-purple-300',
  };
  
  return (
    <div className={cn("rounded-2xl p-4 text-center border", colorClasses[color])}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

function getFileIcon(node: any): string {
  if (node.mimeGroup === 'image') return '🖼️';
  if (node.mimeGroup === 'code') return '💻';
  if (node.mimeGroup === 'markdown') return '📝';
  return '📄';
}
