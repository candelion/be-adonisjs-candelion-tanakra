import type { HttpContext } from '@adonisjs/core/http'
import logger from '@adonisjs/core/services/logger'
import AuditLog from '#models/audit_log'
import type { UserRole } from '../types/tanakra.js'

export interface AuditActor {
  id: string
  role: UserRole
}

export interface AuditRecordInput {
  ctx?: HttpContext
  actor?: AuditActor | null
  action: string
  module: string
  referenceType?: string | null
  referenceId?: string | null
  description?: string | null
  metadata?: Record<string, unknown>
}

/**
 * Penulis jejak audit. Kegagalan menulis log tidak boleh membatalkan tindakan
 * utama yang sudah berhasil, tetapi tetap dicatat di log server untuk ditindaklanjuti.
 */
export default class AuditService {
  async record(input: AuditRecordInput): Promise<void> {
    const actor = input.actor ?? input.ctx?.auth?.user ?? null

    try {
      await AuditLog.create({
        actorUserId: actor?.id ?? null,
        actorRole: actor?.role ?? null,
        action: input.action,
        module: input.module,
        referenceType: input.referenceType ?? null,
        referenceId: input.referenceId ?? null,
        description: input.description ?? null,
        metadata: input.metadata ?? {},
        ipAddress: input.ctx ? this.resolveIp(input.ctx) : null,
        userAgent: input.ctx?.request.header('user-agent')?.slice(0, 500) ?? null,
      })
    } catch (error) {
      logger.error(
        { err: error, action: input.action, module: input.module },
        'Gagal menulis log audit'
      )
    }
  }

  private resolveIp(ctx: HttpContext): string | null {
    const ip = ctx.request.ip()
    if (!ip) return null

    // PostgreSQL tipe inet tidak menerima prefiks IPv4-mapped IPv6.
    return ip.startsWith('::ffff:') ? ip.slice(7) : ip
  }
}
