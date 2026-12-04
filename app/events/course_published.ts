import { BaseEvent } from '@adonisjs/core/events'

export default class CoursePublished extends BaseEvent {
  constructor(
    public payload: {
      companyId: string
      creatorId: string
      courseId: string
      courseTitle: string
      isFirstPublish: boolean
    }
  ) {
    super()
  }
}
