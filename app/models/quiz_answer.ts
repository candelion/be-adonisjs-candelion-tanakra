import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import QuizAttempt from '#models/quiz_attempt'
import QuizQuestion from '#models/quiz_question'

export default class QuizAnswer extends BaseModel {
  static table = 'quiz_answers'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare quizAttemptId: string

  @column()
  declare quizQuestionId: string

  @column()
  declare selectedOptionKey: string | null

  @column()
  declare isCorrect: boolean

  @column()
  declare earnedExp: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => QuizAttempt)
  declare attempt: BelongsTo<typeof QuizAttempt>

  @belongsTo(() => QuizQuestion)
  declare question: BelongsTo<typeof QuizQuestion>
}
