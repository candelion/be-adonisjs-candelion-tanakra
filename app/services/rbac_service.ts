import db from '@adonisjs/lucid/services/db'
import type { PermissionAction, PermissionModule, UserRole } from '../types/tanakra.js'
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_ACTIONS,
  PERMISSION_MODULES,
} from '../types/tanakra.js'

export interface PermissionEntry {
  module: PermissionModule
  action: PermissionAction
}

/**
 * Membaca dan memelihara peta peran ke hak akses di database.
 */
export default class RbacService {
  /**
   * Mengembalikan daftar hak akses sebuah peran dalam bentuk "module:action".
   */
  async listPermissionsForRole(role: UserRole): Promise<string[]> {
    const rows = await db
      .from('role_permissions as rp')
      .join('permissions as p', 'p.id', 'rp.permission_id')
      .where('rp.role', role)
      .select('p.module as module', 'p.action as action')

    return rows.map((row) => `${row.module}:${row.action}`).sort()
  }

  /**
   * Memeriksa apakah sebuah peran memiliki hak akses tertentu.
   */
  async roleHasPermission(role: UserRole, module: PermissionModule, action: PermissionAction) {
    const row = await db
      .from('role_permissions as rp')
      .join('permissions as p', 'p.id', 'rp.permission_id')
      .where('rp.role', role)
      .where('p.module', module)
      .where('p.action', action)
      .first()

    return Boolean(row)
  }

  /**
   * Menambahkan hak akses yang belum ada di katalog dan memastikan setiap peran
   * setidaknya memiliki hak bawaan. Hak akses yang sudah diubah Admin tidak dihapus.
   */
  async syncDefaultPermissions(): Promise<{ permissions: number; rolePermissions: number }> {
    return db.transaction(async (trx) => {
      const existing = await trx.from('permissions').select('id', 'module', 'action')
      const existingKeys = new Set(existing.map((row) => `${row.module}:${row.action}`))
      const idByKey = new Map<string, string>(
        existing.map((row) => [`${row.module}:${row.action}`, row.id])
      )

      const catalog: PermissionEntry[] = []
      for (const module of PERMISSION_MODULES) {
        for (const action of PERMISSION_ACTIONS) {
          catalog.push({ module, action })
        }
      }

      const missing = catalog.filter(
        (entry) => !existingKeys.has(`${entry.module}:${entry.action}`)
      )

      if (missing.length > 0) {
        await trx
          .table('permissions')
          .insert(missing.map((entry) => ({ module: entry.module, action: entry.action })))
        const refreshed = await trx.from('permissions').select('id', 'module', 'action')
        refreshed.forEach((row) => idByKey.set(`${row.module}:${row.action}`, row.id))
      }

      let rolePermissions = 0

      for (const role of ['admin', 'acquisition_team', 'surveyor', 'legal', 'executive'] as const) {
        const wanted =
          role === 'admin'
            ? catalog.map((entry) => `${entry.module}:${entry.action}`)
            : DEFAULT_ROLE_PERMISSIONS[role]

        const ownedRows = await trx
          .from('role_permissions as rp')
          .join('permissions as p', 'p.id', 'rp.permission_id')
          .where('rp.role', role)
          .select('p.module as module', 'p.action as action')

        const owned = new Set(ownedRows.map((row) => `${row.module}:${row.action}`))

        const rows = wanted
          .filter((key) => !owned.has(key) && idByKey.has(key))
          .map((key) => ({ role, permission_id: idByKey.get(key)! }))

        if (rows.length > 0) {
          await trx.table('role_permissions').insert(rows)
          rolePermissions += rows.length
        }
      }

      return { permissions: missing.length, rolePermissions }
    })
  }
}
