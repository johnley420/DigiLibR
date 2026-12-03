import ErrorPage from '../pages/shared/ErrorPage';

export function RouteErrorBoundary() {
  return <ErrorPage code="500" message="This page could not be loaded. Reload the page to try again." onRetry={() => window.location.reload()} />;
}
