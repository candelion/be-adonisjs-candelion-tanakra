import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import Lesson from '#models/lesson'

export default class LessonProgress extends BaseModel {
  static table = 'lesson_progress'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare userId: string

  @column()
  declare courseId: string

  @column()
  declare lessonId: string

  @column()
  declare lastWatchedSecond: number

  @column()
  declare uniqueWatchedSeconds: number

  @column({
    prepare: (value: [number, number][]) => JSON.stringify(value ?? []),
  })
  declare watchedSegments: [number, number][]

  @column()
  declare videoWatchPercentage: number

  @column()
  declare videoCompleted: boolean

  @column.dateTime()
  declare videoCompletedAt: DateTime | null

  @column({
    prepare: (value: number[]) => JSON.stringify(value ?? []),
  })
  declare pdfPagesRead: number[]

  @column()
  declare lastPdfPage: number

  @column()
  declare pdfReadPercentage: number

  @column()
  declare pdfCompleted: boolean

  @column.dateTime()
  declare pdfCompletedAt: DateTime | null

  @column()
  declare isCompleted: boolean

  @column()
  declare expAwarded: boolean

  @column.dateTime()
  declare completedAt: DateTime | null

  @column.dateTime()
  declare lastHeartbeatAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => Lesson)
  declare lesson: BelongsTo<typeof Lesson>
}
