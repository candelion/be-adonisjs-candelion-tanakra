import { BaseEvent } from '@adonisjs/core/events'

export default class CourseCompleted extends BaseEvent {
  constructor(
    public payload: {
      companyId: string
      userId: string
      creatorId: string
      courseId: string
      courseTitle: string
      averageQuizScore: number
    }
  ) {
    super()
  }
}
