'use client';

import { motion } from 'framer-motion';
import { useGraphStore } from '@/store/useGraphStore';

export function LoadingOverlay() {
  const { isLoading, loadingProgress, loadingMessage } = useGraphStore();
  
  if (!isLoading) return null;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[100] flex items-center justify-center"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="bg-slate-900/80 border border-slate-800 rounded-3xl p-10 max-w-md w-full mx-4 shadow-2xl"
      >
        <div className="flex flex-col items-center">
          {/* Animated Logo */}
          <div className="relative mb-8">
            <motion.div
              animate={{ 
                rotate: 360,
                scale: [1, 1.1, 1]
              }}
              transition={{ 
                rotate: { duration: 3, repeat: Infinity, ease: "linear" },
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" }
              }}
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-xl shadow-indigo-500/30"
            >
              <span className="text-4xl">🌌</span>
            </motion.div>
            
            {/* Orbiting dots */}
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0"
            >
              <div className="absolute -top-2 left-1/2 w-3 h-3 bg-indigo-400 rounded-full shadow-lg" />
            </motion.div>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0"
            >
              <div className="absolute -bottom-2 left-1/2 w-2 h-2 bg-purple-400 rounded-full shadow-lg" />
            </motion.div>
          </div>

          {/* Message */}
          <motion.h3 
            key={loadingMessage}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xl font-semibold text-white mb-2"
          >
            {loadingMessage || 'Loading...'}
          </motion.h3>
          
          <p className="text-sm text-slate-400 mb-6">
            Please wait while we prepare your visualization
          </p>

          {/* Progress Bar */}
          <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${loadingProgress}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-full relative"
            >
              <motion.div
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />
            </motion.div>
          </div>
          
          {/* Percentage */}
          <motion.p 
            key={loadingProgress}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
            className="mt-3 text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400"
          >
            {Math.round(loadingProgress)}%
          </motion.p>
        </div>
      </motion.div>
    </motion.div>
  );
}
