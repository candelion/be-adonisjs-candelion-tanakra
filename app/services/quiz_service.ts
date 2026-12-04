import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import redis from '@adonisjs/redis/services/main'
import Quiz from '#models/quiz'
import QuizAttempt from '#models/quiz_attempt'
import QuizAnswer from '#models/quiz_answer'
import Course from '#models/course'
import CourseEnrollment from '#models/course_enrollment'
import QuizSubmitted from '#events/quiz_submitted'
import LeaderboardService from '#services/leaderboard_service'
import ProgressService from '#services/progress_service'
import QueueService from '#services/queue_service'
import VexoraException from '#exceptions/vexora_exception'

export interface SubmittedAnswerInput {
  questionId: string
  selectedOptionKey: string | null
}

/**
 * Strict One-Attempt Quiz & Instant Explanation Engine:
 * - Enforces 1x lifetime attempt using BOTH Redis distributed lock (`SET NX`)
 *   and PostgreSQL `UNIQUE(quiz_id, user_id)`.
 * - Locks `quiz_attempts.status` to `submitted` permanently upon submission.
 * - Immediately returns score, total earned EXP, Quiz Leaderboard rank (with fastest duration tie-breaker),
 *   and every question with user's choice, correct option key, and mandatory Creator `explanation`.
 */
export default class QuizService {
  private leaderboardService = new LeaderboardService()
  private progressService = new ProgressService()
  private queues = new QueueService()

  private lockKey(companyId: string, quizId: string, userId: string) {
    return `quiz:attempt:lock:${companyId}:${quizId}:${userId}`
  }

  private async assertQuizAccess(companyId: string, userId: string, courseId: string) {
    const course = await Course.query()
      .where('id', courseId)
      .where('company_id', companyId)
      .where('status', 'published')
      .whereNull('deleted_at')
      .first()

    if (!course) {
      throw new VexoraException('messages.course.not_published', {
        status: 404,
        code: 'E_COURSE_NOT_PUBLISHED',
      })
    }

    const enrollment = await CourseEnrollment.query()
      .where('company_id', companyId)
      .where('user_id', userId)
      .where('course_id', courseId)
      .first()

    if (!enrollment) {
      throw new VexoraException('messages.course.enrollment_required', {
        status: 403,
        code: 'E_ENROLLMENT_REQUIRED',
      })
    }
  }

  /**
   * Starts (or safely resumes an active `in_progress`) lifetime single quiz attempt
   * and returns questions WITHOUT answers or explanations.
   */
  async startAttempt(companyId: string, userId: string, quizId: string) {
    const quiz = await Quiz.query()
      .where('id', quizId)
      .where('company_id', companyId)
      .preload('questions', (q) => q.orderBy('order_index', 'asc'))
      .first()

    if (!quiz) {
      throw new VexoraException('messages.tenant.not_found', {
        status: 404,
        code: 'E_QUIZ_NOT_FOUND',
      })
    }

    await this.assertQuizAccess(companyId, userId, quiz.courseId)

    if (quiz.questions.length === 0) {
      throw new VexoraException('messages.quiz.no_questions', {
        status: 422,
        code: 'E_QUIZ_EMPTY',
      })
    }

    // Check existing attempt first
    const existing = await QuizAttempt.query()
      .where('company_id', companyId)
      .where('quiz_id', quiz.id)
      .where('user_id', userId)
      .first()

    if (existing) {
      if (existing.status === 'in_progress') {
        const elapsed = Math.max(
          0,
          Math.round(DateTime.utc().diff(existing.startedAt, 'seconds').seconds)
        )
        const remainingSeconds = quiz.timeLimitSeconds
          ? Math.max(0, Number(quiz.timeLimitSeconds) - elapsed)
          : null

        if (remainingSeconds === null || remainingSeconds > 0) {
          return {
            attemptId: existing.id,
            quizId: quiz.id,
            title: quiz.title,
            description: quiz.description,
            passingScore: quiz.passingScore,
            timeLimitSeconds: quiz.timeLimitSeconds,
            remainingSeconds,
            startedAt: existing.startedAt.toISO(),
            resumed: true,
            questions: quiz.questions.map((q) => ({
              id: q.id,
              orderIndex: q.orderIndex,
              questionText: q.questionText,
              options: q.options,
              expReward: q.expReward,
            })),
          }
        }

        await this.finalizeExpiredAttempt(companyId, userId, quiz, existing)
      }

      throw new VexoraException('messages.quiz.already_attempted', {
        status: 409,
        code: 'E_QUIZ_ALREADY_ATTEMPTED',
      })
    }

    // Distributed Redis NX lock preventing double-click race conditions
    let acquiredRedisLock = false
    try {
      const acquired = await redis.set(
        this.lockKey(companyId, quiz.id, userId),
        '1',
        'EX',
        60 * 60 * 24,
        'NX'
      )
      if (!acquired) {
        throw new VexoraException('messages.quiz.already_attempted', {
          status: 409,
          code: 'E_QUIZ_ALREADY_ATTEMPTED',
        })
      }
      acquiredRedisLock = true
    } catch (err) {
      if (err instanceof VexoraException) throw err
      // If Redis is offline, PostgreSQL UNIQUE(quiz_id, user_id) still enforces strict 1x attempt
    }

    let attempt: QuizAttempt
    try {
      attempt = await QuizAttempt.create({
        companyId,
        quizId: quiz.id,
        userId,
        status: 'in_progress',
        startedAt: DateTime.utc(),
        scorePercentage: 0,
        correctCount: 0,
        totalQuestions: quiz.questions.length,
        earnedExp: 0,
        isPassed: false,
      })
    } catch {
      if (acquiredRedisLock) {
        await redis.del(this.lockKey(companyId, quiz.id, userId)).catch(() => {})
      }
      throw new VexoraException('messages.quiz.already_attempted', {
        status: 409,
        code: 'E_QUIZ_ALREADY_ATTEMPTED',
      })
    }

    return {
      attemptId: attempt.id,
      quizId: quiz.id,
      title: quiz.title,
      description: quiz.description,
      passingScore: quiz.passingScore,
      timeLimitSeconds: quiz.timeLimitSeconds,
      remainingSeconds: quiz.timeLimitSeconds ?? null,
      startedAt: attempt.startedAt.toISO(),
      resumed: false,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        orderIndex: q.orderIndex,
        questionText: q.questionText,
        options: q.options,
        expReward: q.expReward,
      })),
    }
  }

  /**
   * Permanently submits and locks the user's single attempt, grades all answers,
   * updates Quiz Leaderboard, emits `QuizSubmitted`, and returns full instant explanations.
   */
  async submitAttempt(
    companyId: string,
    userId: string,
    quizId: string,
    answers: SubmittedAnswerInput[]
  ) {
    const quiz = await Quiz.query()
      .where('id', quizId)
      .where('company_id', companyId)
      .preload('questions', (q) => q.orderBy('order_index', 'asc'))
      .first()

    if (!quiz) {
      throw new VexoraException('messages.tenant.not_found', {
        status: 404,
        code: 'E_QUIZ_NOT_FOUND',
      })
    }

    await this.assertQuizAccess(companyId, userId, quiz.courseId)

    const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOptionKey]))
    const submittedAt = DateTime.utc()

    let finalAttempt!: QuizAttempt
    let durationSeconds = 0
    let correctCount = 0
    let earnedExp = 0
    let scorePercentage = 0
    let isPassed = false

    const reviewItems: {
      questionId: string
      orderIndex: number
      questionText: string
      options: { key: string; text: string }[]
      selectedOptionKey: string | null
      correctOptionKey: string
      isCorrect: boolean
      earnedExp: number
      explanation: string
    }[] = []

    await db.transaction(async (trx) => {
      const attempt = await QuizAttempt.query({ client: trx })
        .where('company_id', companyId)
        .where('quiz_id', quiz.id)
        .where('user_id', userId)
        .forUpdate()
        .first()

      if (!attempt) {
        throw new VexoraException('messages.quiz.not_started', {
          status: 400,
          code: 'E_QUIZ_NOT_STARTED',
        })
      }

      if (attempt.status === 'submitted') {
        throw new VexoraException('messages.quiz.already_submitted', {
          status: 409,
          code: 'E_QUIZ_ALREADY_SUBMITTED',
        })
      }

      durationSeconds = Math.max(
        1,
        Math.round(submittedAt.diff(attempt.startedAt, 'seconds').seconds)
      )

      // Enforce quiz time limit (with 15-second network latency grace window):
      // auto-finalize expired attempts with 0 score instead of deadlocking the user forever
      const isExpired = Boolean(
        quiz.timeLimitSeconds && durationSeconds > Number(quiz.timeLimitSeconds) + 15
      )
      if (isExpired) {
        durationSeconds = Number(quiz.timeLimitSeconds)
      }

      for (const question of quiz.questions) {
        const selectedKey = isExpired ? null : (answerMap.get(question.id) ?? null)
        const isCorrect =
          !isExpired &&
          selectedKey !== null &&
          selectedKey.trim().toUpperCase() === question.correctOptionKey.trim().toUpperCase()
        const questionExp = isCorrect ? Number(question.expReward) : 0

        if (isCorrect) {
          correctCount += 1
          earnedExp += questionExp
        }

        await QuizAnswer.create(
          {
            companyId,
            quizAttemptId: attempt.id,
            quizQuestionId: question.id,
            selectedOptionKey: selectedKey,
            isCorrect,
            earnedExp: questionExp,
          },
          { client: trx }
        )

        reviewItems.push({
          questionId: question.id,
          orderIndex: question.orderIndex,
          questionText: question.questionText,
          options: question.options,
          selectedOptionKey: selectedKey,
          correctOptionKey: question.correctOptionKey,
          isCorrect,
          earnedExp: questionExp,
          explanation: question.explanation,
        })
      }

      const totalQuestions = quiz.questions.length
      scorePercentage =
        totalQuestions > 0 ? Number(((correctCount / totalQuestions) * 100).toFixed(2)) : 0
      isPassed = scorePercentage >= Number(quiz.passingScore)

      attempt.status = 'submitted'
      attempt.submittedAt = submittedAt
      attempt.durationSeconds = durationSeconds
      attempt.scorePercentage = scorePercentage
      attempt.correctCount = correctCount
      attempt.totalQuestions = totalQuestions
      attempt.earnedExp = earnedExp
      attempt.isPassed = isPassed
      await attempt.useTransaction(trx).save()

      finalAttempt = attempt
    })

    // Update Quiz-Specific Leaderboard (Highest EXP/Score, Tie-Breaker: Fastest duration ASC)
    const leaderboardRank = await this.leaderboardService.recordQuizLeaderboard({
      companyId,
      quizId: quiz.id,
      userId,
      earnedExp,
      scorePercentage,
      durationSeconds,
    })

    // Recalculate course average quiz score and enqueue certificate if course lessons are already 100% done
    const updatedEnrollment = await this.progressService.recalculateCourseEnrollment(
      companyId,
      userId,
      quiz.courseId
    )
    if (updatedEnrollment?.isCompleted) {
      void this.queues.enqueueCertificateGeneration({
        companyId,
        userId,
        courseId: quiz.courseId,
      })
    }

    // Emit QuizSubmitted domain event for Gamification EXP, Behavior Matrix, and #1 Rank Feed Post
    await QuizSubmitted.dispatch({
      companyId,
      userId,
      courseId: quiz.courseId,
      lessonId: quiz.lessonId,
      quizId: quiz.id,
      quizTitle: quiz.title,
      attemptId: finalAttempt.id,
      scorePercentage,
      earnedExp,
      durationSeconds,
      isPassed,
      leaderboardRank,
    })

    return {
      attemptId: finalAttempt.id,
      quizId: quiz.id,
      status: finalAttempt.status,
      scorePercentage,
      correctCount,
      totalQuestions: quiz.questions.length,
      earnedExp,
      isPassed,
      durationSeconds,
      leaderboardRank,
      submittedAt: submittedAt.toISO(),
      questions: reviewItems,
    }
  }

  /**
   * Auto-finalizes an expired `in_progress` attempt as `submitted` (score 0) so the learner
   * can view explanations via `/review` and isn't permanently blocked from course completion.
   */
  private async finalizeExpiredAttempt(
    companyId: string,
    userId: string,
    quiz: Quiz,
    attempt: QuizAttempt
  ) {
    const deadline = quiz.timeLimitSeconds
      ? attempt.startedAt.plus({ seconds: Number(quiz.timeLimitSeconds) })
      : DateTime.utc()

    await db.transaction(async (trx) => {
      const locked = await QuizAttempt.query({ client: trx })
        .where('id', attempt.id)
        .forUpdate()
        .first()
      if (!locked || locked.status === 'submitted') return

      for (const question of quiz.questions) {
        await QuizAnswer.create(
          {
            companyId,
            quizAttemptId: locked.id,
            quizQuestionId: question.id,
            selectedOptionKey: null,
            isCorrect: false,
            earnedExp: 0,
          },
          { client: trx }
        )
      }

      locked.status = 'submitted'
      locked.submittedAt = deadline
      locked.durationSeconds = Number(quiz.timeLimitSeconds ?? 0)
      locked.scorePercentage = 0
      locked.correctCount = 0
      locked.totalQuestions = quiz.questions.length
      locked.earnedExp = 0
      locked.isPassed = false
      await locked.useTransaction(trx).save()
    })

    await this.progressService.recalculateCourseEnrollment(companyId, userId, quiz.courseId)
  }

  /**
   * Returns a previously submitted attempt together with all explanations (for review-only mode).
   */
  async getSubmittedReview(companyId: string, userId: string, quizId: string) {
    const attempt = await QuizAttempt.query()
      .where('company_id', companyId)
      .where('quiz_id', quizId)
      .where('user_id', userId)
      .where('status', 'submitted')
      .preload('answers', (q) => q.preload('question'))
      .first()

    if (!attempt) {
      return null
    }

    const leaderboard = await this.leaderboardService.getQuizLeaderboard(companyId, quizId, 100)
    const rankEntry = leaderboard.find((l) => l.userId === userId)

    return {
      attemptId: attempt.id,
      quizId: attempt.quizId,
      status: attempt.status,
      scorePercentage: Number(attempt.scorePercentage),
      correctCount: attempt.correctCount,
      totalQuestions: attempt.totalQuestions,
      earnedExp: attempt.earnedExp,
      isPassed: attempt.isPassed,
      durationSeconds: attempt.durationSeconds,
      leaderboardRank: rankEntry?.rank ?? null,
      submittedAt: attempt.submittedAt?.toISO() ?? null,
      questions: attempt.answers
        .sort((a, b) => a.question.orderIndex - b.question.orderIndex)
        .map((ans) => ({
          questionId: ans.quizQuestionId,
          orderIndex: ans.question.orderIndex,
          questionText: ans.question.questionText,
          options: ans.question.options,
          selectedOptionKey: ans.selectedOptionKey,
          correctOptionKey: ans.question.correctOptionKey,
          isCorrect: ans.isCorrect,
          earnedExp: ans.earnedExp,
          explanation: ans.question.explanation,
        })),
    }
  }
}
