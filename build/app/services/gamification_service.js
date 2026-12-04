import { DateTime } from 'luxon';
import db from '@adonisjs/lucid/services/db';
import i18nManager from '@adonisjs/i18n/services/main';
import User from '#models/user';
import GamificationRule from '#models/gamification_rule';
import GamificationLevel from '#models/gamification_level';
import Course from '#models/course';
import FeedPost from '#models/feed_post';
import LeaderboardService from '#services/leaderboard_service';
import QueueService from '#services/queue_service';
const DEFAULT_EXP_FALLBACK = {
    lesson_video_completed: 25,
    lesson_pdf_completed: 20,
    quiz_passed: 50,
    quiz_top_rank: 100,
    course_completed: 150,
    certificate_earned: 100,
    creator_course_published: 200,
    creator_lesson_added: 30,
    creator_course_completed_by_learner: 40,
};
export default class GamificationService {
    leaderboardService = new LeaderboardService();
    async resolveExpAmount(companyId, actionType) {
        const rule = await GamificationRule.query()
            .where('company_id', companyId)
            .where('action_type', actionType)
            .where('is_active', true)
            .first();
        if (!rule) {
            return DEFAULT_EXP_FALLBACK[actionType];
        }
        return Number(rule.expAmount);
    }
    async awardExp(params) {
        const expAmount = params.customExpOverride !== undefined
            ? params.customExpOverride
            : await this.resolveExpAmount(params.companyId, params.actionType);
        if (expAmount <= 0) {
            return { awardedExp: 0, newTotalExp: 0, leveledUp: false, newLevel: null };
        }
        let newTotalExp = 0;
        let leveledUp = false;
        let resolvedLevel = null;
        let userName = '';
        await db.transaction(async (trx) => {
            const user = await User.query({ client: trx })
                .where('id', params.userId)
                .where('company_id', params.companyId)
                .forUpdate()
                .firstOrFail();
            userName = user.fullName;
            if (params.track === 'learner') {
                newTotalExp = Number(user.learnerExp) + expAmount;
                user.learnerExp = newTotalExp;
            }
            else {
                newTotalExp = Number(user.creatorExp) + expAmount;
                user.creatorExp = newTotalExp;
            }
            const matchingLevel = await GamificationLevel.query({ client: trx })
                .where('company_id', params.companyId)
                .where('track', params.track)
                .where('min_exp', '<=', newTotalExp)
                .orderBy('min_exp', 'desc')
                .first();
            if (matchingLevel) {
                const previousLevelId = params.track === 'learner' ? user.learnerLevelId : user.creatorLevelId;
                if (previousLevelId !== matchingLevel.id) {
                    leveledUp = true;
                    resolvedLevel = matchingLevel;
                    if (params.track === 'learner') {
                        user.learnerLevelId = matchingLevel.id;
                    }
                    else {
                        user.creatorLevelId = matchingLevel.id;
                    }
                }
            }
            await user.useTransaction(trx).save();
        });
        if (params.track === 'learner') {
            await this.leaderboardService.syncLearnerExp(params.companyId, params.userId, newTotalExp, expAmount);
        }
        else {
            await this.leaderboardService.syncCreatorExp(params.companyId, params.userId, newTotalExp);
        }
        if (leveledUp && resolvedLevel) {
            const level = resolvedLevel;
            const postType = params.track === 'learner' ? 'level_up_learner' : 'level_up_creator';
            const keyPrefix = params.track === 'learner'
                ? 'messages.feed.level_up_learner'
                : 'messages.feed.level_up_creator';
            await this.createBilingualFeedPost({
                companyId: params.companyId,
                actorUserId: params.userId,
                postType,
                titleKey: `${keyPrefix}.title`,
                bodyKey: `${keyPrefix}.body`,
                enParams: {
                    userName,
                    levelNumber: level.levelNumber,
                    levelName: level.nameEn,
                    totalExp: newTotalExp,
                },
                idParams: {
                    userName,
                    levelNumber: level.levelNumber,
                    levelName: level.nameId,
                    totalExp: newTotalExp,
                },
                referenceType: 'gamification_level',
                referenceId: level.id,
                metadata: {
                    track: params.track,
                    levelNumber: level.levelNumber,
                    levelNameEn: level.nameEn,
                    levelNameId: level.nameId,
                    badgeColor: level.badgeColor,
                    badgeR2Key: level.badgeR2Key,
                    totalExp: newTotalExp,
                },
            });
            void new QueueService().enqueueNotification({
                kind: 'user',
                input: {
                    companyId: params.companyId,
                    userId: params.userId,
                    actorUserId: null,
                    type: 'level_up',
                    titleI18n: {
                        en: `Level Up: ${level.nameEn} (Level ${level.levelNumber})`,
                        id: `Naik Level: ${level.nameId} (Level ${level.levelNumber})`,
                    },
                    bodyI18n: {
                        en: `You reached ${params.track === 'learner' ? 'Learner' : 'Creator'} Level ${level.levelNumber} (${level.nameEn}) with ${newTotalExp.toLocaleString()} EXP!`,
                        id: `Anda mencapai Level ${level.levelNumber} ${params.track === 'learner' ? 'Learner' : 'Creator'} (${level.nameId}) dengan ${newTotalExp.toLocaleString()} EXP!`,
                    },
                    actionUrl: `/profile/${params.userId}`,
                    referenceType: 'gamification_level',
                    referenceId: level.id,
                    metadata: {
                        track: params.track,
                        levelNumber: level.levelNumber,
                        totalExp: newTotalExp,
                    },
                },
            });
        }
        return {
            awardedExp: expAmount,
            newTotalExp,
            leveledUp,
            newLevel: resolvedLevel,
        };
    }
    async recordKnowledgeActivity(params) {
        const course = await Course.query()
            .where('id', params.courseId)
            .where('company_id', params.companyId)
            .preload('knowledgeCategories')
            .first();
        if (!course || course.knowledgeCategories.length === 0) {
            return;
        }
        const lessonInc = params.kind === 'lesson' ? 1 : 0;
        const quizInc = params.kind === 'quiz' ? 1 : 0;
        const courseInc = params.kind === 'course' ? 1 : 0;
        const nowIso = DateTime.utc().toISO();
        for (const category of course.knowledgeCategories) {
            await db.rawQuery(`INSERT INTO user_knowledge_metrics (
          company_id,
          user_id,
          knowledge_category_id,
          activity_points,
          lessons_completed_count,
          quizzes_completed_count,
          courses_completed_count,
          last_activity_at,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (company_id, user_id, knowledge_category_id)
        DO UPDATE SET
          activity_points = user_knowledge_metrics.activity_points + EXCLUDED.activity_points,
          lessons_completed_count = user_knowledge_metrics.lessons_completed_count + EXCLUDED.lessons_completed_count,
          quizzes_completed_count = user_knowledge_metrics.quizzes_completed_count + EXCLUDED.quizzes_completed_count,
          courses_completed_count = user_knowledge_metrics.courses_completed_count + EXCLUDED.courses_completed_count,
          last_activity_at = EXCLUDED.last_activity_at,
          updated_at = EXCLUDED.updated_at`, [
                params.companyId,
                params.userId,
                category.id,
                params.points,
                lessonInc,
                quizInc,
                courseInc,
                nowIso,
                nowIso,
                nowIso,
            ]);
        }
    }
    async createBilingualFeedPost(params) {
        const enI18n = i18nManager.locale('en');
        const idI18n = i18nManager.locale('id');
        const idParams = params.idParams ?? params.enParams;
        const titleI18n = {
            en: enI18n.t(params.titleKey, params.enParams),
            id: idI18n.t(params.titleKey, idParams),
        };
        const bodyI18n = {
            en: enI18n.t(params.bodyKey, params.enParams),
            id: idI18n.t(params.bodyKey, idParams),
        };
        return FeedPost.create({
            companyId: params.companyId,
            actorUserId: params.actorUserId,
            postType: params.postType,
            titleI18n,
            bodyI18n,
            metadata: params.metadata ?? {},
            referenceType: params.referenceType ?? null,
            referenceId: params.referenceId ?? null,
        });
    }
}
//# sourceMappingURL=gamification_service.js.map