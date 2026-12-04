import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Quiz from '#models/quiz'
import type { QuizOption } from '../types/vexora.js'

export default class QuizQuestion extends BaseModel {
  static table = 'quiz_questions'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare quizId: string

  @column()
  declare orderIndex: number

  @column()
  declare questionText: string

  @column({
    prepare: (value: QuizOption[]) => JSON.stringify(value ?? []),
  })
  declare options: QuizOption[]

  @column({ serializeAs: null })
  declare correctOptionKey: string

  @column({ serializeAs: null })
  declare explanation: string

  @column()
  declare expReward: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Quiz)
  declare quiz: BelongsTo<typeof Quiz>
}
