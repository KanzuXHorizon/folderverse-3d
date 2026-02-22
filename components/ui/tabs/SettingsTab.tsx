'use client';

import { motion } from 'framer-motion';
import { 
  SlidersHorizontal, 
  Eye, 
  Zap, 
  GitBranch,
  Maximize2,
  Grid3X3,
  Folder,
  FileText,
  Layers,
  Monitor,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { useGraphStore } from '@/store/useGraphStore';
import { INDEXER_CONFIG, LAYOUT_CONFIG, DEFAULT_EXCLUDE_PATTERNS } from '@/constants';

export function SettingsTab() {
  const { 
    settings, 
    updateSettings, 
    setMaxDepth,
    nodes,
    fitView,
    expandAll,
    collapseAll,
    isLayoutComputing,
    toggleFocusRouteMode,
    toggleHideOthers,
    reapplyLayout,
  } = useGraphStore();

  const visibleNodeCount = Array.from(nodes.values()).filter(n => n.isVisible).length;
  const totalNodeCount = nodes.size;
  
  const handleAlgorithmChange = (algo: typeof settings.layoutAlgorithm) => {
    updateSettings({ layoutAlgorithm: algo });
    // Re-apply layout after a short delay to ensure state is updated
    setTimeout(() => reapplyLayout(), 50);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <SlidersHorizontal className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100">Settings</h3>
            <p className="text-xs text-slate-500">Customize your view</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Stats Card */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="p-4 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-2xl border border-indigo-500/20"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-400">Visible Nodes</span>
            <span className="text-2xl font-bold text-white">
              {visibleNodeCount}
              <span className="text-sm text-slate-500 font-normal">/{totalNodeCount}</span>
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(visibleNodeCount / Math.max(totalNodeCount, 1)) * 100}%` }}
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
            />
          </div>
        </motion.div>

        {/* Scope Control - Files vs Folders */}
        <Section icon={Layers} title="Scope" delay={0.05}>
          <div className="space-y-4">
            <ToggleItem
              label="Render Files"
              description="Show file nodes in addition to folders"
              checked={settings.renderFiles}
              onChange={(checked) => updateSettings({ renderFiles: checked })}
            />
            
            {settings.renderFiles && (
              <div className="pl-4 border-l-2 border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">File Visibility</span>
                </div>
                <div className="flex gap-2">
                  {(['on-demand', 'always'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => updateSettings({ fileVisibilityMode: mode })}
                      className={cn(
                        "flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all",
                        settings.fileVisibilityMode === mode
                          ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                          : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                      )}
                    >
                      {mode === 'on-demand' ? 'On Demand' : 'Always'}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500">
                  {settings.fileVisibilityMode === 'on-demand' 
                    ? "Files only appear when parent folder is focused"
                    : "Files visible based on depth setting"}
                </p>
              </div>
            )}
          </div>
        </Section>

        {/* Depth Control */}
        <Section icon={Maximize2} title="Depth Control" delay={0.1}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm text-slate-300">Max Depth</label>
              <span className="text-sm font-mono text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded">
                {settings.maxDepth}
              </span>
            </div>
            <Slider
              value={[settings.maxDepth]}
              onValueChange={([value]) => setMaxDepth(value)}
              min={1}
              max={INDEXER_CONFIG.MAX_MAX_DEPTH}
              step={1}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={expandAll}
                className="flex-1 h-8 text-xs"
              >
                Expand All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={collapseAll}
                className="flex-1 h-8 text-xs"
              >
                Collapse All
              </Button>
            </div>
          </div>
        </Section>

        {/* Display Options */}
        <Section icon={Eye} title="Display Options" delay={0.15}>
          <div className="space-y-3">
            <ToggleItem
              label="Show Labels"
              description="Display node names in 3D view"
              checked={settings.showLabels !== 'focused'}
              onChange={(checked) => updateSettings({ showLabels: checked ? 'folders' : 'focused' })}
            />
            <ToggleItem
              label="Performance Mode"
              description="Reduce effects for large directories"
              checked={settings.performanceMode}
              onChange={() => updateSettings({ performanceMode: !settings.performanceMode })}
            />
            <ToggleItem
              label="Focus Mode"
              description="Dim unrelated nodes when focusing"
              checked={settings.focusMode}
              onChange={(checked) => updateSettings({ focusMode: checked })}
            />
            
            {/* Focus Route Settings */}
            <div className="pt-3 border-t border-slate-700/50 mt-3">
              <ToggleItem
                label="Focus Route Mode"
                description="Highlight path from root to selected"
                checked={settings.focusRouteMode}
                onChange={() => toggleFocusRouteMode()}
              />
              {settings.focusRouteMode && (
                <div className="pl-4 border-l-2 border-slate-700 mt-2 space-y-3">
                  <ToggleItem
                    label="Hide Others"
                    description="Completely hide non-route nodes"
                    checked={settings.hideOthers}
                    onChange={() => toggleHideOthers()}
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">Dim Opacity</span>
                    <span className="text-xs font-mono text-slate-300">
                      {Math.round((settings.dimAlpha || 0.22) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.5"
                    step="0.05"
                    value={settings.dimAlpha || 0.22}
                    onChange={(e) => updateSettings({ dimAlpha: parseFloat(e.target.value) })}
                    className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              )}
            </div>
            <ToggleItem
              label="Presentation Mode"
              description="Clean background for presentations"
              checked={settings.presentationMode}
              onChange={(checked) => updateSettings({ presentationMode: checked })}
            />
          </div>
        </Section>

        {/* Layout Algorithm */}
        <Section icon={Grid3X3} title="Layout Algorithm" delay={0.175}>
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-400">Algorithm</span>
              <span className="text-xs text-slate-500 capitalize">{settings.layoutAlgorithm}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['hierarchical', 'layered', 'radial', 'tree', 'circular', 'force'] as const).map((algo) => (
                <button
                  key={algo}
                  onClick={() => handleAlgorithmChange(algo)}
                  className={cn(
                    "py-2 px-3 rounded-lg text-xs font-medium transition-all capitalize",
                    settings.layoutAlgorithm === algo
                      ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                      : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                  )}
                >
                  {algo}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500">
              {settings.layoutAlgorithm === 'hierarchical' && "Depth-based with collision avoidance"}
              {settings.layoutAlgorithm === 'layered' && "Each depth is a separate horizontal layer"}
              {settings.layoutAlgorithm === 'radial' && "Circular arrangement from center"}
              {settings.layoutAlgorithm === 'tree' && "Traditional tree structure"}
              {settings.layoutAlgorithm === 'circular' && "Nodes in circles by depth"}
              {settings.layoutAlgorithm === 'force' && "Physics-based force simulation"}
            </p>
            
            {/* Layer Visibility Controls (only for layered layout) */}
            {settings.layoutAlgorithm === 'layered' && (
              <div className="pt-3 border-t border-slate-700/50 mt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Layer Visibility</span>
                  <button
                    onClick={() => updateSettings({ visibleDepthRange: null })}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300"
                  >
                    Show All
                  </button>
                </div>
                
                {settings.visibleDepthRange && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">Layer Range</span>
                      <span className="text-slate-300 font-mono">
                        {settings.visibleDepthRange.min} - {settings.visibleDepthRange.max}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          const range = settings.visibleDepthRange;
                          if (range && range.min > 0) {
                            updateSettings({
                              visibleDepthRange: { ...range, min: range.min - 1 }
                            });
                          }
                        }}
                        className="flex-1 py-1.5 px-2 bg-slate-800 hover:bg-slate-700 rounded text-xs"
                      >
                        ← Prev
                      </button>
                      <button
                        onClick={() => {
                          const range = settings.visibleDepthRange;
                          if (range && range.max < settings.maxDepth) {
                            updateSettings({
                              visibleDepthRange: { ...range, max: range.max + 1 }
                            });
                          }
                        }}
                        className="flex-1 py-1.5 px-2 bg-slate-800 hover:bg-slate-700 rounded text-xs"
                      >
                        Next →
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        const range = settings.visibleDepthRange;
                        if (range) {
                          const newMin = Math.min(range.min + 1, range.max);
                          const newMax = Math.max(range.max + 1, settings.maxDepth);
                          updateSettings({
                            visibleDepthRange: { min: newMin, max: newMax }
                          });
                        }
                      }}
                      className="w-full py-1.5 px-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 rounded text-xs"
                    >
                      Expand Range
                    </button>
                  </div>
                )}
                
                {!settings.visibleDepthRange && (
                  <button
                    onClick={() => updateSettings({ visibleDepthRange: { min: 0, max: 2 } })}
                    className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs text-slate-300"
                  >
                    Enable Layer Filter
                  </button>
                )}
                
                <p className="text-[10px] text-slate-500">
                  Filter visible layers to focus on specific depths
                </p>
              </div>
            )}
          </div>
        </Section>

        {/* Filtering */}
        <Section icon={GitBranch} title="Filtering" delay={0.2}>
          <div className="space-y-3">
            <ToggleItem
              label="Respect .gitignore"
              description="Exclude files matching .gitignore patterns"
              checked={settings.respectGitignore}
              onChange={(checked) => updateSettings({ respectGitignore: checked })}
            />
            
            {/* Exclude patterns preview */}
            <div className="mt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-500">Active Excludes</span>
                <span className="text-xs text-slate-600">{settings.excludePatterns.length} patterns</span>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-2 max-h-24 overflow-y-auto">
                <div className="flex flex-wrap gap-1">
                  {settings.excludePatterns.slice(0, 10).map((pattern) => (
                    <span 
                      key={pattern}
                      className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded"
                    >
                      {pattern}
                    </span>
                  ))}
                  {settings.excludePatterns.length > 10 && (
                    <span className="text-[10px] text-slate-500 px-2 py-1">
                      +{settings.excludePatterns.length - 10} more
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* Auto Arrange Button */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.25 }}
        >
          <Button
            onClick={() => fitView()}
            disabled={isLayoutComputing}
            className="w-full h-12 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-medium flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
          >
            {isLayoutComputing ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                >
                  <Sparkles className="w-4 h-4" />
                </motion.div>
                Computing Layout...
              </>
            ) : (
              <>
                <Grid3X3 className="w-4 h-4" />
                Auto Arrange
              </>
            )}
          </Button>
        </motion.div>

        {/* Keyboard hint */}
        <div className="text-center text-xs text-slate-600 pt-2">
          <span className="hidden sm:inline">
            <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-400">[</kbd>
            <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-400 ml-1">]</kbd>
            {' '}to toggle panel
          </span>
        </div>
      </div>
    </div>
  );
}

function Section({ 
  icon, 
  title, 
  children, 
  delay = 0 
}: { 
  icon: React.ElementType; 
  title: string; 
  children: React.ReactNode;
  delay?: number;
}) {
  const Icon = icon as any;
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay }}
      className="space-y-3"
    >
      <div className="flex items-center gap-2 text-slate-400">
        {Icon && <Icon className="w-4 h-4" />}
        <span className="text-xs font-medium uppercase tracking-wider">{title}</span>
      </div>
      <div className="bg-slate-800/30 rounded-xl p-3 space-y-3">
        {children}
      </div>
    </motion.div>
  );
}

function ToggleItem({ 
  label, 
  description, 
  checked, 
  onChange 
}: { 
  label: string; 
  description?: string; 
  checked: boolean; 
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-1">
      <div>
        <div className="text-sm text-slate-300">{label}</div>
        {description && <div className="text-xs text-slate-500">{description}</div>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
