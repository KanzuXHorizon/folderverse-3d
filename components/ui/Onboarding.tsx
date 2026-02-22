'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, ChevronLeft, Folder, Mouse, Keyboard, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

const steps = [
  {
    icon: Sparkles,
    title: 'Welcome to Folderverse',
    description: 'Visualize your file system in beautiful 3D. Navigate through folders, explore structures, and find files with ease.',
    color: 'from-indigo-500 to-purple-600',
  },
  {
    icon: Folder,
    title: 'Browse Your Files',
    description: 'Click on any folder to expand it. Use the Tree View on the left or click nodes directly in the 3D space.',
    color: 'from-purple-500 to-pink-600',
  },
  {
    icon: Mouse,
    title: 'Navigate in 3D',
    description: 'Drag to rotate, scroll to zoom, and click to select. Use the minimap or breadcrumb to track your location.',
    color: 'from-pink-500 to-rose-600',
  },
  {
    icon: Keyboard,
    title: 'Keyboard Shortcuts',
    description: 'Press ⌘/Ctrl+K to search, H for help, and use arrow keys to navigate. Customize your experience in Settings.',
    color: 'from-rose-500 to-orange-600',
  },
];

export function Onboarding() {
  const [isVisible, setIsVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(true);

  useEffect(() => {
    const seen = localStorage.getItem('folderverse:onboarding');
    if (!seen) {
      setHasSeenOnboarding(false);
      setIsVisible(true);
    }
  }, []);

  const handleComplete = () => {
    localStorage.setItem('folderverse:onboarding', 'true');
    setIsVisible(false);
    setHasSeenOnboarding(true);
  };

  const handleSkip = () => {
    handleComplete();
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      handleComplete();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  if (hasSeenOnboarding || !isVisible) return null;

  const step = steps[currentStep];
  const Icon = step.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[9999] flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-lg w-full shadow-2xl relative overflow-hidden"
        >
          {/* Background gradient */}
          <div className={`absolute inset-0 bg-gradient-to-br ${step.color} opacity-5`} />
          
          {/* Close button */}
          <button
            onClick={handleSkip}
            className="absolute top-4 right-4 p-2 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>

          {/* Content */}
          <div className="relative">
            {/* Icon */}
            <motion.div
              key={currentStep}
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 20 }}
              className={`w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-xl`}
            >
              <Icon className="w-10 h-10 text-white" />
            </motion.div>

            {/* Text */}
            <motion.div
              key={`text-${currentStep}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-2xl font-bold text-white text-center mb-3">
                {step.title}
              </h2>
              <p className="text-slate-400 text-center leading-relaxed">
                {step.description}
              </p>
            </motion.div>

            {/* Progress */}
            <div className="flex justify-center gap-2 mt-8">
              {steps.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentStep(index)}
                  className={`h-2 rounded-full transition-all ${
                    index === currentStep
                      ? 'w-8 bg-indigo-500'
                      : 'w-2 bg-slate-700 hover:bg-slate-600'
                  }`}
                />
              ))}
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
              <Button
                variant="ghost"
                onClick={prevStep}
                disabled={currentStep === 0}
                className="gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>

              <Button
                onClick={nextStep}
                className={`bg-gradient-to-r ${step.color} text-white gap-2`}
              >
                {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
