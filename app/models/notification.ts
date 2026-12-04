import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import type { BilingualText, NotificationType } from '../types/vexora.js'

export default class Notification extends BaseModel {
  static table = 'notifications'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare userId: string

  @column()
  declare actorUserId: string | null

  @column()
  declare type: NotificationType

  @column({ columnName: 'title_i18n' })
  declare titleI18n: BilingualText

  @column({ columnName: 'body_i18n' })
  declare bodyI18n: BilingualText

  @column()
  declare actionUrl: string | null

  @column()
  declare referenceType: string | null

  @column()
  declare referenceId: string | null

  @column()
  declare metadata: Record<string, unknown>

  @column.dateTime()
  declare readAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare recipient: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'actorUserId' })
  declare actor: BelongsTo<typeof User>
}
