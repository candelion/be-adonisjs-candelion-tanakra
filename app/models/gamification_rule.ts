import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Company from '#models/company'
import type { GamificationActionType, GamificationTrack } from '../types/vexora.js'

export default class GamificationRule extends BaseModel {
  static table = 'gamification_rules'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare track: GamificationTrack

  @column()
  declare actionType: GamificationActionType

  @column()
  declare expAmount: number

  @column()
  declare labelEn: string

  @column()
  declare labelId: string

  @column()
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Company)
  declare company: BelongsTo<typeof Company>
}
