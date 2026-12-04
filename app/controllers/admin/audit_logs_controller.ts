import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { optionalQuery, parsePagination } from '#services/query_utils'

/**
 * Pembacaan jejak audit. Hanya Administrator dengan hak `audit_logs:view`
 * yang dapat mengakses; log tidak dapat diubah lewat API.
 */
export default class AdminAuditLogsController {
  /**
   * GET /api/v1/admin/audit-logs?search=&module=&action=&from=&to=&page=&limit=
   */
  async index({ request }: HttpContext) {
    const { page, limit } = parsePagination(request, { defaultLimit: 25 })
    const search = optionalQuery(request, 'search')
    const module = optionalQuery(request, 'module')
    const action = optionalQuery(request, 'action')
    const actorId = optionalQuery(request, 'actorId')
    const from = optionalQuery(request, 'from')
    const to = optionalQuery(request, 'to')

    const base = db.from('audit_logs as a').leftJoin('users as u', 'u.id', 'a.actor_user_id')

    if (search) {
      base.where((builder) => {
        builder
          .whereILike('a.description', `%${search}%`)
          .orWhereILike('a.action', `%${search}%`)
          .orWhereILike('u.full_name', `%${search}%`)
          .orWhereILike('u.email', `%${search}%`)
      })
    }
    if (module) base.where('a.module', module)
    if (action) base.where('a.action', action)
    if (actorId) base.where('a.actor_user_id', actorId)

    if (from) {
      const parsed = DateTime.fromISO(from, { zone: 'utc' })
      if (parsed.isValid) {
        base.where('a.created_at', '>=', parsed.startOf('day').toJSDate())
      }
    }
    if (to) {
      const parsed = DateTime.fromISO(to, { zone: 'utc' })
      if (parsed.isValid) {
        base.where('a.created_at', '<', parsed.startOf('day').plus({ days: 1 }).toJSDate())
      }
    }

    const totalRow = await base.clone().count('* as total').first()
    const total = Number((totalRow as { total?: string } | undefined)?.total ?? 0)

    const rows = await base
      .clone()
      .select(
        'a.id',
        'a.actor_user_id',
        'a.actor_role',
        'a.action',
        'a.module',
        'a.reference_type',
        'a.reference_id',
        'a.description',
        'a.metadata',
        'a.ip_address',
        'a.user_agent',
        'a.created_at',
        'u.full_name as actor_full_name',
        'u.email as actor_email'
      )
      .orderBy('a.created_at', 'desc')
      .offset((page - 1) * limit)
      .limit(limit)

    return {
      success: true,
      meta: {
        total,
        perPage: limit,
        currentPage: page,
        lastPage: Math.max(1, Math.ceil(total / limit)),
        firstPage: 1,
      },
      data: rows.map((row) => ({
        id: String(row.id),
        action: String(row.action),
        module: String(row.module),
        referenceType: row.reference_type ?? null,
        referenceId: row.reference_id ?? null,
        description: row.description ?? null,
        metadata: row.metadata ?? {},
        ipAddress: row.ip_address ?? null,
        userAgent: row.user_agent ?? null,
        createdAt: this.toIso(row.created_at),
        actor: row.actor_user_id
          ? {
              id: String(row.actor_user_id),
              role: row.actor_role ?? null,
              fullName: row.actor_full_name ?? null,
              email: row.actor_email ?? null,
            }
          : null,
      })),
    }
  }

  private toIso(value: unknown): string | null {
    if (!value) return null
    if (value instanceof Date) return value.toISOString()
    const parsed = DateTime.fromSQL(String(value), { zone: 'utc' })
    return parsed.isValid ? parsed.toISO() : String(value)
  }
}
