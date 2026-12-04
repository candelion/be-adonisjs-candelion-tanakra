import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Course from '#models/course'
import User from '#models/user'
import type { LessonReviewNote, ReviewDecision } from '../types/vexora.js'

export default class CourseReview extends BaseModel {
  static table = 'course_reviews'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare courseId: string

  @column()
  declare curatorId: string

  @column()
  declare submittedByCreatorId: string

  @column()
  declare submissionRound: number

  @column()
  declare decision: ReviewDecision

  @column()
  declare overallNotes: string | null

  @column({
    prepare: (value: LessonReviewNote[]) => JSON.stringify(value ?? []),
  })
  declare lessonNotes: LessonReviewNote[]

  @column.dateTime()
  declare reviewedAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => Course)
  declare course: BelongsTo<typeof Course>

  @belongsTo(() => User, { foreignKey: 'curatorId' })
  declare curator: BelongsTo<typeof User>
}
