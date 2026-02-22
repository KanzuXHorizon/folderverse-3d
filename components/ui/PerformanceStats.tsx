'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Eye, EyeOff } from 'lucide-react';
import { useGraphStore } from '@/store/useGraphStore';
import { Button } from './button';

export function PerformanceStats() {
  const [isVisible, setIsVisible] = useState(false);
  const [fps, setFps] = useState(60);
  const [frameTime, setFrameTime] = useState(16);
  
  const { nodes, edges, stats } = useGraphStore();
  
  useEffect(() => {
    let lastTime = performance.now();
    let frames = 0;
    let fpsSum = 0;
    
    const measureFPS = () => {
      const now = performance.now();
      const delta = now - lastTime;
      frames++;
      
      if (delta >= 1000) {
        const currentFPS = Math.round((frames * 1000) / delta);
        fpsSum += currentFPS;
        setFps(currentFPS);
        setFrameTime(Math.round(delta / frames * 10) / 10);
        frames = 0;
        lastTime = now;
      }
      
      requestAnimationFrame(measureFPS);
    };
    
    const rafId = requestAnimationFrame(measureFPS);
    return () => cancelAnimationFrame(rafId);
  }, []);
  
  const visibleNodes = Array.from(nodes.values()).filter(n => n.isVisible).length;
  
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsVisible(!isVisible)}
        className="fixed bottom-4 right-4 z-50 bg-slate-900/80 backdrop-blur border border-slate-700 hover:bg-slate-800 rounded-xl"
        title="Performance Stats"
      >
        <Activity className="w-5 h-5" />
      </Button>
      
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-16 right-4 z-50 bg-slate-900/95 backdrop-blur-xl border border-slate-700 rounded-2xl p-4 shadow-2xl min-w-[240px]"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" />
                Performance
              </h3>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setIsVisible(false)}
              >
                <EyeOff className="w-3 h-3" />
              </Button>
            </div>
            
            <div className="space-y-2 text-xs">
              <StatRow 
                label="FPS" 
                value={fps.toString()} 
                color={fps >= 55 ? 'green' : fps >= 30 ? 'yellow' : 'red'}
              />
              <StatRow 
                label="Frame Time" 
                value={`${frameTime}ms`} 
                color={frameTime <= 20 ? 'green' : frameTime <= 35 ? 'yellow' : 'red'}
              />
              <div className="border-t border-slate-800 my-2" />
              <StatRow label="Total Nodes" value={nodes.size.toLocaleString()} />
              <StatRow label="Visible Nodes" value={visibleNodes.toLocaleString()} />
              <StatRow label="Edges" value={edges.size.toLocaleString()} />
              <div className="border-t border-slate-800 my-2" />
              <StatRow label="Total Files" value={stats.totalFiles.toLocaleString()} />
              <StatRow label="Total Folders" value={stats.totalFolders.toLocaleString()} />
              <StatRow label="Max Depth" value={stats.maxDepth.toString()} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function StatRow({ 
  label, 
  value, 
  color 
}: { 
  label: string; 
  value: string; 
  color?: 'green' | 'yellow' | 'red' 
}) {
  const colorClasses = {
    green: 'text-green-400',
    yellow: 'text-yellow-400',
    red: 'text-red-400',
  };
  
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-400">{label}</span>
      <span className={`font-mono font-semibold ${color ? colorClasses[color] : 'text-slate-200'}`}>
        {value}
      </span>
    </div>
  );
}
