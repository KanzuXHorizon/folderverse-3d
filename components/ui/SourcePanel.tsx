'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Folder, Github, Upload, HardDrive, AlertCircle, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGraphStore } from '@/store/useGraphStore';
import { LocalFileSystemAdapter } from '@/engine/data/adapters/localAdapter';
import { GitHubAdapter, parseGitHubError } from '@/engine/data/adapters/githubAdapter';
import { FileSystemIndexer } from '@/engine/data/indexer';

type ImportState = 'idle' | 'parsing' | 'downloading' | 'extracting' | 'indexing' | 'error' | 'success';

export function SourcePanel() {
  const [activeTab, setActiveTab] = useState<'local' | 'github'>('local');
  const [githubUrl, setGithubUrl] = useState('');
  const [importState, setImportState] = useState<ImportState>('idle');
  const [error, setErrorState] = useState<{ title: string; message: string; suggestion: string } | null>(null);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { 
    setLoading, 
    setError: setStoreError, 
    setGraph, 
    setSource, 
    fitView,
    setFileAdapter,
  } = useGraphStore();

  const handleSelectFolder = async () => {
    setLoading(true, 0, 'Opening folder picker...');
    
    try {
      const adapter = new LocalFileSystemAdapter();
      const root = await adapter.select();
      
      if (!root) {
        setLoading(false);
        return;
      }
      
      setLoading(true, 10, 'Indexing files...');
      
      const indexer = new FileSystemIndexer({
        maxDepth: 4,
        respectGitignore: true,
        excludePatterns: [],
        renderFiles: false,
        onProgress: (p, message) => {
          setLoading(true, 10 + p * 0.8, message);
        },
      });
      
      const indexed = await indexer.index(root);
      
      setGraph(indexed.nodes, indexed.edges, indexed.rootId);
      setSource('local');
      setFileAdapter(adapter);
      
      setLoading(false);
      setTimeout(() => fitView(), 100);
    } catch (error) {
      console.error('Failed to select folder:', error);
      setStoreError(error instanceof Error ? error.message : 'Failed to open folder');
      setLoading(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setLoading(true, 0, 'Processing files...');
    
    try {
      const adapter = new LocalFileSystemAdapter();
      const root = await adapter.processWebkitFiles(files);
      
      setLoading(true, 50, 'Indexing files...');
      
      const indexer = new FileSystemIndexer({
        maxDepth: 4,
        respectGitignore: true,
        excludePatterns: [],
        renderFiles: false,
      });
      
      const indexed = await indexer.index(root);
      
      setGraph(indexed.nodes, indexed.edges, indexed.rootId);
      setSource('local');
      setFileAdapter(adapter);
      setLoading(false);
      
      setTimeout(() => fitView(), 100);
    } catch (error) {
      console.error('Failed to process files:', error);
      setStoreError(error instanceof Error ? error.message : 'Failed to process files');
      setLoading(false);
    }
  };

  const handleGitHubImport = async () => {
    if (!githubUrl.trim()) return;
    
    setImportState('parsing');
    setErrorState(null);
    setProgress(0);
    
    try {
      const adapter = new GitHubAdapter();
      
      // Validate URL first
      const info = GitHubAdapter.parseUrl(githubUrl);
      if (!info) {
        throw new Error('Invalid GitHub URL. Format: https://github.com/owner/repo');
      }
      
      setImportState('downloading');
      setProgress(10);
      
      const root = await adapter.downloadRepo(githubUrl);
      
      setImportState('indexing');
      setProgress(60);
      
      const indexer = new FileSystemIndexer({
        maxDepth: 10,
        respectGitignore: true,
        excludePatterns: [],
        renderFiles: false,
        onProgress: (p) => {
          setProgress(60 + p * 0.35);
        },
      });
      
      const indexed = await indexer.index(root);
      
      setProgress(95);
      setGraph(indexed.nodes, indexed.edges, indexed.rootId);
      setSource('git');
      setFileAdapter(adapter);
      
      setImportState('success');
      setTimeout(() => {
        fitView();
        setImportState('idle');
      }, 500);
    } catch (err) {
      const errorInfo = parseGitHubError(err instanceof Error ? err : new Error('Unknown error'));
      setErrorState(errorInfo);
      setImportState('error');
    }
  };

  const isLoading = importState !== 'idle' && importState !== 'error' && importState !== 'success';

  return (
    <div className="w-full">
      {/* Tabs */}
      <div className="flex p-1 bg-slate-800/50 rounded-xl mb-6">
        <button
          onClick={() => { setActiveTab('local'); setImportState('idle'); setErrorState(null); }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all",
            activeTab === 'local'
              ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/25"
              : "text-slate-400 hover:text-slate-200"
          )}
        >
          <HardDrive className="w-4 h-4" />
          Local Folder
        </button>
        <button
          onClick={() => { setActiveTab('github'); setImportState('idle'); setErrorState(null); }}
          className={cn(
            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all",
            activeTab === 'github'
              ? "bg-purple-500 text-white shadow-lg shadow-purple-500/25"
              : "text-slate-400 hover:text-slate-200"
          )}
        >
          <Github className="w-4 h-4" />
          GitHub Repo
        </button>
      </div>
      
      {/* Local Tab */}
      <AnimatePresence mode="wait">
        {activeTab === 'local' && (
          <motion.div 
            key="local"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <div className="p-6 bg-slate-800/30 rounded-2xl border border-slate-700/50 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-indigo-500/20 flex items-center justify-center">
                <Folder className="w-8 h-8 text-indigo-400" />
              </div>
              <p className="text-slate-300 mb-6">
                Select a folder from your computer to visualize its structure in 3D
              </p>
              
              <Button
                onClick={handleSelectFolder}
                className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl h-12 text-base shadow-lg shadow-indigo-500/25"
                size="lg"
              >
                <Upload className="w-5 h-5 mr-2" />
                Select Folder
              </Button>
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              {...{ webkitdirectory: '' }}
              {...{ directory: '' }}
              multiple
              className="hidden"
              onChange={handleFileInputChange}
            />
            
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full text-xs text-slate-500 hover:text-slate-300 underline text-center py-2"
            >
              Use legacy file picker
            </button>
          </motion.div>
        )}

        {/* GitHub Tab */}
        {activeTab === 'github' && (
          <motion.div 
            key="github"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Error State */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-4 bg-red-950/30 border border-red-900/50 rounded-xl"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="text-sm font-medium text-red-300">{error.title}</h4>
                      <p className="text-xs text-red-400/80 mt-1">{error.message}</p>
                      <p className="text-xs text-slate-500 mt-2">{error.suggestion}</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Success State */}
            <AnimatePresence>
              {importState === 'success' && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="p-4 bg-green-950/30 border border-green-900/50 rounded-xl flex items-center gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <Check className="w-4 h-4 text-green-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-green-300">Import Successful</h4>
                    <p className="text-xs text-green-400/80">Repository loaded and indexed</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className={cn(
              "p-6 bg-slate-800/30 rounded-2xl border transition-colors",
              isLoading ? "border-purple-500/30" : "border-slate-700/50"
            )}>
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-purple-500/20 flex items-center justify-center">
                <Github className="w-8 h-8 text-purple-400" />
              </div>
              <p className="text-slate-300 mb-4 text-center text-sm">
                Enter a GitHub repository URL to import
              </p>
              
              <Input
                placeholder="https://github.com/owner/repo"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                disabled={isLoading}
                className="mb-3 bg-slate-800/50 border-slate-700 rounded-xl h-11"
              />
              
              <p className="text-xs text-slate-500 mb-4 text-center">
                Optional: add <code className="bg-slate-800 px-1 rounded">/tree/branch</code> for specific branch
              </p>
              
              <Button
                onClick={handleGitHubImport}
                disabled={!githubUrl.trim() || isLoading}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white rounded-xl h-11 text-base shadow-lg shadow-purple-500/25"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {importState === 'downloading' && 'Downloading...'}
                    {importState === 'extracting' && 'Extracting...'}
                    {importState === 'indexing' && 'Indexing...'}
                    {!['downloading', 'extracting', 'indexing'].includes(importState) && 'Processing...'}
                  </>
                ) : (
                  <>
                    <Github className="w-4 h-4 mr-2" />
                    Import Repository
                  </>
                )}
              </Button>

              {/* Progress bar */}
              {isLoading && (
                <div className="mt-4">
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2 text-center">
                    {progress.toFixed(0)}% complete
                  </p>
                </div>
              )}
            </div>

            <div className="text-xs text-slate-600 text-center">
              Downloads zip from codeload.github.com • Extracted locally in browser
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
