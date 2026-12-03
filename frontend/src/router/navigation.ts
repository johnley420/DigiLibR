import { Archive, BookOpen, ChartNoAxesCombined, FileClock, GraduationCap, History, LayoutDashboard, Library, Megaphone, ShieldCheck, Upload, UserCircle, UserPlus, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Role } from '../types/auth';

export interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  description: string;
  phase: number;
}

const dashboard: NavigationItem = { label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard, description: 'An overview of your research community.', phase: 12 };
const students: NavigationItem = { label: 'Students', path: 'students', icon: GraduationCap, description: 'Create and manage student accounts, grade levels, and account status.', phase: 8 };
const profile: NavigationItem = { label: 'Profile', path: 'profile', icon: UserCircle, description: 'Your account information and profile details.', phase: 3 };

export const navigation: Record<Role, NavigationItem[]> = {
  student: [
    dashboard,
    { label: 'Select Research', path: 'research', icon: BookOpen, description: 'Discover qualitative and quantitative research from your school community.', phase: 5 },
    { label: 'Search History', path: 'history', icon: History, description: 'Return to the research you searched for, viewed, and downloaded.', phase: 5 },
    profile,
  ],
  admin: [
    dashboard,
    { label: 'Upload Research', path: 'research/upload', icon: Upload, description: 'Add a PDF, research information, and its student researchers to the repository.', phase: 7 },
    { label: 'Research Library', path: 'research', icon: Library, description: 'Organize, review, and maintain the school research collection.', phase: 7 },
    { label: 'Archived Research', path: 'research/archived', icon: Archive, description: 'Review archived documents and restore research to the active collection.', phase: 7 },
    students,
    { label: 'Student Logs', path: 'student-logs', icon: FileClock, description: 'Understand how students discover and engage with research.', phase: 8 },
    profile,
  ],
  superadmin: [
    dashboard,
    { label: 'Admin Management', path: 'admins', icon: ShieldCheck, description: 'Manage administrator profiles and account access.', phase: 9 },
    { label: 'Create Admin', path: 'admins/create', icon: UserPlus, description: 'Create an administrator account with an initial securely hashed password.', phase: 9 },
    students,
    { label: 'Research Overview', path: 'research', icon: ChartNoAxesCombined, description: 'Monitor research uploads, ownership, views, and downloads across the repository.', phase: 9 },
    { label: 'Admin Activity Logs', path: 'admin-logs', icon: Users, description: 'Review administrative actions and maintain institutional accountability.', phase: 10 },
    { label: 'Announcements', path: 'announcements', icon: Megaphone, description: 'Compose and send email announcements to your administrators.', phase: 11 },
    profile,
  ],
};
