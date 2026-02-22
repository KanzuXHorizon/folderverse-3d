'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Folder, FileText, Hash, Ruler, Calendar } from 'lucide-react';
import { useGraphStore } from '@/store/useGraphStore';
import { formatFileSize, formatDate } from '@/lib/utils';
import { getDepthColor } from '@/constants';

export function NodeHUD() {
  const { hoveredNodeId, nodes } = useGraphStore();
  const node = hoveredNodeId ? nodes.get(hoveredNodeId) : null;

  if (!node) return null;

  const depthColor = getDepthColor(node.depth);
  const icon = node.type === 'directory' ? '📁' : node.type === 'cluster' ? '🔱' : '📄';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.15 }}
        className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
      >
        <div 
          className="bg-slate-900/95 backdrop-blur-xl border-2 rounded-2xl shadow-2xl overflow-hidden"
          style={{ 
            borderColor: `${depthColor.css}80`,
            boxShadow: `0 0 40px ${depthColor.css}40, 0 20px 60px rgba(0,0,0,0.8)`
          }}
        >
          {/* Header */}
          <div 
            className="px-6 py-3 border-b border-slate-800/50"
            style={{ 
              background: `linear-gradient(135deg, ${depthColor.css}20, ${depthColor.css}05)`
            }}
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl">{icon}</span>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-bold text-slate-50 truncate max-w-md">
                  {node.name}
                </h3>
                <p className="text-xs text-slate-400 capitalize flex items-center gap-2">
                  <span 
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: depthColor.css }}
                  />
                  {node.type} • Depth {node.depth}
                </p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-4 space-y-2">
            <InfoRow 
              icon={<Hash className="w-4 h-4" />} 
              label="Path" 
              value={node.path}
              mono
            />
            
            {node.size_bytes !== undefined && (
              <InfoRow 
                icon={<Ruler className="w-4 h-4" />} 
                label="Size" 
                value={formatFileSize(node.size_bytes)}
              />
            )}
            
            {node.lastModified && (
              <InfoRow 
                icon={<Calendar className="w-4 h-4" />} 
                label="Modified" 
                value={formatDate(node.lastModified)}
              />
            )}

            {node.type === 'directory' && (
              <div className="flex items-center gap-4 pt-2 border-t border-slate-800/50">
                <div className="flex items-center gap-2">
                  <Folder className="w-4 h-4 text-indigo-400" />
                  <span className="text-sm text-slate-300">
                    <span className="font-bold text-indigo-400">{node.folderCount}</span> folders
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span className="text-sm text-slate-300">
                    <span className="font-bold text-cyan-400">{node.fileCount}</span> files
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function InfoRow({ 
  icon, 
  label, 
  value, 
  mono 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-slate-400 flex items-center gap-2">
        {icon} {label}
      </span>
      <span 
        className={`text-slate-200 truncate max-w-xs ${mono ? 'font-mono text-xs' : ''}`}
        title={value}
      >
        {value}
      </span>
    </div>
  );
}
