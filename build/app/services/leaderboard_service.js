import { DateTime } from 'luxon';
import redis from '@adonisjs/redis/services/main';
import User from '#models/user';
import QuizAttempt from '#models/quiz_attempt';
export default class LeaderboardService {
    getIsoWeekKey() {
        const now = DateTime.utc();
        return `${now.weekYear}-W${String(now.weekNumber).padStart(2, '0')}`;
    }
    learnerGlobalKey(companyId) {
        return `lb:learner:global:${companyId}`;
    }
    learnerWeeklyKey(companyId) {
        return `lb:learner:weekly:${companyId}:${this.getIsoWeekKey()}`;
    }
    creatorGlobalKey(companyId) {
        return `lb:creator:global:${companyId}`;
    }
    quizKey(companyId, quizId) {
        return `lb:quiz:${companyId}:${quizId}`;
    }
    encodeQuizCompositeScore(earnedExp, scorePercentage, durationSeconds) {
        const clampedDuration = Math.min(Math.max(0, Math.floor(durationSeconds)), 86399);
        const speedBonus = 86400 - clampedDuration;
        return earnedExp * 10_000_000_000 + Math.round(scorePercentage * 100) * 100_000 + speedBonus;
    }
    async removeUserFromLeaderboards(companyId, userId) {
        try {
            const pipeline = redis.pipeline();
            pipeline.zrem(this.learnerGlobalKey(companyId), userId);
            pipeline.zrem(this.learnerWeeklyKey(companyId), userId);
            pipeline.zrem(this.creatorGlobalKey(companyId), userId);
            await pipeline.exec();
        }
        catch {
        }
    }
    async syncLearnerExp(companyId, userId, totalExp, deltaExp) {
        try {
            const pipeline = redis.pipeline();
            pipeline.zadd(this.learnerGlobalKey(companyId), totalExp, userId);
            const weeklyKey = this.learnerWeeklyKey(companyId);
            pipeline.zincrby(weeklyKey, deltaExp, userId);
            pipeline.expire(weeklyKey, 60 * 60 * 24 * 14);
            await pipeline.exec();
        }
        catch {
        }
    }
    async syncCreatorExp(companyId, userId, totalExp) {
        try {
            await redis.zadd(this.creatorGlobalKey(companyId), totalExp, userId);
        }
        catch {
        }
    }
    async recordQuizLeaderboard(params) {
        const composite = this.encodeQuizCompositeScore(params.earnedExp, params.scorePercentage, params.durationSeconds);
        try {
            const key = this.quizKey(params.companyId, params.quizId);
            await redis.zadd(key, composite, params.userId);
            const zeroBasedRank = await redis.zrevrank(key, params.userId);
            if (zeroBasedRank !== null) {
                return zeroBasedRank + 1;
            }
        }
        catch {
        }
        const attempts = await QuizAttempt.query()
            .where('company_id', params.companyId)
            .where('quiz_id', params.quizId)
            .where('status', 'submitted')
            .orderBy('earned_exp', 'desc')
            .orderBy('score_percentage', 'desc')
            .orderBy('duration_seconds', 'asc')
            .select('user_id');
        const idx = attempts.findIndex((a) => a.userId === params.userId);
        return idx >= 0 ? idx + 1 : attempts.length + 1;
    }
    async getLearnerLeaderboard(companyId, scope, locale, limit = 20) {
        try {
            const key = scope === 'weekly' ? this.learnerWeeklyKey(companyId) : this.learnerGlobalKey(companyId);
            const raw = await redis.zrevrange(key, 0, limit - 1, 'WITHSCORES');
            if (raw.length > 0) {
                const userIds = [];
                const scores = new Map();
                for (let i = 0; i < raw.length; i += 2) {
                    userIds.push(raw[i]);
                    scores.set(raw[i], Math.round(Number(raw[i + 1])));
                }
                const users = await User.query()
                    .where('company_id', companyId)
                    .where('is_active', true)
                    .whereNull('deleted_at')
                    .whereIn('id', userIds)
                    .preload('learnerLevel');
                const userMap = new Map(users.map((u) => [u.id, u]));
                const entries = [];
                for (const uid of userIds) {
                    const u = userMap.get(uid);
                    if (!u)
                        continue;
                    entries.push({
                        rank: entries.length + 1,
                        userId: u.id,
                        fullName: u.fullName,
                        avatarR2Key: u.avatarR2Key,
                        jobTitle: u.jobTitle,
                        exp: scores.get(uid) ?? Number(u.learnerExp),
                        levelName: u.learnerLevel ? u.learnerLevel.getLocalizedName(locale) : null,
                        badgeColor: u.learnerLevel?.badgeColor ?? null,
                    });
                }
                return entries;
            }
            if (scope === 'weekly') {
                return [];
            }
        }
        catch {
        }
        if (scope === 'weekly') {
            return [];
        }
        const users = await User.query()
            .where('company_id', companyId)
            .where('is_active', true)
            .whereNull('deleted_at')
            .preload('learnerLevel')
            .orderBy('learner_exp', 'desc')
            .limit(limit);
        return users.map((u, idx) => ({
            rank: idx + 1,
            userId: u.id,
            fullName: u.fullName,
            avatarR2Key: u.avatarR2Key,
            jobTitle: u.jobTitle,
            exp: Number(u.learnerExp),
            levelName: u.learnerLevel ? u.learnerLevel.getLocalizedName(locale) : null,
            badgeColor: u.learnerLevel?.badgeColor ?? null,
        }));
    }
    async getCreatorLeaderboard(companyId, locale, limit = 20) {
        const users = await User.query()
            .where('company_id', companyId)
            .where('is_active', true)
            .whereNull('deleted_at')
            .whereIn('role', ['creator', 'company_admin', 'curator'])
            .preload('creatorLevel')
            .orderBy('creator_exp', 'desc')
            .limit(limit);
        return users.map((u, idx) => ({
            rank: idx + 1,
            userId: u.id,
            fullName: u.fullName,
            avatarR2Key: u.avatarR2Key,
            jobTitle: u.jobTitle,
            exp: Number(u.creatorExp),
            levelName: u.creatorLevel ? u.creatorLevel.getLocalizedName(locale) : null,
            badgeColor: u.creatorLevel?.badgeColor ?? null,
        }));
    }
    async getQuizLeaderboard(companyId, quizId, limit = 20) {
        const attempts = await QuizAttempt.query()
            .where('company_id', companyId)
            .where('quiz_id', quizId)
            .where('status', 'submitted')
            .preload('user')
            .orderBy('earned_exp', 'desc')
            .orderBy('score_percentage', 'desc')
            .orderBy('duration_seconds', 'asc')
            .limit(limit);
        return attempts.map((attempt, idx) => ({
            rank: idx + 1,
            userId: attempt.userId,
            fullName: attempt.user.fullName,
            avatarR2Key: attempt.user.avatarR2Key,
            scorePercentage: Number(attempt.scorePercentage),
            earnedExp: Number(attempt.earnedExp),
            durationSeconds: Number(attempt.durationSeconds ?? 0),
            submittedAt: attempt.submittedAt?.toISO() ?? null,
        }));
    }
}
//# sourceMappingURL=leaderboard_service.js.map