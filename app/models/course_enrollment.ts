import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import Course from '#models/course'

export default class CourseEnrollment extends BaseModel {
  static table = 'course_enrollments'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare userId: string

  @column()
  declare courseId: string

  @column()
  declare completedLessonsCount: number

  @column()
  declare progressPercentage: number

  @column()
  declare averageQuizScore: number | null

  @column()
  declare isCompleted: boolean

  @column()
  declare completionExpAwarded: boolean

  @column()
  declare creatorCompletionExpAwarded: boolean

  @column.dateTime()
  declare enrolledAt: DateTime

  @column.dateTime()
  declare lastAccessedAt: DateTime | null

  @column.dateTime()
  declare completedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => Course)
  declare course: BelongsTo<typeof Course>
}
