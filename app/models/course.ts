import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany, manyToMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import Company from '#models/company'
import User from '#models/user'
import Chapter from '#models/chapter'
import Lesson from '#models/lesson'
import KnowledgeCategory from '#models/knowledge_category'
import CourseReview from '#models/course_review'
import type { CourseStatus } from '../types/vexora.js'

export default class Course extends BaseModel {
  static table = 'courses'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare creatorId: string

  @column()
  declare title: string

  @column()
  declare slug: string

  @column()
  declare description: string | null

  @column({ columnName: 'thumbnail_r2_key' })
  declare thumbnailR2Key: string | null

  @column()
  declare thumbnailSizeBytes: number

  @column()
  declare hasCertificate: boolean

  @column()
  declare passingGrade: number

  @column()
  declare status: CourseStatus

  @column()
  declare totalLessonsCount: number

  @column()
  declare totalDurationSeconds: number

  @column()
  declare enrolledCount: number

  @column()
  declare completedCount: number

  @column()
  declare publishExpAwarded: boolean

  @column.dateTime()
  declare submittedForReviewAt: DateTime | null

  @column.dateTime()
  declare publishedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @column.dateTime()
  declare deletedAt: DateTime | null

  @belongsTo(() => Company)
  declare company: BelongsTo<typeof Company>

  @belongsTo(() => User, { foreignKey: 'creatorId' })
  declare creator: BelongsTo<typeof User>

  @hasMany(() => Chapter)
  declare chapters: HasMany<typeof Chapter>

  @hasMany(() => Lesson)
  declare lessons: HasMany<typeof Lesson>

  @hasMany(() => CourseReview)
  declare reviews: HasMany<typeof CourseReview>

  @manyToMany(() => KnowledgeCategory, {
    pivotTable: 'course_knowledge_categories',
    pivotForeignKey: 'course_id',
    pivotRelatedForeignKey: 'knowledge_category_id',
    pivotColumns: ['company_id'],
  })
  declare knowledgeCategories: ManyToMany<typeof KnowledgeCategory>
}
