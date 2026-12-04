import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import Course from '#models/course'
import type { SupportedLocale } from '../types/vexora.js'

export default class Certificate extends BaseModel {
  static table = 'certificates'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare userId: string

  @column()
  declare courseId: string

  @column()
  declare verificationCode: string

  @column()
  declare certificateNumber: string

  @column({ columnName: 'r2_pdf_key' })
  declare r2PdfKey: string

  @column()
  declare pdfUrl: string

  @column()
  declare fileSizeBytes: number

  @column()
  declare finalQuizAverage: number

  @column()
  declare issuedLanguage: SupportedLocale

  @column()
  declare recipientNameSnapshot: string

  @column()
  declare courseTitleSnapshot: string

  @column()
  declare companyNameSnapshot: string

  @column()
  declare templateSnapshot: Record<string, unknown>

  @column.dateTime()
  declare issuedAt: DateTime

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>

  @belongsTo(() => Course)
  declare course: BelongsTo<typeof Course>
}
