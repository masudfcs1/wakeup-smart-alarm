import type { AdminRole } from '@/types/models';

export type AdminPermission =
  | 'view_analytics'
  | 'manage_users'
  | 'manage_billing'
  | 'manage_content'
  | 'manage_tickets'
  | 'manage_flags'
  | 'send_broadcast'
  | 'view_audit';

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  SUPER_ADMIN: [
    'view_analytics', 'manage_users', 'manage_billing', 'manage_content',
    'manage_tickets', 'manage_flags', 'send_broadcast', 'view_audit',
  ],
  ADMIN: [
    'view_analytics', 'manage_users', 'manage_content',
    'manage_tickets', 'manage_flags', 'send_broadcast', 'view_audit',
  ],
  SUPPORT: ['view_analytics', 'manage_tickets'],
  CONTENT_MANAGER: ['view_analytics', 'manage_content', 'send_broadcast'],
  ANALYST: ['view_analytics', 'view_audit'],
};

export const ADMIN_ROLES: { role: AdminRole; label: string; color: string; summary: string }[] = [
  { role: 'SUPER_ADMIN', label: 'Super Admin', color: '#24CF6C', summary: 'Full access incl. billing & role controls' },
  { role: 'ADMIN', label: 'Admin', color: '#41B8F5', summary: 'Users, flags, content, tickets, broadcasts' },
  { role: 'SUPPORT', label: 'Support', color: '#F59E0B', summary: 'Analytics view & support ticket resolution' },
  { role: 'CONTENT_MANAGER', label: 'Content', color: '#A78BFA', summary: 'Sound library, banners, broadcasts' },
  { role: 'ANALYST', label: 'Analyst', color: '#10B981', summary: 'Read-only metrics & audit logs' },
];

export function hasAdminPermission(role: AdminRole, permission: AdminPermission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
