import type { UpsertResult } from 'mariadb';
import type { DatabaseExecutor, JsonValue, ResearchType } from '../types/database.js';

interface ActivityContext {
  action: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, JsonValue>;
}

interface AdminActivityInput extends ActivityContext {
  actor: { role: 'ADMIN'; id: string; name: string } | { role: 'SUPERADMIN'; name: string };
  targetType: string;
  targetId?: string;
  targetLabel?: string;
  description: string;
}

interface StudentActivityInput extends ActivityContext {
  studentId: string;
  studentName: string;
  researchId?: string;
  researchTitle?: string;
  researchType?: ResearchType;
}

// Services must pass the same transaction executor as the audited mutation and
// explicitly allowlist metadata. Never pass a request body or credentials here.
export const activityModel = {
  async insertAdmin(input: AdminActivityInput, executor: DatabaseExecutor): Promise<string> {
    const result = await executor.query<UpsertResult>(`INSERT INTO admin_activity_logs
      (admin_id, actor_role, admin_name, action, target_type, target_id, target_label, description, metadata, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.actor.role === 'ADMIN' ? input.actor.id : null, input.actor.role, input.actor.name, input.action,
      input.targetType, input.targetId ?? null, input.targetLabel ?? null, input.description,
      input.metadata ? JSON.stringify(input.metadata) : null, input.ipAddress ?? null, input.userAgent ?? null]);
    return String(result.insertId);
  },

  async insertStudent(input: StudentActivityInput, executor: DatabaseExecutor): Promise<string> {
    const result = await executor.query<UpsertResult>(`INSERT INTO student_activity_logs
      (student_id, student_name, action, research_id, research_title, research_type, metadata, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.studentId, input.studentName, input.action, input.researchId ?? null, input.researchTitle ?? null,
      input.researchType ?? null, input.metadata ? JSON.stringify(input.metadata) : null,
      input.ipAddress ?? null, input.userAgent ?? null]);
    return String(result.insertId);
  },
};
