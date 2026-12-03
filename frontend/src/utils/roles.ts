import type { Role } from '../types/auth';

export const roleLabels: Record<Role, string> = {
  student: 'Student',
  admin: 'Admin',
  superadmin: 'Super Admin',
};

export const roles: Role[] = ['student', 'admin', 'superadmin'];

export function isRole(value: string | undefined): value is Role {
  return roles.includes(value as Role);
}
