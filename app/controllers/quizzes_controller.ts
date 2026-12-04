import type { HttpContext } from '@adonisjs/core/http'
import QuizService from '#services/quiz_service'
import LeaderboardService from '#services/leaderboard_service'
import { submitQuizValidator } from '#validators/quiz'
import VexoraException from '#exceptions/vexora_exception'

/**
 * Strict One-Attempt Sub-Chapter Quiz & Instant Explanation Controller.
 */
export default class QuizzesController {
  private quizService = new QuizService()
  private leaderboardService = new LeaderboardService()

  /**
   * POST /api/v1/quizzes/:quizId/start
   * Locks the user's single lifetime attempt (`in_progress`) and returns questions without answers.
   */
  async start({ auth, tenantCompanyId, params }: HttpContext) {
    const user = auth.getUserOrFail()
    const data = await this.quizService.startAttempt(tenantCompanyId!, user.id, params.quizId)
    return { success: true, data }
  }

  /**
   * POST /api/v1/quizzes/:quizId/submit
   * Permanently submits & locks the attempt (`submitted`), returning score, EXP, rank,
   * and full per-question Creator explanations immediately.
   */
  async submit({ auth, tenantCompanyId, params, request, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(submitQuizValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const result = await this.quizService.submitAttempt(
      tenantCompanyId!,
      user.id,
      params.quizId,
      payload.answers
    )

    return {
      success: true,
      message: i18n.t('messages.quiz.submitted'),
      data: result,
    }
  }

  /**
   * GET /api/v1/quizzes/:quizId/review
   * Read-only view of the learner's already-submitted answers & explanations (no retake).
   */
  async review({ auth, tenantCompanyId, params }: HttpContext) {
    const user = auth.getUserOrFail()
    const review = await this.quizService.getSubmittedReview(
      tenantCompanyId!,
      user.id,
      params.quizId
    )

    if (!review) {
      throw new VexoraException('messages.tenant.not_found', { status: 404 })
    }

    return { success: true, data: review }
  }

  /**
   * GET /api/v1/quizzes/:quizId/leaderboard
   * Quiz-specific ranking ordered by highest EXP/Score with fastest `duration_seconds` tie-breaker.
   */
  async leaderboard({ tenantCompanyId, params, request }: HttpContext) {
    const limit = Math.min(50, Math.max(1, Number(request.input('limit', 20))))
    const entries = await this.leaderboardService.getQuizLeaderboard(
      tenantCompanyId!,
      params.quizId,
      limit
    )

    return { success: true, data: entries }
  }
}
