import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Company from '#models/company'
import SubscriptionPlan from '#models/subscription_plan'

export default class SubscriptionInvoice extends BaseModel {
  static table = 'subscription_invoices'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare subscriptionPlanId: string

  @column()
  declare invoiceNumber: string

  @column()
  declare currency: string

  @column()
  declare amount: number

  @column()
  declare status: 'pending' | 'paid' | 'failed' | 'refunded'

  @column()
  declare paymentGateway: string | null

  @column()
  declare externalReferenceId: string | null

  @column()
  declare paymentUrl: string | null

  @column.dateTime()
  declare periodStartsAt: DateTime

  @column.dateTime()
  declare periodEndsAt: DateTime

  @column.dateTime()
  declare paidAt: DateTime | null

  @column()
  declare metadata: Record<string, unknown>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Company)
  declare company: BelongsTo<typeof Company>

  @belongsTo(() => SubscriptionPlan)
  declare subscriptionPlan: BelongsTo<typeof SubscriptionPlan>
}
