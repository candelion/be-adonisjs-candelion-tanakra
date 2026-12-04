import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Lesson from '#models/lesson'
import Course from '#models/course'
import QuizQuestion from '#models/quiz_question'
import QuizAttempt from '#models/quiz_attempt'

export default class Quiz extends BaseModel {
  static table = 'quizzes'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare courseId: string

  @column()
  declare lessonId: string

  @column()
  declare title: string

  @column()
  declare description: string | null

  @column()
  declare passingScore: number

  @column()
  declare timeLimitSeconds: number | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Course)
  declare course: BelongsTo<typeof Course>

  @belongsTo(() => Lesson)
  declare lesson: BelongsTo<typeof Lesson>

  @hasMany(() => QuizQuestion)
  declare questions: HasMany<typeof QuizQuestion>

  @hasMany(() => QuizAttempt)
  declare attempts: HasMany<typeof QuizAttempt>
}
