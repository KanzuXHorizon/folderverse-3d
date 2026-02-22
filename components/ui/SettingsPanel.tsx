'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, X, Plus, Trash2, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { useGraphStore } from '@/store/useGraphStore';
import { INDEXER_CONFIG } from '@/constants';
import { Resizable } from 're-resizable';

export function SettingsPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [width, setWidth] = useState(320);
  const [newPattern, setNewPattern] = useState('');
  const [activeSection, setActiveSection] = useState<string | null>(null);
  
  const { 
    settings, 
    updateSettings, 
    setMaxDepth, 
    addExcludePattern, 
    removeExcludePattern,
    nodes,
  } = useGraphStore();

  const handleAddPattern = () => {
    if (newPattern.trim()) {
      addExcludePattern(newPattern.trim());
      setNewPattern('');
    }
  };

  const visibleNodeCount = Array.from(nodes.values()).filter(n => n.isVisible).length;
  const totalNodeCount = nodes.size;

  return (
    <>
      {/* Toggle Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed left-4 top-20 z-50"
          >
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(true)}
              className="bg-slate-900/80 backdrop-blur border border-slate-700 hover:bg-slate-800 hover:border-indigo-500/50 transition-all shadow-lg"
            >
              <Settings className="w-5 h-5" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: -400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -400, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed left-0 top-16 bottom-0 z-50"
          >
            <Resizable
              size={{ width, height: '100%' }}
              onResizeStop={(e, direction, ref, d) => {
                setWidth(width + d.width);
              }}
              minWidth={280}
              maxWidth={450}
              enable={{ right: true }}
              className="bg-slate-900/95 backdrop-blur-xl border-r border-slate-800 flex flex-col shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                    <Settings className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-100">Settings</h2>
                    <p className="text-xs text-slate-500">Customize your view</p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setIsOpen(false)}
                  className="hover:bg-slate-800 rounded-xl"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* Stats Card */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="p-4 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-2xl border border-indigo-500/20"
                >
                  <div className="text-sm text-slate-400 mb-1">Visible Nodes</div>
                  <div className="text-3xl font-bold text-white">
                    {visibleNodeCount.toLocaleString()}
                    <span className="text-lg text-slate-500 font-normal"> / {totalNodeCount.toLocaleString()}</span>
                  </div>
                  <div className="mt-2 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(visibleNodeCount / Math.max(totalNodeCount, 1)) * 100}%` }}
                      transition={{ delay: 0.3, duration: 0.5 }}
                      className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                    />
                  </div>
                </motion.div>

                {/* Max Depth */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-300">Max Depth</label>
                    <span className="text-sm font-mono text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-lg">{settings.maxDepth}</span>
                  </div>
                  <Slider
                    value={[settings.maxDepth]}
                    onValueChange={([value]) => setMaxDepth(value)}
                    min={1}
                    max={INDEXER_CONFIG.MAX_MAX_DEPTH}
                    step={1}
                    className="py-2"
                  />
                </motion.div>

                {/* Toggles */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="space-y-3"
                >
                  <ToggleItem
                    label="Respect .gitignore"
                    description="Ignore files from .gitignore"
                    checked={settings.respectGitignore}
                    onChange={(checked) => updateSettings({ respectGitignore: checked })}
                  />
                  <ToggleItem
                    label="Performance Mode"
                    description="Optimize for large directories"
                    checked={settings.performanceMode}
                    onChange={() => updateSettings({ performanceMode: !settings.performanceMode })}
                  />
                  <ToggleItem
                    label="Focus Mode"
                    description="Dim unrelated nodes"
                    checked={settings.focusMode}
                    onChange={(checked) => updateSettings({ focusMode: checked })}
                  />
                </motion.div>

                {/* Label Settings */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                  className="space-y-2"
                >
                  <label className="text-sm font-medium text-slate-300">Show Labels</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['all', 'folders', 'focused'] as const).map((option) => (
                      <button
                        key={option}
                        onClick={() => updateSettings({ showLabels: option })}
                        className={cn(
                          "px-3 py-2 rounded-xl text-xs font-medium transition-all capitalize",
                          settings.showLabels === option
                            ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/25"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </motion.div>

                {/* Exclude Patterns */}
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="space-y-3"
                >
                  <label className="text-sm font-medium text-slate-300">Exclude Patterns</label>
                  
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., *.log"
                      value={newPattern}
                      onChange={(e) => setNewPattern(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddPattern()}
                      className="flex-1 bg-slate-800/50 border-slate-700 rounded-xl focus:ring-indigo-500"
                    />
                    <Button size="icon" variant="secondary" onClick={handleAddPattern} className="rounded-xl">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {settings.excludePatterns.map((pattern) => (
                      <motion.div
                        key={pattern}
                        initial={{ x: -20, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="flex items-center justify-between px-3 py-2 bg-slate-800/30 rounded-xl text-sm group hover:bg-slate-800/50 transition-colors"
                      >
                        <code className="text-slate-300 font-mono text-xs">{pattern}</code>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeExcludePattern(pattern)}
                        >
                          <Trash2 className="w-3 h-3 text-slate-400" />
                        </Button>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </div>

              {/* Resize handle */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-20 bg-slate-700/50 rounded-full cursor-ew-resize hover:bg-indigo-500/50 transition-colors" />
            </Resizable>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function ToggleItem({ 
  label, 
  description, 
  checked, 
  onChange 
}: { 
  label: string; 
  description: string; 
  checked: boolean; 
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between p-3 bg-slate-800/30 rounded-xl hover:bg-slate-800/50 transition-colors">
      <div>
        <div className="text-sm font-medium text-slate-300">{label}</div>
        <div className="text-xs text-slate-500">{description}</div>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
      />
    </div>
  );
}
