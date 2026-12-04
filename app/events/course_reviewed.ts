import { BaseEvent } from '@adonisjs/core/events'
import type { ReviewDecision } from '../types/vexora.js'

export interface CourseReviewedPayload {
  companyId: string
  courseId: string
  courseTitle: string
  creatorId: string
  curatorId: string
  curatorName: string
  decision: ReviewDecision
  overallNotes: string | null
}

export default class CourseReviewed extends BaseEvent {
  constructor(public payload: CourseReviewedPayload) {
    super()
  }
}
