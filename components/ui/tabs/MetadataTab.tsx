'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Folder, Clock, Hash, Type, HardDrive, Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useGraphStore } from '@/store/useGraphStore';
import { getDepthColor } from '@/constants';
import { formatFileSize } from '@/lib/utils';

export function MetadataTab() {
  const { selectedNodeId, nodes, rootId } = useGraphStore();
  const [copied, setCopied] = useState<string | null>(null);
  
  const node = selectedNodeId ? nodes.get(selectedNodeId) : null;
  const rootNode = rootId ? nodes.get(rootId) : null;
  
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  if (!node) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-800/50 flex items-center justify-center mb-4">
          <FileText className="w-8 h-8 opacity-50" />
        </div>
        <p className="text-sm">Select a node to view its metadata</p>
        <p className="text-xs text-slate-600 mt-1">Click any file or folder in the 3D view</p>
      </div>
    );
  }

  const depthColor = getDepthColor(node.depth);
  const stats = calculateStats(node, nodes);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-start gap-3">
          <div 
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
            style={{ 
              backgroundColor: `${depthColor.css}20`,
              boxShadow: `0 0 20px ${depthColor.css}30`
            }}
          >
            {node.type === 'directory' ? '📁' : getFileEmoji(node)}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-slate-100 truncate" title={node.name}>
              {node.name}
            </h3>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <span 
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: depthColor.css }}
              />
              Depth {node.depth} • {depthColor.name}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Quick Stats */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="grid grid-cols-2 gap-3"
        >
          <StatCard
            icon={Hash}
            label="Children"
            value={stats.childrenCount.toString()}
            color={depthColor.css}
          />
          <StatCard
            icon={Folder}
            label="Descendants"
            value={node.descendantCount.toString()}
            color={depthColor.css}
          />
          <StatCard
            icon={HardDrive}
            label="Size"
            value={node.size ? formatFileSize(node.size) : '—'}
            color={depthColor.css}
          />
          <StatCard
            icon={Type}
            label="Type"
            value={node.extension?.toUpperCase() || node.type}
            color={depthColor.css}
          />
        </motion.div>

        {/* Metadata Fields */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-slate-800/30 rounded-xl overflow-hidden"
        >
          <div className="px-4 py-2 bg-slate-800/50 text-xs font-medium text-slate-400 uppercase tracking-wider">
            Properties
          </div>
          <div className="divide-y divide-slate-800/50">
            <MetadataRow 
              label="Full Path" 
              value={node.path}
              truncate
              onCopy={() => handleCopy(node.path, 'path')}
              copied={copied === 'path'}
            />
            {node.extension && (
              <MetadataRow 
                label="Extension" 
                value={`.${node.extension}`}
                onCopy={() => handleCopy(`.${node.extension}`, 'ext')}
                copied={copied === 'ext'}
              />
            )}
            {node.mimeGroup && (
              <MetadataRow label="Type Group" value={node.mimeGroup} />
            )}
            <MetadataRow 
              label="Node ID" 
              value={node.id.slice(0, 16)} 
              truncate
              onCopy={() => handleCopy(node.id, 'id')}
              copied={copied === 'id'}
            />
          </div>
        </motion.div>

        {/* Timeline */}
        {node.lastModified && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-slate-800/30 rounded-xl overflow-hidden"
          >
            <div className="px-4 py-2 bg-slate-800/50 text-xs font-medium text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-3 h-3" />
              Timeline
            </div>
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Modified</span>
                <span className="text-slate-300">
                  {new Date(node.lastModified).toLocaleString()}
                </span>
              </div>

            </div>
          </motion.div>
        )}

        {/* Ancestors */}
        {node.path && rootNode && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
              Location
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500 flex-wrap">
              {getBreadcrumbs(node, nodes, rootNode).map((crumb, i, arr) => (
                <span key={crumb.id} className="flex items-center gap-2">
                  <span className="text-slate-300 hover:text-indigo-400 cursor-pointer transition-colors">
                    {crumb.name}
                  </span>
                  {i < arr.length - 1 && <span>/</span>}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  return (
    <div className="bg-slate-800/30 rounded-xl p-3">
      <div className="flex items-center gap-2 text-slate-500 mb-1">
        <Icon className="w-3.5 h-3.5" style={{ color }} />
        <span className="text-[10px] uppercase tracking-wider">{label}</span>
      </div>
      <div className="text-lg font-semibold text-slate-100">{value}</div>
    </div>
  );
}

function MetadataRow({ 
  label, 
  value, 
  truncate, 
  onCopy,
  copied
}: { 
  label: string; 
  value: string; 
  truncate?: boolean;
  onCopy?: () => void;
  copied?: boolean;
}) {
  return (
    <div className="px-4 py-3 flex items-center justify-between gap-4">
      <span className="text-sm text-slate-500 whitespace-nowrap">{label}</span>
      <div className="flex items-center gap-2 min-w-0">
        <span className={cn(
          "text-sm text-slate-300 font-mono",
          truncate && "truncate max-w-[150px]"
        )} title={value}>
          {value}
        </span>
        {onCopy && (
          <button
            onClick={onCopy}
            className="p-1 rounded hover:bg-slate-700 transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-500" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

function getFileEmoji(node: any): string {
  if (node.mimeGroup === 'image') return '🖼️';
  if (node.mimeGroup === 'code') return '💻';
  if (node.mimeGroup === 'markdown') return '📝';
  if (node.mimeGroup === 'pdf') return '📄';
  return '📄';
}

function calculateStats(node: any, nodes: Map<string, any>) {
  let childrenCount = 0;
  const nodesArray = Array.from(nodes.values());
  for (const n of nodesArray) {
    if (n.parentId === node.id) childrenCount++;
  }
  return { childrenCount };
}

function getBreadcrumbs(node: any, nodes: Map<string, any>, rootNode: any) {
  const breadcrumbs: Array<{ id: string; name: string }> = [];
  let current = node;
  
  while (current && current.id !== rootNode.id) {
    breadcrumbs.unshift({ id: current.id, name: current.name });
    if (current.parentId) {
      current = nodes.get(current.parentId);
    } else {
      break;
    }
  }
  
  breadcrumbs.unshift({ id: rootNode.id, name: rootNode.name });
  return breadcrumbs;
}
