import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasOne } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasOne } from '@adonisjs/lucid/types/relations'
import Course from '#models/course'
import Chapter from '#models/chapter'
import Quiz from '#models/quiz'
import type {
  LessonContentType,
  StreamVideoStatus,
  VideoFormat,
  VideoSource,
} from '../types/vexora.js'

export default class Lesson extends BaseModel {
  static table = 'lessons'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare courseId: string

  @column()
  declare chapterId: string

  @column()
  declare title: string

  @column()
  declare description: string | null

  @column()
  declare orderIndex: number

  @column()
  declare contentType: LessonContentType

  @column()
  declare videoSource: VideoSource | null

  @column()
  declare videoFormat: VideoFormat

  @column()
  declare streamVideoUid: string | null

  @column()
  declare streamVideoStatus: StreamVideoStatus | null

  @column()
  declare youtubeUrl: string | null

  @column()
  declare youtubeVideoId: string | null

  @column()
  declare videoAspectRatio: string | null

  @column()
  declare videoWidth: number | null

  @column()
  declare videoHeight: number | null

  @column()
  declare videoDurationSeconds: number

  @column()
  declare videoQuotaDeducted: boolean

  @column({ columnName: 'r2_pdf_key' })
  declare r2PdfKey: string | null

  @column()
  declare pdfOriginalFilename: string | null

  @column()
  declare pdfTotalPages: number

  @column()
  declare fileSizeBytes: number

  @column()
  declare hasQuiz: boolean

  @column()
  declare isPreview: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Course)
  declare course: BelongsTo<typeof Course>

  @belongsTo(() => Chapter)
  declare chapter: BelongsTo<typeof Chapter>

  @hasOne(() => Quiz)
  declare quiz: HasOne<typeof Quiz>
}
