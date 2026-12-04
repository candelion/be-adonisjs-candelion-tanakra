import { BaseEvent } from '@adonisjs/core/events'

export default class QuizSubmitted extends BaseEvent {
  constructor(
    public payload: {
      companyId: string
      userId: string
      courseId: string
      lessonId: string
      quizId: string
      quizTitle: string
      attemptId: string
      scorePercentage: number
      earnedExp: number
      durationSeconds: number
      isPassed: boolean
      leaderboardRank: number
    }
  ) {
    super()
  }
}
