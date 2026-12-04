import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import i18nManager from '@adonisjs/i18n/services/main'
import User from '#models/user'
import GamificationRule from '#models/gamification_rule'
import GamificationLevel from '#models/gamification_level'
import Course from '#models/course'
import FeedPost from '#models/feed_post'
import LeaderboardService from '#services/leaderboard_service'
import QueueService from '#services/queue_service'
import type {
  BilingualText,
  FeedPostType,
  GamificationActionType,
  GamificationTrack,
} from '../types/vexora.js'

const DEFAULT_EXP_FALLBACK: Record<GamificationActionType, number> = {
  lesson_video_completed: 25,
  lesson_pdf_completed: 20,
  quiz_passed: 50,
  quiz_top_rank: 100,
  course_completed: 150,
  certificate_earned: 100,
  creator_course_published: 200,
  creator_lesson_added: 30,
  creator_course_completed_by_learner: 40,
}

export default class GamificationService {
  private leaderboardService = new LeaderboardService()

  /**
   * Looks up the company's dynamic EXP rule for a given action (or falls back to sensible defaults).
   */
  async resolveExpAmount(companyId: string, actionType: GamificationActionType): Promise<number> {
    const rule = await GamificationRule.query()
      .where('company_id', companyId)
      .where('action_type', actionType)
      .where('is_active', true)
      .first()

    if (!rule) {
      return DEFAULT_EXP_FALLBACK[actionType]
    }
    return Number(rule.expAmount)
  }

  /**
   * Awards EXP on the Learner or Creator track, automatically promotes the user's
   * Dynamic Level if a new threshold is crossed, syncs Redis Leaderboards,
   * and publishes a bilingual (EN + ID) Social Feed celebration card on level-up.
   */
  async awardExp(params: {
    companyId: string
    userId: string
    track: GamificationTrack
    actionType: GamificationActionType
    customExpOverride?: number
  }): Promise<{
    awardedExp: number
    newTotalExp: number
    leveledUp: boolean
    newLevel: GamificationLevel | null
  }> {
    const expAmount =
      params.customExpOverride !== undefined
        ? params.customExpOverride
        : await this.resolveExpAmount(params.companyId, params.actionType)

    if (expAmount <= 0) {
      return { awardedExp: 0, newTotalExp: 0, leveledUp: false, newLevel: null }
    }

    let newTotalExp = 0
    let leveledUp = false
    let resolvedLevel: GamificationLevel | null = null
    let userName = ''

    await db.transaction(async (trx) => {
      const user = await User.query({ client: trx })
        .where('id', params.userId)
        .where('company_id', params.companyId)
        .forUpdate()
        .firstOrFail()

      userName = user.fullName

      if (params.track === 'learner') {
        newTotalExp = Number(user.learnerExp) + expAmount
        user.learnerExp = newTotalExp
      } else {
        newTotalExp = Number(user.creatorExp) + expAmount
        user.creatorExp = newTotalExp
      }

      const matchingLevel = await GamificationLevel.query({ client: trx })
        .where('company_id', params.companyId)
        .where('track', params.track)
        .where('min_exp', '<=', newTotalExp)
        .orderBy('min_exp', 'desc')
        .first()

      if (matchingLevel) {
        const previousLevelId =
          params.track === 'learner' ? user.learnerLevelId : user.creatorLevelId

        if (previousLevelId !== matchingLevel.id) {
          leveledUp = true
          resolvedLevel = matchingLevel
          if (params.track === 'learner') {
            user.learnerLevelId = matchingLevel.id
          } else {
            user.creatorLevelId = matchingLevel.id
          }
        }
      }

      await user.useTransaction(trx).save()
    })

    // Sync Redis Sorted Sets Leaderboard
    if (params.track === 'learner') {
      await this.leaderboardService.syncLearnerExp(
        params.companyId,
        params.userId,
        newTotalExp,
        expAmount
      )
    } else {
      await this.leaderboardService.syncCreatorExp(params.companyId, params.userId, newTotalExp)
    }

    // Auto-publish bilingual Social Recognition Feed post on Level-Up
    if (leveledUp && resolvedLevel) {
      const level = resolvedLevel as GamificationLevel
      const postType: FeedPostType =
        params.track === 'learner' ? 'level_up_learner' : 'level_up_creator'
      const keyPrefix =
        params.track === 'learner'
          ? 'messages.feed.level_up_learner'
          : 'messages.feed.level_up_creator'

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
      })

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
      })
    }

    return {
      awardedExp: expAmount,
      newTotalExp,
      leveledUp,
      newLevel: resolvedLevel,
    }
  }

  /**
   * Aggregates User Behavior Matrix points across all dynamic Knowledge Categories
   * attached to a course whenever the user completes a lesson, quiz, or course.
   */
  async recordKnowledgeActivity(params: {
    companyId: string
    userId: string
    courseId: string
    points: number
    kind: 'lesson' | 'quiz' | 'course'
  }) {
    const course = await Course.query()
      .where('id', params.courseId)
      .where('company_id', params.companyId)
      .preload('knowledgeCategories')
      .first()

    if (!course || course.knowledgeCategories.length === 0) {
      return
    }

    const lessonInc = params.kind === 'lesson' ? 1 : 0
    const quizInc = params.kind === 'quiz' ? 1 : 0
    const courseInc = params.kind === 'course' ? 1 : 0
    const nowIso = DateTime.utc().toISO()

    for (const category of course.knowledgeCategories) {
      await db.rawQuery(
        `INSERT INTO user_knowledge_metrics (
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
          updated_at = EXCLUDED.updated_at`,
        [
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
        ]
      )
    }
  }

  /**
   * Generates a bilingual (`en` & `id`) auto-achievement post in `feed_posts`.
   */
  async createBilingualFeedPost(params: {
    companyId: string
    actorUserId: string
    postType: FeedPostType
    titleKey: string
    bodyKey: string
    enParams: Record<string, string | number>
    idParams?: Record<string, string | number>
    referenceType?: string
    referenceId?: string
    metadata?: Record<string, unknown>
  }): Promise<FeedPost> {
    const enI18n = i18nManager.locale('en')
    const idI18n = i18nManager.locale('id')
    const idParams = params.idParams ?? params.enParams

    const titleI18n: BilingualText = {
      en: enI18n.t(params.titleKey, params.enParams),
      id: idI18n.t(params.titleKey, idParams),
    }

    const bodyI18n: BilingualText = {
      en: enI18n.t(params.bodyKey, params.enParams),
      id: idI18n.t(params.bodyKey, idParams),
    }

    return FeedPost.create({
      companyId: params.companyId,
      actorUserId: params.actorUserId,
      postType: params.postType,
      titleI18n,
      bodyI18n,
      metadata: params.metadata ?? {},
      referenceType: params.referenceType ?? null,
      referenceId: params.referenceId ?? null,
    })
  }
}
