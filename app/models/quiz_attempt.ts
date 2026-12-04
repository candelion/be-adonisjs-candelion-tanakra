import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Quiz from '#models/quiz'
import User from '#models/user'
import QuizAnswer from '#models/quiz_answer'
import type { QuizAttemptStatus } from '../types/vexora.js'

export default class QuizAttempt extends BaseModel {
  static table = 'quiz_attempts'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare quizId: string

  @column()
  declare userId: string

  @column()
  declare status: QuizAttemptStatus

  @column.dateTime()
  declare startedAt: DateTime

  @column.dateTime()
  declare submittedAt: DateTime | null

  @column()
  declare durationSeconds: number | null

  @column()
  declare scorePercentage: number

  @column()
  declare correctCount: number

  @column()
  declare totalQuestions: number

  @column()
  declare earnedExp: number

  @column()
  declare isPassed: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Quiz)
  declare quiz: BelongsTo<typeof Quiz>

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @hasMany(() => QuizAnswer)
  declare answers: HasMany<typeof QuizAnswer>
}
