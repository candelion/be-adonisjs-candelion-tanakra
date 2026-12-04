import { DateTime } from 'luxon'
import redis from '@adonisjs/redis/services/main'
import User from '#models/user'
import QuizAttempt from '#models/quiz_attempt'
import type { SupportedLocale } from '../types/vexora.js'

export interface LeaderboardEntry {
  rank: number
  userId: string
  fullName: string
  avatarR2Key: string | null
  jobTitle: string | null
  exp: number
  levelName: string | null
  badgeColor: string | null
}

export interface QuizLeaderboardEntry {
  rank: number
  userId: string
  fullName: string
  avatarR2Key: string | null
  scorePercentage: number
  earnedExp: number
  durationSeconds: number
  submittedAt: string | null
}

/**
 * Multi-Tier Real-Time Leaderboard Service backed by Redis Sorted Sets (`ZADD`/`ZREVRANGE`)
 * with transparent PostgreSQL fallback for zero-downtime resilience:
 * 1. Global & Weekly Learner EXP Leaderboard
 * 2. Top Creator Leaderboard
 * 3. Quiz-Specific Leaderboard (Highest EXP/Score, Tie-Breaker: Fastest `duration_seconds` ASC)
 */
export default class LeaderboardService {
  private getIsoWeekKey(): string {
    const now = DateTime.utc()
    return `${now.weekYear}-W${String(now.weekNumber).padStart(2, '0')}`
  }

  private learnerGlobalKey(companyId: string) {
    return `lb:learner:global:${companyId}`
  }

  private learnerWeeklyKey(companyId: string) {
    return `lb:learner:weekly:${companyId}:${this.getIsoWeekKey()}`
  }

  private creatorGlobalKey(companyId: string) {
    return `lb:creator:global:${companyId}`
  }

  private quizKey(companyId: string, quizId: string) {
    return `lb:quiz:${companyId}:${quizId}`
  }

  /**
   * Encodes `(earnedExp DESC, scorePercentage DESC, durationSeconds ASC)` into a single
   * monotonic IEEE-754 double precision Redis ZSET score so `ZREVRANK` resolves tie-breakers natively.
   */
  private encodeQuizCompositeScore(
    earnedExp: number,
    scorePercentage: number,
    durationSeconds: number
  ): number {
    const clampedDuration = Math.min(Math.max(0, Math.floor(durationSeconds)), 86399)
    const speedBonus = 86400 - clampedDuration
    // 10_000_000_000 guarantees 100.00% (10_000 * 100_000 = 1_000_000_000) never bleeds into +1 earnedExp
    return earnedExp * 10_000_000_000 + Math.round(scorePercentage * 100) * 100_000 + speedBonus
  }

  async removeUserFromLeaderboards(companyId: string, userId: string) {
    try {
      const pipeline = redis.pipeline()
      pipeline.zrem(this.learnerGlobalKey(companyId), userId)
      pipeline.zrem(this.learnerWeeklyKey(companyId), userId)
      pipeline.zrem(this.creatorGlobalKey(companyId), userId)
      await pipeline.exec()
    } catch {
      // Safe no-op when Redis is offline
    }
  }

  async syncLearnerExp(companyId: string, userId: string, totalExp: number, deltaExp: number) {
    try {
      const pipeline = redis.pipeline()
      pipeline.zadd(this.learnerGlobalKey(companyId), totalExp, userId)
      const weeklyKey = this.learnerWeeklyKey(companyId)
      pipeline.zincrby(weeklyKey, deltaExp, userId)
      pipeline.expire(weeklyKey, 60 * 60 * 24 * 14)
      await pipeline.exec()
    } catch {
      // Redis unavailable: PostgreSQL remains the source of truth
    }
  }

  async syncCreatorExp(companyId: string, userId: string, totalExp: number) {
    try {
      await redis.zadd(this.creatorGlobalKey(companyId), totalExp, userId)
    } catch {
      // Fallback safely to PostgreSQL
    }
  }

  async recordQuizLeaderboard(params: {
    companyId: string
    quizId: string
    userId: string
    earnedExp: number
    scorePercentage: number
    durationSeconds: number
  }): Promise<number> {
    const composite = this.encodeQuizCompositeScore(
      params.earnedExp,
      params.scorePercentage,
      params.durationSeconds
    )

    try {
      const key = this.quizKey(params.companyId, params.quizId)
      await redis.zadd(key, composite, params.userId)
      const zeroBasedRank = await redis.zrevrank(key, params.userId)
      if (zeroBasedRank !== null) {
        return zeroBasedRank + 1
      }
    } catch {
      // Fallback to SQL rank calculation below
    }

    const attempts = await QuizAttempt.query()
      .where('company_id', params.companyId)
      .where('quiz_id', params.quizId)
      .where('status', 'submitted')
      .orderBy('earned_exp', 'desc')
      .orderBy('score_percentage', 'desc')
      .orderBy('duration_seconds', 'asc')
      .select('user_id')

    const idx = attempts.findIndex((a) => a.userId === params.userId)
    return idx >= 0 ? idx + 1 : attempts.length + 1
  }

  async getLearnerLeaderboard(
    companyId: string,
    scope: 'global' | 'weekly',
    locale: SupportedLocale,
    limit = 20
  ): Promise<LeaderboardEntry[]> {
    try {
      const key =
        scope === 'weekly' ? this.learnerWeeklyKey(companyId) : this.learnerGlobalKey(companyId)
      const raw = await redis.zrevrange(key, 0, limit - 1, 'WITHSCORES')

      if (raw.length > 0) {
        const userIds: string[] = []
        const scores = new Map<string, number>()
        for (let i = 0; i < raw.length; i += 2) {
          userIds.push(raw[i])
          scores.set(raw[i], Math.round(Number(raw[i + 1])))
        }

        const users = await User.query()
          .where('company_id', companyId)
          .where('is_active', true)
          .whereNull('deleted_at')
          .whereIn('id', userIds)
          .preload('learnerLevel')

        const userMap = new Map(users.map((u) => [u.id, u]))
        const entries: LeaderboardEntry[] = []
        for (const uid of userIds) {
          const u = userMap.get(uid)
          if (!u) continue
          entries.push({
            rank: entries.length + 1,
            userId: u.id,
            fullName: u.fullName,
            avatarR2Key: u.avatarR2Key,
            jobTitle: u.jobTitle,
            exp: scores.get(uid) ?? Number(u.learnerExp),
            levelName: u.learnerLevel ? u.learnerLevel.getLocalizedName(locale) : null,
            badgeColor: u.learnerLevel?.badgeColor ?? null,
          })
        }
        return entries
      }

      // Weekly leaderboard with zero activity this week should return empty, not all-time EXP
      if (scope === 'weekly') {
        return []
      }
    } catch {
      // Fallback to PostgreSQL query
    }

    if (scope === 'weekly') {
      return []
    }

    const users = await User.query()
      .where('company_id', companyId)
      .where('is_active', true)
      .whereNull('deleted_at')
      .preload('learnerLevel')
      .orderBy('learner_exp', 'desc')
      .limit(limit)

    return users.map((u, idx) => ({
      rank: idx + 1,
      userId: u.id,
      fullName: u.fullName,
      avatarR2Key: u.avatarR2Key,
      jobTitle: u.jobTitle,
      exp: Number(u.learnerExp),
      levelName: u.learnerLevel ? u.learnerLevel.getLocalizedName(locale) : null,
      badgeColor: u.learnerLevel?.badgeColor ?? null,
    }))
  }

  async getCreatorLeaderboard(
    companyId: string,
    locale: SupportedLocale,
    limit = 20
  ): Promise<LeaderboardEntry[]> {
    const users = await User.query()
      .where('company_id', companyId)
      .where('is_active', true)
      .whereNull('deleted_at')
      .whereIn('role', ['creator', 'company_admin', 'curator'])
      .preload('creatorLevel')
      .orderBy('creator_exp', 'desc')
      .limit(limit)

    return users.map((u, idx) => ({
      rank: idx + 1,
      userId: u.id,
      fullName: u.fullName,
      avatarR2Key: u.avatarR2Key,
      jobTitle: u.jobTitle,
      exp: Number(u.creatorExp),
      levelName: u.creatorLevel ? u.creatorLevel.getLocalizedName(locale) : null,
      badgeColor: u.creatorLevel?.badgeColor ?? null,
    }))
  }

  async getQuizLeaderboard(
    companyId: string,
    quizId: string,
    limit = 20
  ): Promise<QuizLeaderboardEntry[]> {
    const attempts = await QuizAttempt.query()
      .where('company_id', companyId)
      .where('quiz_id', quizId)
      .where('status', 'submitted')
      .preload('user')
      .orderBy('earned_exp', 'desc')
      .orderBy('score_percentage', 'desc')
      .orderBy('duration_seconds', 'asc')
      .limit(limit)

    return attempts.map((attempt, idx) => ({
      rank: idx + 1,
      userId: attempt.userId,
      fullName: attempt.user.fullName,
      avatarR2Key: attempt.user.avatarR2Key,
      scorePercentage: Number(attempt.scorePercentage),
      earnedExp: Number(attempt.earnedExp),
      durationSeconds: Number(attempt.durationSeconds ?? 0),
      submittedAt: attempt.submittedAt?.toISO() ?? null,
    }))
  }
}
