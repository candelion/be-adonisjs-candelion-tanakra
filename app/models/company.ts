import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import SubscriptionPlan from '#models/subscription_plan'
import User from '#models/user'
import KnowledgeCategory from '#models/knowledge_category'
import type { BillingStatus, CertificateTemplateConfig, SupportedLocale } from '../types/vexora.js'

export default class Company extends BaseModel {
  static table = 'companies'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare subscriptionPlanId: string

  @column()
  declare name: string

  @column()
  declare slug: string

  @column({ columnName: 'logo_r2_key' })
  declare logoR2Key: string | null

  @column()
  declare primaryDomain: string | null

  @column()
  declare defaultLanguage: SupportedLocale

  @column()
  declare autoPublishCourses: boolean

  @column()
  declare allowSelfRegistration: boolean

  @column()
  declare billingStatus: BillingStatus

  @column.dateTime()
  declare subscriptionStartsAt: DateTime | null

  @column.dateTime()
  declare subscriptionEndsAt: DateTime | null

  @column()
  declare maxVideoSeconds: number

  @column()
  declare usedVideoSeconds: number

  @column()
  declare maxStorageBytes: number

  @column()
  declare usedStorageBytes: number

  @column()
  declare uploadedVideosCount: number

  @column()
  declare uploadedReelsCount: number

  @column()
  declare uploadedFilesCount: number

  @column()
  declare certificateTemplateConfig: CertificateTemplateConfig

  @column()
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @column.dateTime()
  declare deletedAt: DateTime | null

  @belongsTo(() => SubscriptionPlan)
  declare subscriptionPlan: BelongsTo<typeof SubscriptionPlan>

  @hasMany(() => User)
  declare users: HasMany<typeof User>

  @hasMany(() => KnowledgeCategory)
  declare knowledgeCategories: HasMany<typeof KnowledgeCategory>

  get remainingVideoSeconds(): number {
    return Math.max(0, Number(this.maxVideoSeconds) - Number(this.usedVideoSeconds))
  }

  get remainingStorageBytes(): number {
    return Math.max(0, Number(this.maxStorageBytes) - Number(this.usedStorageBytes))
  }
}
