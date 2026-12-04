import { BaseEvent } from '@adonisjs/core/events'

export interface CourseSubmittedForReviewPayload {
  companyId: string
  courseId: string
  courseTitle: string
  creatorId: string
  creatorName: string
}

export default class CourseSubmittedForReview extends BaseEvent {
  constructor(public payload: CourseSubmittedForReviewPayload) {
    super()
  }
}
