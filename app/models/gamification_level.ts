import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Company from '#models/company'
import type { GamificationTrack, SupportedLocale } from '../types/vexora.js'

export default class GamificationLevel extends BaseModel {
  static table = 'gamification_levels'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare track: GamificationTrack

  @column()
  declare levelNumber: number

  @column()
  declare nameEn: string

  @column()
  declare nameId: string

  @column()
  declare descriptionEn: string | null

  @column()
  declare descriptionId: string | null

  @column()
  declare minExp: number

  @column({ columnName: 'badge_r2_key' })
  declare badgeR2Key: string | null

  @column()
  declare badgeColor: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Company)
  declare company: BelongsTo<typeof Company>

  getLocalizedName(locale: SupportedLocale) {
    return locale === 'id' ? this.nameId : this.nameEn
  }
}
