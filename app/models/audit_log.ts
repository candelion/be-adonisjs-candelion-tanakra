import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import type { UserRole } from '../types/tanakra.js'

export default class AuditLog extends BaseModel {
  static table = 'audit_logs'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare actorUserId: string | null

  @column()
  declare actorRole: UserRole | null

  @column()
  declare action: string

  @column()
  declare module: string

  @column()
  declare referenceType: string | null

  @column()
  declare referenceId: string | null

  @column()
  declare description: string | null

  @column()
  declare metadata: Record<string, unknown>

  @column()
  declare ipAddress: string | null

  @column()
  declare userAgent: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => User, { foreignKey: 'actorUserId' })
  declare actor: BelongsTo<typeof User>
}
