import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

export default class SubscriptionPlan extends BaseModel {
  static table = 'subscription_plans'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare code: string

  @column()
  declare nameEn: string

  @column()
  declare nameId: string

  @column()
  declare descriptionEn: string | null

  @column()
  declare descriptionId: string | null

  @column()
  declare priceIdr: number

  @column()
  declare priceUsdCents: number

  @column()
  declare billingCycleDays: number

  @column()
  declare maxVideoSeconds: number

  @column()
  declare maxStorageBytes: number

  @column()
  declare maxUsers: number | null

  @column()
  declare features: Record<string, unknown>

  @column()
  declare isActive: boolean

  @column()
  declare isPublic: boolean

  @column()
  declare sortOrder: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  getLocalizedName(locale: 'en' | 'id') {
    return locale === 'id' ? this.nameId : this.nameEn
  }
}
