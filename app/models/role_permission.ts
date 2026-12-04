import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Permission from '#models/permission'
import type { UserRole } from '../types/tanakra.js'

export default class RolePermission extends BaseModel {
  static table = 'role_permissions'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare role: UserRole

  @column()
  declare permissionId: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => Permission)
  declare permission: BelongsTo<typeof Permission>
}
