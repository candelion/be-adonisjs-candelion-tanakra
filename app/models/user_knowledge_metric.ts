import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import KnowledgeCategory from '#models/knowledge_category'

export default class UserKnowledgeMetric extends BaseModel {
  static table = 'user_knowledge_metrics'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare userId: string

  @column()
  declare knowledgeCategoryId: string

  @column()
  declare activityPoints: number

  @column()
  declare lessonsCompletedCount: number

  @column()
  declare quizzesCompletedCount: number

  @column()
  declare coursesCompletedCount: number

  @column.dateTime()
  declare lastActivityAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => KnowledgeCategory)
  declare knowledgeCategory: BelongsTo<typeof KnowledgeCategory>
}
