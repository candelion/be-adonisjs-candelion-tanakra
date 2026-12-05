import type { I18n } from '@adonisjs/i18n'

export type SupportedLocale = 'en' | 'id'

/**
 * Satu pengguna memiliki tepat satu peran.
 */
export type UserRole = 'admin' | 'acquisition_team' | 'surveyor' | 'legal' | 'executive'

export const USER_ROLES: UserRole[] = [
  'admin',
  'acquisition_team',
  'surveyor',
  'legal',
  'executive',
]

/**
 * Modul yang hak aksesnya diatur per peran.
 */
export type PermissionModule =
  | 'dashboard'
  | 'projects'
  | 'lands'
  | 'documents'
  | 'legal'
  | 'surveys'
  | 'valuations'
  | 'negotiations'
  | 'payments'
  | 'issues'
  | 'instructions'
  | 'reports'
  | 'users'
  | 'roles'
  | 'audit_logs'

export type PermissionAction = 'view' | 'create' | 'update' | 'delete' | 'approve'

export const PERMISSION_MODULES: PermissionModule[] = [
  'dashboard',
  'projects',
  'lands',
  'documents',
  'legal',
  'surveys',
  'valuations',
  'negotiations',
  'payments',
  'issues',
  'instructions',
  'reports',
  'users',
  'roles',
  'audit_logs',
]

export const PERMISSION_ACTIONS: PermissionAction[] = [
  'view',
  'create',
  'update',
  'delete',
  'approve',
]

/**
 * Matriks hak akses bawaan per peran. Admin selalu mendapat semua hak.
 */
export const DEFAULT_ROLE_PERMISSIONS: Record<Exclude<UserRole, 'admin'>, string[]> = {
  acquisition_team: [
    'dashboard:view',
    'projects:view',
    'projects:create',
    'projects:update',
    'projects:delete',
    'lands:view',
    'lands:create',
    'lands:update',
    'lands:delete',
    'documents:view',
    'legal:view',
    'surveys:view',
    'surveys:create',
    'surveys:update',
    'surveys:delete',
    'valuations:view',
    'valuations:create',
    'valuations:update',
    'valuations:delete',
    'negotiations:view',
    'negotiations:create',
    'negotiations:update',
    'negotiations:delete',
    'payments:view',
    'payments:create',
    'payments:update',
    'payments:delete',
    'issues:view',
    'issues:create',
    'issues:update',
    'issues:delete',
    'instructions:view',
    'instructions:update',
    'reports:view',
  ],
  surveyor: [
    'projects:view',
    'lands:view',
    'lands:update',
    'surveys:view',
    'surveys:create',
    'surveys:update',
    'instructions:view',
    'instructions:update',
  ],
  legal: [
    'projects:view',
    'lands:view',
    'documents:view',
    'documents:create',
    'documents:update',
    'documents:delete',
    'legal:view',
    'legal:create',
    'legal:update',
    'legal:delete',
    'surveys:view',
    'instructions:view',
    'instructions:update',
    'valuations:view',
    'negotiations:view',
    'reports:view',
  ],
  executive: [
    'dashboard:view',
    'projects:view',
    'lands:view',
    'documents:view',
    'legal:view',
    'surveys:view',
    'valuations:view',
    'valuations:approve',
    'negotiations:view',
    'negotiations:approve',
    'payments:view',
    'payments:approve',
    'issues:view',
    'instructions:view',
    'instructions:create',
    'instructions:update',
    'reports:view',
  ],
}

export type NotificationType =
  'ews_alert' | 'issue_assigned' | 'instruction_received' | 'document_expiry' | 'system'

export interface BilingualText {
  en: string
  id: string
}

declare module '@adonisjs/core/http' {
  interface HttpContext {
    i18n: I18n
    locale: SupportedLocale
  }
}
