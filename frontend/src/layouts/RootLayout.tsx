import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from '../contexts/AuthProvider';
import { PageLoading } from '../components/ui/LoadingSkeleton';

export function RootLayout() {
  return <AuthProvider><Suspense fallback={<PageLoading />}><Outlet /></Suspense><Toaster position="top-right" richColors closeButton toastOptions={{ className: 'repository-toast' }} /></AuthProvider>;
}
