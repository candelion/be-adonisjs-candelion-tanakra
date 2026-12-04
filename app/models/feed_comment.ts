import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import FeedPost from '#models/feed_post'
import User from '#models/user'

export default class FeedComment extends BaseModel {
  static table = 'feed_comments'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare feedPostId: string

  @column()
  declare userId: string

  @column()
  declare parentCommentId: string | null

  @column()
  declare body: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @column.dateTime()
  declare deletedAt: DateTime | null

  @belongsTo(() => FeedPost)
  declare feedPost: BelongsTo<typeof FeedPost>

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>
}
