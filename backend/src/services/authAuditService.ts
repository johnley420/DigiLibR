import { activityModel } from '../models/activityModel.js';
import type { AuthenticationContext, SessionUser } from '../types/auth.js';
import type { DatabaseExecutor } from '../types/database.js';

export async function recordSessionActivity(user: SessionUser, action: 'LOGIN' | 'LOGOUT', sessionId: string, context: AuthenticationContext, executor: DatabaseExecutor): Promise<void> {
  if (user.role === 'student') {
    await activityModel.insertStudent({ studentId: user.id, studentName: user.fullName, action: `STUDENT_${action}`, metadata: { sessionId }, ...context }, executor);
  } else {
    await activityModel.insertAdmin({
      actor: user.role === 'admin' ? { role: 'ADMIN', id: user.id, name: user.fullName } : { role: 'SUPERADMIN', name: user.fullName },
      action: `${user.role.toUpperCase()}_${action}`, targetType: 'SESSION', targetId: sessionId,
      description: `${user.role === 'admin' ? 'Admin' : 'Super Admin'} ${action === 'LOGIN' ? 'signed in' : 'signed out'}.`, ...context,
    }, executor);
  }
}
