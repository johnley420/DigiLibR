import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RootLayout } from '../layouts/RootLayout';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import ErrorPage from '../pages/shared/ErrorPage';
import { RequireRole } from './RequireRole';
import { RouteErrorBoundary } from './RouteErrorBoundary';
import { HomeRedirect } from './HomeRedirect';
import { navigation } from './navigation';
import { roles } from '../utils/roles';

const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const StudentDashboard = lazy(() => import('../pages/student/DashboardPage'));
const SelectResearchPage = lazy(() => import('../pages/student/SelectResearchPage'));
const ResearchDocumentPage = lazy(() => import('../pages/student/ResearchDocumentPage'));
const ResearchBrowsePage = lazy(() => import('../pages/student/ResearchBrowsePage'));
const SearchHistoryPage = lazy(() => import('../pages/student/SearchHistoryPage'));
const AdminDashboard = lazy(() => import('../pages/admin/DashboardPage'));
const AdminResearchEditPage = lazy(() => import('../pages/admin/ResearchEditPage'));
const AdminResearchListPage = lazy(() => import('../pages/admin/ResearchListPage'));
const AdminResearchUploadPage = lazy(() => import('../pages/admin/ResearchUploadPage'));
const AdminStudentEditPage = lazy(() => import('../pages/admin/StudentEditPage'));
const AdminStudentListPage = lazy(() => import('../pages/admin/StudentListPage'));
const AdminStudentLogsPage = lazy(() => import('../pages/admin/StudentLogsPage'));
const SuperAdminDashboard = lazy(() => import('../pages/superadmin/DashboardPage'));
const SuperAdminAdminEditPage = lazy(() => import('../pages/superadmin/AdminEditPage'));
const SuperAdminAdminListPage = lazy(() => import('../pages/superadmin/AdminListPage'));
const SuperAdminAdminLogsPage = lazy(() => import('../pages/superadmin/AdminLogsPage'));
const SuperAdminAnnouncementsPage = lazy(() => import('../pages/superadmin/AnnouncementsPage'));
const SuperAdminResearchOverviewPage = lazy(() => import('../pages/superadmin/ResearchOverviewPage'));
const SuperAdminStudentEditPage = lazy(() => import('../pages/superadmin/StudentEditPage'));
const SuperAdminStudentListPage = lazy(() => import('../pages/superadmin/StudentListPage'));
const ModulePage = lazy(() => import('../pages/shared/ModulePage'));
const ProfilePage = lazy(() => import('../pages/shared/ProfilePage'));
const PreviewPage = import.meta.env.DEV ? lazy(() => import('../pages/shared/PreviewPage')) : null;

const dashboards = { student: StudentDashboard, admin: AdminDashboard, superadmin: SuperAdminDashboard };

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <HomeRedirect /> },
      ...roles.map((role) => ({ path: `${role}/login`, element: <LoginPage key={role} role={role} /> })),
      ...roles.map((role) => {
        const Dashboard = dashboards[role];
        return {
          path: role,
          element: <RequireRole role={role} />,
          children: [{
            element: <WorkspaceLayout role={role} />,
            children: [
              { index: true, element: <Navigate to="dashboard" replace /> },
              { path: 'dashboard', element: <Dashboard /> },
              ...(role === 'student' ? [
                { path: 'research', element: <SelectResearchPage /> },
                { path: 'research/document/:id', element: <ResearchDocumentPage /> },
                { path: 'research/:type', element: <ResearchBrowsePage /> },
                { path: 'history', element: <SearchHistoryPage /> },
              ] : []),
              ...(role === 'admin' ? [
                { path: 'research', element: <AdminResearchListPage /> },
                { path: 'research/archived', element: <AdminResearchListPage status="ARCHIVED" /> },
                { path: 'research/upload', element: <AdminResearchUploadPage /> },
                { path: 'research/:id/edit', element: <AdminResearchEditPage /> },
                { path: 'students', element: <AdminStudentListPage /> },
                { path: 'students/create', element: <AdminStudentEditPage mode="create" /> },
                { path: 'students/:id/edit', element: <AdminStudentEditPage /> },
                { path: 'student-logs', element: <AdminStudentLogsPage /> },
              ] : []),
              ...(role === 'superadmin' ? [
                { path: 'admins', element: <SuperAdminAdminListPage /> },
                { path: 'admins/create', element: <SuperAdminAdminEditPage mode="create" /> },
                { path: 'admins/:id/edit', element: <SuperAdminAdminEditPage /> },
                { path: 'students', element: <SuperAdminStudentListPage /> },
                { path: 'students/create', element: <SuperAdminStudentEditPage mode="create" /> },
                { path: 'students/:id/edit', element: <SuperAdminStudentEditPage /> },
                { path: 'research', element: <SuperAdminResearchOverviewPage /> },
                { path: 'admin-logs', element: <SuperAdminAdminLogsPage /> },
                { path: 'announcements', element: <SuperAdminAnnouncementsPage /> },
              ] : []),
              ...navigation[role].filter((item) => item.path !== 'dashboard' && !(role === 'student' && ['research', 'history'].includes(item.path)) && !(role === 'admin' && (item.path.startsWith('research') || ['students', 'student-logs'].includes(item.path))) && !(role === 'superadmin' && (item.path.startsWith('admins') || ['students', 'research', 'admin-logs', 'announcements'].includes(item.path)))).map((item) => ({
                path: item.path,
                element: item.path === 'profile' ? <ProfilePage /> : <ModulePage item={item} dashboardPath={`/${role}/dashboard`} />,
              })),
            ],
          }],
        };
      }),
      ...(PreviewPage ? [{ path: 'preview/:role/*', element: <PreviewPage /> }] : []),
      { path: 'unauthorized', element: <ErrorPage code="401" /> },
      { path: 'forbidden', element: <ErrorPage code="403" /> },
      { path: '*', element: <ErrorPage /> },
    ],
  },
]);
