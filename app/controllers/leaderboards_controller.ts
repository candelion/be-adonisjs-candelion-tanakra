import type { HttpContext } from '@adonisjs/core/http'
import LeaderboardService from '#services/leaderboard_service'

export default class LeaderboardsController {
  private leaderboardService = new LeaderboardService()

  /**
   * GET /api/v1/leaderboards/learners?scope=global|weekly&limit=20
   */
  async learners({ tenantCompanyId, request, locale }: HttpContext) {
    const scope = request.input('scope') === 'weekly' ? 'weekly' : 'global'
    const limit = Math.min(50, Math.max(1, Number(request.input('limit', 20))))

    const entries = await this.leaderboardService.getLearnerLeaderboard(
      tenantCompanyId!,
      scope,
      locale,
      limit
    )

    return {
      success: true,
      data: {
        scope,
        entries,
      },
    }
  }

  /**
   * GET /api/v1/leaderboards/creators?limit=20
   */
  async creators({ tenantCompanyId, request, locale }: HttpContext) {
    const limit = Math.min(50, Math.max(1, Number(request.input('limit', 20))))

    const entries = await this.leaderboardService.getCreatorLeaderboard(
      tenantCompanyId!,
      locale,
      limit
    )

    return {
      success: true,
      data: {
        entries,
      },
    }
  }
}
