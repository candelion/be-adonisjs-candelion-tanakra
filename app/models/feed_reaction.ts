import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import FeedPost from '#models/feed_post'
import User from '#models/user'
import type { FeedReactionType } from '../types/vexora.js'

export default class FeedReaction extends BaseModel {
  static table = 'feed_reactions'

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string

  @column()
  declare feedPostId: string

  @column()
  declare userId: string

  @column()
  declare reactionType: FeedReactionType

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => FeedPost)
  declare feedPost: BelongsTo<typeof FeedPost>

  @belongsTo(() => User)
  declare user: BelongsTo<typeof User>
}
