import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Company from '#models/company'
import type { SupportedLocale } from '../types/vexora.js'

export default class KnowledgeCategory extends BaseModel {
  static table = 'knowledge_categories'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare slug: string

  @column()
  declare nameEn: string

  @column()
  declare nameId: string

  @column()
  declare descriptionEn: string | null

  @column()
  declare descriptionId: string | null

  @column()
  declare colorHex: string

  @column()
  declare iconName: string | null

  @column()
  declare sortOrder: number

  @column()
  declare isActive: boolean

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
