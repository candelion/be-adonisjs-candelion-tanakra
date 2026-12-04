import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import User from '#models/user'

export type ProjectStatus = 'planning' | 'ongoing' | 'completed' | 'cancelled'

export const PROJECT_STATUSES: ProjectStatus[] = ['planning', 'ongoing', 'completed', 'cancelled']

export default class Project extends BaseModel {
  static table = 'projects'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare code: string

  @column()
  declare name: string

  @column()
  declare description: string | null

  @column()
  declare province: string | null

  @column()
  declare regency: string | null

  @column()
  declare district: string | null

  @column()
  declare village: string | null

  @column()
  declare status: ProjectStatus

  @column.date()
  declare startDate: DateTime | null

  @column.date()
  declare endDate: DateTime | null

  @column()
  declare budget: string | null

  @column()
  declare createdBy: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @column.dateTime()
  declare deletedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'createdBy' })
  declare creator: BelongsTo<typeof User>
}
