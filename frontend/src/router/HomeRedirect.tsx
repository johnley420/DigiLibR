import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { PageLoading } from '../components/ui/LoadingSkeleton';
import ErrorPage from '../pages/shared/ErrorPage';

export function HomeRedirect() {
  const { status, user, error, refresh } = useAuth();
  if (status === 'loading') return <PageLoading />;
  if (status === 'error') return <ErrorPage code="500" message={error ?? undefined} onRetry={refresh} />;
  return <Navigate to={user ? `/${user.role}/dashboard` : '/student/login'} replace />;
}
