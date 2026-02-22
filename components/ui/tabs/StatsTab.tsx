'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Folder, 
  FileText, 
  Layers, 
  Clock, 
  BarChart3,
  Cpu,
  HardDrive,
  Hash
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useGraphStore } from '@/store/useGraphStore';
import { formatFileSize } from '@/lib/utils';

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  subtext?: string;
  color: string;
  delay?: number;
}

function StatCard({ icon, label, value, subtext, color, delay = 0 }: StatCardProps) {
  const Icon = icon as any;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-slate-800/30 rounded-xl p-3 border border-slate-800/50"
    >
      <div className="flex items-center gap-2 mb-2">
        <div 
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}20` }}
        >
          {Icon && <Icon className="w-4 h-4" style={{ color }} />}
        </div>
        <span className="text-xs text-slate-500 uppercase tracking-wider">{label}</span>
      </div>
      <div className="text-2xl font-bold text-slate-100">{value}</div>
      {subtext && <div className="text-xs text-slate-500 mt-1">{subtext}</div>}
    </motion.div>
  );
}

interface BarChartProps {
  data: Array<{ label: string; value: number; color?: string }>;
  maxValue?: number;
}

function BarChart({ data, maxValue }: BarChartProps) {
  const max = maxValue || Math.max(...data.map(d => d.value), 1);
  
  return (
    <div className="space-y-2">
      {data.map((item, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-slate-400 w-20 truncate">{item.label}</span>
          <div className="flex-1 h-5 bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.value / max) * 100}%` }}
              transition={{ delay: i * 0.05, duration: 0.5 }}
              className="h-full rounded-full"
              style={{ backgroundColor: item.color || '#6366f1' }}
            />
          </div>
          <span className="text-xs text-slate-500 w-10 text-right">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

export function StatsTab() {
  const { stats, nodes, isLayoutComputing } = useGraphStore();

  // Calculate visible stats
  const visibleStats = useMemo(() => {
    let visibleCount = 0;
    let visibleFolders = 0;
    let visibleFiles = 0;
    let totalSize = 0;

    const nodesArray = Array.from(nodes.values());
    for (const node of nodesArray) {
      if (node.isVisible) {
        visibleCount++;
        if (node.type === 'directory') {
          visibleFolders++;
        } else {
          visibleFiles++;
        }
        totalSize += node.size_bytes || 0;
      }
    }

    return { visibleCount, visibleFolders, visibleFiles, totalSize };
  }, [nodes]);

  // Extension breakdown (top 8)
  const extensionData = useMemo(() => {
    const entries = Array.from(stats.extensionCounts.entries());
    entries.sort((a, b) => b[1] - a[1]);
    
    const colors = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#f97316', '#eab308'];
    
    return entries.slice(0, 8).map(([ext, count], i) => ({
      label: `.${ext}`,
      value: count,
      color: colors[i % colors.length],
    }));
  }, [stats.extensionCounts]);

  // MIME group breakdown
  const mimeGroupData = useMemo(() => {
    const entries = Array.from(stats.mimeGroupCounts.entries());
    entries.sort((a, b) => b[1] - a[1]);
    
    const colors: Record<string, string> = {
      code: '#22d3ee',
      markdown: '#fb923c',
      image: '#f472b6',
      pdf: '#ef4444',
      text: '#94a3b8',
      json: '#eab308',
      yaml: '#60a5fa',
      binary: '#64748b',
    };
    
    return entries.slice(0, 6).map(([group, count]) => ({
      label: group,
      value: count,
      color: colors[group] || '#6366f1',
    }));
  }, [stats.mimeGroupCounts]);

  // Largest folders
  const largestFolders = useMemo(() => {
    return stats.largestFolders.slice(0, 5);
  }, [stats.largestFolders]);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100">Statistics</h3>
            <p className="text-xs text-slate-500">Graph metrics & analysis</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Main Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon={Layers}
            label="Total Nodes"
            value={stats.totalNodes}
            subtext={`${visibleStats.visibleCount} visible`}
            color="#6366f1"
            delay={0}
          />
          <StatCard
            icon={Folder}
            label="Folders"
            value={stats.totalFolders}
            subtext={`${visibleStats.visibleFolders} visible`}
            color="#8b5cf6"
            delay={0.05}
          />
          <StatCard
            icon={FileText}
            label="Files"
            value={stats.totalFiles}
            subtext={`${visibleStats.visibleFiles} visible`}
            color="#22d3ee"
            delay={0.1}
          />
          <StatCard
            icon={HardDrive}
            label="Total Size"
            value={formatFileSize(visibleStats.totalSize)}
            color="#10b981"
            delay={0.15}
          />
        </div>

        {/* Depth & Performance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-slate-800/30 rounded-xl p-4 border border-slate-800/50"
        >
          <div className="flex items-center gap-2 mb-3">
            <Hash className="w-4 h-4 text-slate-400" />
            <span className="text-xs text-slate-500 uppercase tracking-wider">Graph Info</span>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-lg font-semibold text-slate-200">{stats.maxDepth}</div>
              <div className="text-xs text-slate-500">Max Depth</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-slate-200">{stats.totalEdges}</div>
              <div className="text-xs text-slate-500">Edges</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-slate-200">
                {isLayoutComputing ? '...' : `${stats.lastLayoutTime.toFixed(0)}ms`}
              </div>
              <div className="text-xs text-slate-500">Layout Time</div>
            </div>
          </div>
        </motion.div>

        {/* Extension Breakdown */}
        {extensionData.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500 uppercase tracking-wider">Top Extensions</span>
            </div>
            <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-800/50">
              <BarChart data={extensionData} />
            </div>
          </motion.div>
        )}

        {/* MIME Groups */}
        {mimeGroupData.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500 uppercase tracking-wider">File Types</span>
            </div>
            <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-800/50">
              <BarChart data={mimeGroupData} />
            </div>
          </motion.div>
        )}

        {/* Largest Folders */}
        {largestFolders.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Folder className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500 uppercase tracking-wider">Largest Folders</span>
            </div>
            <div className="bg-slate-800/30 rounded-xl border border-slate-800/50 overflow-hidden">
              {largestFolders.map((folder, i) => (
                <div 
                  key={folder.id}
                  className={cn(
                    "flex items-center justify-between px-4 py-2.5",
                    i !== largestFolders.length - 1 && "border-b border-slate-800/50"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-slate-500 text-xs w-5">{i + 1}</span>
                    <span className="text-sm text-slate-300 truncate">{folder.name}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>{folder.count} items</span>
                    {folder.size > 0 && <span>{formatFileSize(folder.size)}</span>}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-slate-600 pt-2">
          Press <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-400">A</kbd> to auto-arrange
        </div>
      </div>
    </div>
  );
}
