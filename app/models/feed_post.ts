import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import FeedReaction from '#models/feed_reaction'
import FeedComment from '#models/feed_comment'
import type { BilingualText, FeedPostType } from '../types/vexora.js'

export default class FeedPost extends BaseModel {
  static table = 'feed_posts'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare actorUserId: string

  @column()
  declare postType: FeedPostType

  @column({ columnName: 'title_i18n' })
  declare titleI18n: BilingualText

  @column({ columnName: 'body_i18n' })
  declare bodyI18n: BilingualText

  @column()
  declare metadata: Record<string, unknown>

  @column()
  declare referenceType: string | null

  @column()
  declare referenceId: string | null

  @column()
  declare reactionsCount: number

  @column()
  declare commentsCount: number

  @column()
  declare isPinned: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @column.dateTime()
  declare deletedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'actorUserId' })
  declare actor: BelongsTo<typeof User>

  @hasMany(() => FeedReaction)
  declare reactions: HasMany<typeof FeedReaction>

  @hasMany(() => FeedComment)
  declare comments: HasMany<typeof FeedComment>
}
