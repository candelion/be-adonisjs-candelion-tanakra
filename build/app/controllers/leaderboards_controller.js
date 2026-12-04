import LeaderboardService from '#services/leaderboard_service';
export default class LeaderboardsController {
    leaderboardService = new LeaderboardService();
    async learners({ tenantCompanyId, request, locale }) {
        const scope = request.input('scope') === 'weekly' ? 'weekly' : 'global';
        const limit = Math.min(50, Math.max(1, Number(request.input('limit', 20))));
        const entries = await this.leaderboardService.getLearnerLeaderboard(tenantCompanyId, scope, locale, limit);
        return {
            success: true,
            data: {
                scope,
                entries,
            },
        };
    }
    async creators({ tenantCompanyId, request, locale }) {
        const limit = Math.min(50, Math.max(1, Number(request.input('limit', 20))));
        const entries = await this.leaderboardService.getCreatorLeaderboard(tenantCompanyId, locale, limit);
        return {
            success: true,
            data: {
                entries,
            },
        };
    }
}
//# sourceMappingURL=leaderboards_controller.js.map