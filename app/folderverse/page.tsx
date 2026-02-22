'use client';

import dynamic from 'next/dynamic';

// Lazy load client components with SSR disabled to prevent build-time errors
const AppContent = dynamic(() => import('@/app/folderverse/AppContent'), { 
  ssr: false,
  loading: () => <div className="min-h-screen bg-slate-950" />
});

export default function FolderversePage() {
  return <AppContent />;
}
