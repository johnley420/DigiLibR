export const dataTables = [
  'admins', 'students', 'research', 'research_members',
  'research_views', 'research_downloads', 'student_search_history',
  'student_activity_logs', 'admin_activity_logs',
  'auth_sessions', 'auth_challenges', 'email_announcements', 'email_logs',
] as const;

export const appendOnlyTables = new Set<string>([
  'research_views', 'research_downloads', 'student_search_history',
  'student_activity_logs', 'admin_activity_logs',
]);

export const requiredTables = ['schema_migrations', ...dataTables];
