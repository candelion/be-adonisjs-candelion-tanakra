import { BaseEvent } from '@adonisjs/core/events'

export default class CertificateIssued extends BaseEvent {
  constructor(
    public payload: {
      companyId: string
      userId: string
      courseId: string
      courseTitle: string
      certificateId: string
      verificationCode: string
      averageQuizScore: number
    }
  ) {
    super()
  }
}
