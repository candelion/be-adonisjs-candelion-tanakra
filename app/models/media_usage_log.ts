import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class MediaUsageLog extends BaseModel {
  static table = 'media_usage_logs'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare actorUserId: string | null

  @column()
  declare mediaProvider: 'cloudflare_stream' | 'cloudflare_r2'

  @column()
  declare operation: 'consume' | 'release'

  @column()
  declare videoSecondsDelta: number

  @column()
  declare storageBytesDelta: number

  @column()
  declare videoCountDelta: number

  @column()
  declare fileCountDelta: number

  @column()
  declare assetReference: string

  @column()
  declare idempotencyKey: string

  @column()
  declare metadata: Record<string, unknown>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
