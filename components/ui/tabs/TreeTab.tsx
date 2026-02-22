'use client';

import { useState, useMemo, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronRight, Folder, FolderOpen, FileText, File, Hash, ChevronsDown, ChevronsUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { useGraphStore } from '@/store/useGraphStore';
import { getDepthColor, FILE_TYPE_COLORS } from '@/constants';
import type { GraphNode } from '@/types';

// ─────────────────────────────────────────────
// Shared helper
// ─────────────────────────────────────────────

function getFileIcon(node: GraphNode): React.ReactNode {
  const size = 'w-4 h-4';
  if (node.type === 'cluster') return <Hash className={cn(size, 'text-purple-400')} />;
  if (node.type === 'directory') return null; // handled by folder icon below
  // file
  const iconMap: Record<string, string> = {
    image: '🖼️',
    code: '💻',
    markdown: '📝',
    pdf: '📄',
    json: '⚙️',
    yaml: '⚙️',
  };
  if (node.mimeGroup && iconMap[node.mimeGroup]) {
    return <span className="text-sm leading-none">{iconMap[node.mimeGroup]}</span>;
  }
  return <FileText className={cn(size, 'text-slate-400 shrink-0')} />;
}

// ─────────────────────────────────────────────
// TreeNode — memoized for perf
// ─────────────────────────────────────────────

interface TreeNodeProps {
  nodeId: string;
  depth: number;
  filterQuery: string;
  visibleSet: Set<string> | null; // null = show all
}

const TreeNode = memo(function TreeNode({ nodeId, depth, filterQuery, visibleSet }: TreeNodeProps) {
  const { nodes, edges, expandedNodes, selectNode, toggleNode, selectedNodeId } = useGraphStore();
  const node = nodes.get(nodeId);

  if (!node) return null;

  // When filter is active, hide nodes not in visibleSet
  if (visibleSet && !visibleSet.has(nodeId)) return null;

  const isExpanded = expandedNodes.has(nodeId);
  const isSelected = selectedNodeId === nodeId;

  // Only directories are expandable — clusters and files don't use the tree toggle
  const isDirectory = node.type === 'directory';
  const depthColor = getDepthColor(node.depth);

  // Pre-compute children using edges (memoised per nodeId)
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const children = useMemo(() => {
    const childIds: string[] = [];
    edges.forEach((edge) => {
      if (edge.sourceId === nodeId && edge.type === 'parent-child') {
        childIds.push(edge.targetId);
      }
    });
    return childIds
      .map(id => nodes.get(id))
      .filter((n): n is GraphNode => n !== undefined)
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map(n => n.id);
  }, [edges, nodes, nodeId]);

  const hasChildren = isDirectory && children.length > 0;

  // ── Handlers ──────────────────────────────
  const handleRowClick = useCallback((e: React.MouseEvent) => {
    // Row click → select only
    selectNode(nodeId);
  }, [nodeId, selectNode]);

  const handleRowDoubleClick = useCallback((e: React.MouseEvent) => {
    // Double-click on directory → toggle expand
    if (isDirectory) {
      toggleNode(nodeId);
    }
  }, [nodeId, isDirectory, toggleNode]);

  const handleChevronClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation(); // prevent row click
    if (hasChildren) {
      toggleNode(nodeId);
    }
  }, [nodeId, hasChildren, toggleNode]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isDirectory) toggleNode(nodeId);
    }
  }, [nodeId, isDirectory, toggleNode]);

  // ── Render ────────────────────────────────
  const paddingLeft = depth * 14 + 8;
  const matchesFilter = filterQuery && node.name.toLowerCase().includes(filterQuery.toLowerCase());

  return (
    <div role="presentation">
      {/* Row */}
      <div
        role="treeitem"
        aria-expanded={isDirectory ? isExpanded : undefined}
        aria-selected={isSelected}
        tabIndex={0}
        style={{ paddingLeft }}
        className={cn(
          'flex items-center gap-1.5 py-1.5 pr-2 rounded-lg cursor-pointer transition-all group text-sm select-none outline-none',
          'focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-inset',
          isSelected
            ? 'bg-indigo-500/15 border-l-2 border-indigo-400 text-indigo-200'
            : 'hover:bg-slate-800/60 border-l-2 border-transparent text-slate-300',
          matchesFilter && !isSelected && 'bg-yellow-500/10 border-l-2 border-yellow-500/60 text-yellow-200',
        )}
        onClick={handleRowClick}
        onDoubleClick={handleRowDoubleClick}
        onKeyDown={handleKeyDown}
        title={node.path}
      >
        {/* Chevron — always reserve 28x28 space */}
        <button
          aria-label={isExpanded ? 'Collapse' : 'Expand'}
          onClick={handleChevronClick}
          tabIndex={-1}
          className={cn(
            'flex items-center justify-center min-w-[28px] min-h-[28px] rounded-md transition-all shrink-0',
            hasChildren
              ? 'hover:bg-slate-700/70 text-slate-500 hover:text-slate-300 cursor-pointer'
              : 'invisible pointer-events-none'
          )}
        >
          <motion.span
            animate={{ rotate: isExpanded ? 90 : 0 }}
            transition={{ duration: 0.15 }}
            className="flex items-center justify-center"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </motion.span>
        </button>

        {/* Icon */}
        <span className="flex items-center shrink-0">
          {node.type === 'directory' ? (
            isExpanded
              ? <FolderOpen
                  className="w-4 h-4 shrink-0"
                  style={{ color: depthColor.css }}
                />
              : <Folder
                  className="w-4 h-4 shrink-0"
                  style={{ color: depthColor.css }}
                />
          ) : node.type === 'cluster' ? (
            <Hash className="w-4 h-4 shrink-0 text-purple-400" />
          ) : (
            getFileIcon(node)
          )}
        </span>

        {/* Name — truncates with full title tooltip */}
        <span
          className="truncate flex-1 min-w-0"
          title={node.path}
        >
          {node.name}
        </span>

        {/* Count badge for folders */}
        {node.type === 'directory' && node.descendantCount > 0 && (
          <span className="ml-1 text-[10px] text-slate-500 bg-slate-800/80 px-1.5 py-0.5 rounded-full shrink-0 tabular-nums">
            {node.descendantCount}
          </span>
        )}
      </div>

      {/* Children — animated */}
      <AnimatePresence initial={false}>
        {isExpanded && hasChildren && (
          <motion.div
            key="children"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            {children.map(childId => (
              <TreeNode
                key={childId}
                nodeId={childId}
                depth={depth + 1}
                filterQuery={filterQuery}
                visibleSet={visibleSet}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

// ─────────────────────────────────────────────
// TreeTab
// ─────────────────────────────────────────────

export function TreeTab() {
  const [filterQuery, setFilterQuery] = useState('');
  const { rootId, nodes, expandAll, collapseAll } = useGraphStore();

  // Build a Set of nodeIds that match the filter (+ ancestors for context)
  const visibleSet = useMemo(() => {
    if (!filterQuery.trim()) return null;

    const query = filterQuery.toLowerCase();
    const matched = new Set<string>();

    nodes.forEach((node, id) => {
      if (node.name.toLowerCase().includes(query)) {
        matched.add(id);
      }
    });

    // Add ancestors so the tree path is navigable
    const withAncestors = new Set(matched);
    matched.forEach(id => {
      let current = nodes.get(id);
      while (current) {
        const parentPath = current.path.split('/').slice(0, -1).join('/');
        if (!parentPath) break;
        const parent = Array.from(nodes.values()).find(n => n.path === parentPath);
        if (!parent) break;
        withAncestors.add(parent.id);
        current = parent;
      }
    });

    return withAncestors;
  }, [filterQuery, nodes]);

  const resultCount = visibleSet ? visibleSet.size : nodes.size;

  if (!rootId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-6 gap-3">
        <Folder className="w-12 h-12 opacity-20" />
        <p className="text-sm text-center">No folder selected</p>
        <p className="text-xs text-center text-slate-600">Open a folder from the welcome screen to explore its structure here.</p>
      </div>
    );
  }

  return (
    <div role="tree" className="flex flex-col h-full">
      {/* Search / Filter bar */}
      <div className="p-3 border-b border-slate-800/80 shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
          <Input
            placeholder="Filter files..."
            value={filterQuery}
            onChange={e => setFilterQuery(e.target.value)}
            className="pl-8 pr-8 bg-slate-800/50 border-slate-700/80 h-8 text-sm rounded-lg"
          />
          {filterQuery && (
            <button
              onClick={() => setFilterQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center text-slate-500 hover:text-slate-300 rounded transition-colors"
              aria-label="Clear filter"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Toolbar: expand/collapse all */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800/50 shrink-0">
        <span className="text-[11px] text-slate-600 font-medium">
          {filterQuery
            ? `${resultCount} match${resultCount !== 1 ? 'es' : ''}`
            : `${nodes.size} items`}
        </span>
        <div className="flex items-center gap-0.5">
          <button
            onClick={expandAll}
            title="Expand all"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <ChevronsDown className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={collapseAll}
            title="Collapse all"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <ChevronsUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tree content */}
      <div className="flex-1 overflow-y-auto py-1 px-1 overscroll-contain">
        {filterQuery && visibleSet && visibleSet.size === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-slate-500 gap-2">
            <Search className="w-8 h-8 opacity-30" />
            <p className="text-sm">No results for "<span className="text-slate-400">{filterQuery}</span>"</p>
          </div>
        ) : (
          <TreeNode
            nodeId={rootId}
            depth={0}
            filterQuery={filterQuery}
            visibleSet={visibleSet}
          />
        )}
      </div>
    </div>
  );
}
