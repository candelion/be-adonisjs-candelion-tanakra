import { BaseEvent } from '@adonisjs/core/events'
import type { FeedReactionType } from '../types/vexora.js'

export interface FeedInteractedPayload {
  companyId: string
  postId: string
  postAuthorId: string
  actorUserId: string
  actorName: string
  interaction: 'reaction' | 'comment'
  reactionType?: FeedReactionType
  commentPreview?: string
}

export default class FeedInteracted extends BaseEvent {
  constructor(public payload: FeedInteractedPayload) {
    super()
  }
}
