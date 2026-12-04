import QuizService from '#services/quiz_service';
import LeaderboardService from '#services/leaderboard_service';
import { submitQuizValidator } from '#validators/quiz';
import VexoraException from '#exceptions/vexora_exception';
export default class QuizzesController {
    quizService = new QuizService();
    leaderboardService = new LeaderboardService();
    async start({ auth, tenantCompanyId, params }) {
        const user = auth.getUserOrFail();
        const data = await this.quizService.startAttempt(tenantCompanyId, user.id, params.quizId);
        return { success: true, data };
    }
    async submit({ auth, tenantCompanyId, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const payload = await request.validateUsing(submitQuizValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const result = await this.quizService.submitAttempt(tenantCompanyId, user.id, params.quizId, payload.answers);
        return {
            success: true,
            message: i18n.t('messages.quiz.submitted'),
            data: result,
        };
    }
    async review({ auth, tenantCompanyId, params }) {
        const user = auth.getUserOrFail();
        const review = await this.quizService.getSubmittedReview(tenantCompanyId, user.id, params.quizId);
        if (!review) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        return { success: true, data: review };
    }
    async leaderboard({ tenantCompanyId, params, request }) {
        const limit = Math.min(50, Math.max(1, Number(request.input('limit', 20))));
        const entries = await this.leaderboardService.getQuizLeaderboard(tenantCompanyId, params.quizId, limit);
        return { success: true, data: entries };
    }
}
//# sourceMappingURL=quizzes_controller.js.map