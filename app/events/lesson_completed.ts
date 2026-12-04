import { BaseEvent } from '@adonisjs/core/events'

export default class LessonCompleted extends BaseEvent {
  constructor(
    public payload: {
      companyId: string
      userId: string
      courseId: string
      lessonId: string
      completedMedia: 'video' | 'pdf' | 'both'
    }
  ) {
    super()
  }
}
