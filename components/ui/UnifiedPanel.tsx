'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderTree,
  Settings,
  Info,
  BarChart3,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useGraphStore } from '@/store/useGraphStore';
import { Resizable } from 're-resizable';
import type { PanelTab } from '@/types';

// Tab components
import { TreeTab } from './tabs/TreeTab';
import { SettingsTab } from './tabs/SettingsTab';
import { MetadataTab } from './tabs/MetadataTab';
import { ContentsTab } from './tabs/ContentsTab';
import { PreviewTab } from './tabs/PreviewTab';
import { StatsTab } from './tabs/StatsTab';

interface TabConfig {
  id: PanelTab;
  label: string;
  icon: React.ElementType;
  disabledWhen?: (selectedNodeId: string | null, nodeType?: string) => boolean;
}

const tabs: TabConfig[] = [
  { id: 'explorer', label: 'Explorer', icon: FolderTree },
  {
    id: 'preview',
    label: 'Preview',
    icon: FileText,
    disabledWhen: (sel, type) => !sel || type !== 'file',
  },
  { id: 'inspector', label: 'Inspector', icon: Info, disabledWhen: (sel) => !sel },
  { id: 'stats', label: 'Stats', icon: BarChart3 }, // Never disabled
  { id: 'settings', label: 'Settings', icon: Settings }, // Never disabled
];

// ─── CSS variable helper ──────────────────────
function publishPanelOffset(px: number) {
  document.documentElement.style.setProperty('--panel-offset', `${px}px`);
}

export function UnifiedPanel() {
  const {
    panelState,
    activePanelTab,
    panelWidth,
    selectedNodeId,
    nodes,
    setPanelState,
    setActivePanelTab,
    setPanelWidth,
  } = useGraphStore();

  const [isResizing, setIsResizing] = useState(false);
  const userClickedTab = useRef(false); // Track if user manually clicked a tab
  const prevSelectedNodeId = useRef<string | null>(null); // Track previous selection

  // Compute effective width (for CSS variable + animation)
  const effectiveWidth =
    panelState === 'collapsed' ? 64 : panelState === 'compact' ? 80 : panelWidth;

  // Publish CSS variable whenever width/state changes
  useEffect(() => {
    publishPanelOffset(effectiveWidth);
  }, [effectiveWidth]);

  // Keyboard shortcuts for panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '[' && !e.metaKey && !e.ctrlKey) {
        setPanelState('collapsed');
      } else if (e.key === ']' && !e.metaKey && !e.ctrlKey) {
        setPanelState('expanded');
      } else if (e.key === '\\' && !e.metaKey && !e.ctrlKey) {
        setPanelState(panelState === 'collapsed' ? 'expanded' : 'collapsed');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [panelState, setPanelState]);

  // Auto-switch to preview when selecting a file (but ONLY if user didn't manually choose a tab)
  useEffect(() => {
    // If selection didn't change, don't do anything
    if (selectedNodeId === prevSelectedNodeId.current) {
      return;
    }
    
    prevSelectedNodeId.current = selectedNodeId;
    
    if (selectedNodeId) {
      const node = nodes.get(selectedNodeId);
      
      // ONLY auto-switch if:
      // 1. User is in Explorer tab AND
      // 2. User hasn't manually clicked a tab recently
      if (activePanelTab === 'explorer' && !userClickedTab.current) {
        if (node?.type === 'file') {
          setActivePanelTab('preview');
        } else if (node) {
          setActivePanelTab('inspector');
        }
      }
      
      // Reset the flag after a short delay
      if (userClickedTab.current) {
        setTimeout(() => {
          userClickedTab.current = false;
        }, 500);
      }
    }
  }, [selectedNodeId, nodes, activePanelTab, setActivePanelTab]);

  const selectedNodeType = selectedNodeId ? nodes.get(selectedNodeId)?.type : undefined;

  const handleTabClick = useCallback(
    (tabId: PanelTab) => {
      const tab = tabs.find(t => t.id === tabId);
      const isDisabled = tab?.disabledWhen?.(selectedNodeId, selectedNodeType) ?? false;
      
      // Mark that user manually clicked a tab
      userClickedTab.current = true;
      
      // Explorer is ALWAYS accessible - never block it
      if (tabId === 'explorer') {
        setActivePanelTab(tabId);
        if (panelState === 'collapsed') setPanelState('expanded');
        return;
      }
      
      // Only block preview and inspector when no selection
      if (isDisabled && (tabId === 'preview' || tabId === 'inspector')) {
        return;
      }
      
      setActivePanelTab(tabId);
      if (panelState === 'collapsed') setPanelState('expanded');
    },
    [panelState, selectedNodeId, selectedNodeType, setActivePanelTab, setPanelState]
  );

  const handleCollapseToggle = useCallback(() => {
    setPanelState(panelState === 'collapsed' ? 'expanded' : 'collapsed');
  }, [panelState, setPanelState]);

  return (
    <>
      {/* Panel — LEFT side */}
      <AnimatePresence>
        <motion.div
          initial={{ x: -effectiveWidth }}
          animate={{ x: 0 }}
          exit={{ x: -effectiveWidth }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="fixed left-0 top-0 bottom-0 z-40"
          style={{ width: effectiveWidth }}
        >
          <Resizable
            size={{ width: effectiveWidth, height: '100%' }}
            onResizeStart={() => setIsResizing(true)}
            onResizeStop={(_e, _dir, _ref, d) => {
              setIsResizing(false);
              if (panelState === 'expanded') {
                const newWidth = Math.max(280, panelWidth + d.width);
                setPanelWidth(newWidth);
              }
            }}
            minWidth={64}
            maxWidth={3000}
            // Handle on the RIGHT side (since panel is on the left)
            enable={{ right: panelState === 'expanded' }}
            className={cn(
              'bg-slate-950/95 backdrop-blur-xl border-r border-slate-800 flex flex-col shadow-2xl h-full',
              isResizing && 'select-none'
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-3 border-b border-slate-800 h-14 shrink-0">
              {panelState !== 'collapsed' ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-semibold text-slate-100 text-sm truncate">Folderverse</span>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0"
                    onClick={handleCollapseToggle}
                    title="Collapse panel ([)"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                </>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 mx-auto"
                  onClick={() => setPanelState('expanded')}
                  title="Expand panel (])"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              )}
            </div>

            {panelState !== 'collapsed' ? (
              <>
                {/* Tabs */}
                <div className="flex border-b border-slate-800 overflow-x-auto scrollbar-hide shrink-0">
                  {tabs.map((tab: TabConfig) => {
                    const Icon = tab.icon as any;
                    const isDisabled = tab.disabledWhen?.(selectedNodeId, selectedNodeType) ?? false;
                    const isActive = activePanelTab === tab.id;

                    return (
                      <button
                        key={tab.id}
                        onClick={() => handleTabClick(tab.id)}
                        disabled={isDisabled}
                        title={tab.label}
                        className={cn(
                          'flex flex-col items-center gap-1 py-2 px-2 text-[10px] font-medium transition-all relative min-w-[52px] flex-1',
                          isActive
                            ? 'text-indigo-400 bg-indigo-500/10'
                            : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50',
                          isDisabled && 'opacity-30 cursor-not-allowed'
                        )}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="truncate max-w-full">{tab.label}</span>
                        {isActive && (
                          <motion.div
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-hidden min-h-0">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activePanelTab}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.12 }}
                      className="h-full"
                    >
                      {activePanelTab === 'explorer'  && <TreeTab />}
                      {activePanelTab === 'preview'   && <PreviewTab />}
                      {activePanelTab === 'inspector' && <MetadataTab />}
                      {activePanelTab === 'stats'     && <StatsTab />}
                      {activePanelTab === 'settings'  && <SettingsTab />}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </>
            ) : (
              /* Collapsed view — Vertical icon strip */
              <div className="flex flex-col items-center py-3 gap-1">
                {tabs.map(tab => {
                  const Icon = tab.icon as any;
                  const isDisabled = tab.disabledWhen?.(selectedNodeId, selectedNodeType) ?? false;
                  const isActive = activePanelTab === tab.id;

                  return (
                    <button
                      key={tab.id}
                      onClick={() => !isDisabled && handleTabClick(tab.id)}
                      disabled={isDisabled}
                      title={tab.label}
                      className={cn(
                        'p-3 rounded-xl transition-all',
                        isActive
                          ? 'text-indigo-400 bg-indigo-500/20'
                          : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800',
                        isDisabled && 'opacity-30 cursor-not-allowed'
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Resize handle indicator — right edge */}
            {panelState === 'expanded' && (
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-20 bg-slate-700/50 rounded-full cursor-ew-resize hover:bg-indigo-500/50 transition-colors translate-x-1/2" />
            )}
          </Resizable>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
