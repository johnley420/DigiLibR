import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { PageLoading } from '../components/ui/LoadingSkeleton';
import ErrorPage from '../pages/shared/ErrorPage';
import type { Role } from '../types/auth';

export function RequireRole({ role }: { role: Role }) {
  const { status, user, error, refresh } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageLoading />;
  if (status === 'error') return <ErrorPage code="500" message={error ?? undefined} onRetry={refresh} />;
  if (!user) return <Navigate to={`/${role}/login`} state={{ from: location.pathname }} replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}/dashboard`} replace />;
  return <Outlet />;
}
