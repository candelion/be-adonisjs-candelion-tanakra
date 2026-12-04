import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import type { PermissionAction, PermissionModule } from '../types/tanakra.js'

export default class Permission extends BaseModel {
  static table = 'permissions'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare module: PermissionModule

  @column()
  declare action: PermissionAction

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime
}
