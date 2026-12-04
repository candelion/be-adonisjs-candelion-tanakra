import { DateTime } from 'luxon'
import Lesson from '#models/lesson'
import Course from '#models/course'
import LessonProgress from '#models/lesson_progress'
import CourseEnrollment from '#models/course_enrollment'
import Quiz from '#models/quiz'
import QuizAttempt from '#models/quiz_attempt'
import LessonCompleted from '#events/lesson_completed'
import CourseCompleted from '#events/course_completed'
import VexoraException from '#exceptions/vexora_exception'

/**
 * Anti-Cheat Milestone Tracking Service:
 * - Video: merges real watched intervals `[startSec, endSec]` from heartbeats (capping jumps),
 *   marks `videoCompleted = true` strictly when `uniqueWatchedSeconds / videoDurationSeconds >= 0.90`.
 * - PDF: tracks deduplicated opened pages `1..pdfTotalPages`,
 *   marks `pdfCompleted = true` strictly when 100% of pages have been opened.
 */
export default class ProgressService {
  /**
   * Merges overlapping/adjacent `[start, end]` intervals and computes exact unique watched seconds.
   */
  mergeWatchedSegments(
    existing: [number, number][],
    segmentStart: number,
    segmentEnd: number,
    maxVideoDuration: number
  ): { merged: [number, number][]; uniqueSeconds: number } {
    const start = Math.max(0, Math.min(Math.floor(segmentStart), maxVideoDuration))
    const end = Math.max(start, Math.min(Math.ceil(segmentEnd), maxVideoDuration))

    // Anti-cheat guard: ignore artificially large single-heartbeat spans (> 30s) from seeking
    const segments: [number, number][] = [...existing]
    if (end > start && end - start <= 30) {
      segments.push([start, end])
    }

    if (segments.length === 0) {
      return { merged: [], uniqueSeconds: 0 }
    }

    segments.sort((a, b) => a[0] - b[0])
    const merged: [number, number][] = [segments[0]]

    for (let i = 1; i < segments.length; i++) {
      const [curStart, curEnd] = segments[i]
      const last = merged[merged.length - 1]
      if (curStart <= last[1] + 1) {
        last[1] = Math.max(last[1], curEnd)
      } else {
        merged.push([curStart, curEnd])
      }
    }

    const uniqueSeconds = merged.reduce((sum, [s, e]) => sum + Math.max(0, e - s), 0)
    return { merged, uniqueSeconds }
  }

  private isLessonFullyCompleted(lesson: Lesson, progress: LessonProgress): boolean {
    if (lesson.contentType === 'video') {
      return progress.videoCompleted
    }
    if (lesson.contentType === 'pdf') {
      return progress.pdfCompleted
    }
    return progress.videoCompleted && progress.pdfCompleted
  }

  async recordVideoHeartbeat(params: {
    companyId: string
    userId: string
    lessonId: string
    currentSecond: number
    segmentStartSecond: number
    segmentEndSecond: number
  }) {
    const lesson = await Lesson.query()
      .where('id', params.lessonId)
      .where('company_id', params.companyId)
      .preload('course')
      .first()

    if (!lesson || !lesson.course || lesson.course.status !== 'published' || lesson.course.deletedAt) {
      throw new VexoraException('messages.course.not_published', {
        status: 404,
        code: 'E_COURSE_NOT_PUBLISHED',
      })
    }

    let existingEnrollment = await CourseEnrollment.query()
      .where('company_id', params.companyId)
      .where('user_id', params.userId)
      .where('course_id', lesson.courseId)
      .first()

    // Auto-enroll learner seamlessly when watching published company Short Reels from `/reels`
    if (!existingEnrollment && lesson.videoFormat === 'reel') {
      existingEnrollment = await CourseEnrollment.firstOrCreate(
        {
          companyId: params.companyId,
          userId: params.userId,
          courseId: lesson.courseId,
        },
        {
          progressPercentage: 0,
          completedLessonsCount: 0,
          averageQuizScore: 0,
          isCompleted: false,
          enrolledAt: DateTime.utc(),
          lastAccessedAt: DateTime.utc(),
        }
      )
      await Course.query().where('id', lesson.courseId).increment('enrolled_count', 1)
    }

    if (!existingEnrollment && !lesson.isPreview) {
      throw new VexoraException('messages.course.enrollment_required', {
        status: 403,
        code: 'E_ENROLLMENT_REQUIRED',
      })
    }

    const progress = await LessonProgress.firstOrCreate(
      { userId: params.userId, lessonId: lesson.id },
      {
        companyId: params.companyId,
        courseId: lesson.courseId,
        lastWatchedSecond: 0,
        uniqueWatchedSeconds: 0,
        watchedSegments: [],
        videoWatchPercentage: 0,
        videoCompleted: false,
        pdfPagesRead: [],
        lastPdfPage: 0,
        pdfReadPercentage: 0,
        pdfCompleted: false,
        isCompleted: false,
        expAwarded: false,
      }
    )

    const now = DateTime.utc()
    const totalDuration =
      Number(lesson.videoDurationSeconds || 0) > 0
        ? Number(lesson.videoDurationSeconds)
        : lesson.videoSource === 'youtube'
          ? 60
          : 1

    // Wall-clock anti-cheat rate check for uploaded Cloudflare Stream videos:
    // prevents scripting rapid-fire bursts (even 5-second spans) faster than 2x real-time playback.
    const requestedSpan = Math.max(
      0,
      Math.ceil(params.segmentEndSecond) - Math.floor(params.segmentStartSecond)
    )
    let acceptSegment = true
    if (
      lesson.videoSource !== 'youtube' &&
      progress.lastHeartbeatAt &&
      requestedSpan >= 2
    ) {
      const elapsedWallSeconds = Math.max(0, now.diff(progress.lastHeartbeatAt, 'seconds').seconds)
      const minRequiredElapsed = Math.max(1, requestedSpan * 0.45 - 1)
      if (elapsedWallSeconds < minRequiredElapsed) {
        acceptSegment = false
      }
    }

    const isYoutubeFullMark =
      lesson.videoSource === 'youtube' &&
      params.segmentStartSecond === 0 &&
      params.segmentEndSecond >= totalDuration

    const { merged, uniqueSeconds } = isYoutubeFullMark
      ? { merged: [[0, totalDuration]] as [number, number][], uniqueSeconds: totalDuration }
      : acceptSegment
        ? this.mergeWatchedSegments(
            Array.isArray(progress.watchedSegments) ? progress.watchedSegments : [],
            params.segmentStartSecond,
            params.segmentEndSecond,
            totalDuration
          )
        : {
            merged: Array.isArray(progress.watchedSegments) ? progress.watchedSegments : [],
            uniqueSeconds: Number(progress.uniqueWatchedSeconds || 0),
          }

    const watchPct = Math.min(100, Number(((uniqueSeconds / totalDuration) * 100).toFixed(2)))
    const wasAlreadyCompleted = progress.isCompleted

    progress.lastWatchedSecond = Math.min(
      Math.max(0, Math.floor(params.currentSecond)),
      totalDuration
    )
    progress.watchedSegments = merged
    progress.uniqueWatchedSeconds = uniqueSeconds
    progress.videoWatchPercentage = watchPct
    progress.lastHeartbeatAt = now

    if (!progress.videoCompleted && watchPct >= 90) {
      progress.videoCompleted = true
      progress.videoCompletedAt = now
    }

    if (!progress.isCompleted && this.isLessonFullyCompleted(lesson, progress)) {
      progress.isCompleted = true
      progress.completedAt = now
    }

    await progress.save()

    if (!wasAlreadyCompleted && progress.isCompleted && !progress.expAwarded) {
      progress.expAwarded = true
      await progress.save()

      await LessonCompleted.dispatch({
        companyId: params.companyId,
        userId: params.userId,
        courseId: lesson.courseId,
        lessonId: lesson.id,
        completedMedia: lesson.contentType === 'video_and_pdf' ? 'both' : 'video',
      })
    }

    const enrollment = existingEnrollment
      ? await this.recalculateCourseEnrollment(params.companyId, params.userId, lesson.courseId)
      : null

    return { progress, enrollment }
  }

  async recordPdfPageView(params: {
    companyId: string
    userId: string
    lessonId: string
    pageNumber: number
  }) {
    const lesson = await Lesson.query()
      .where('id', params.lessonId)
      .where('company_id', params.companyId)
      .preload('course')
      .first()

    if (!lesson || !lesson.course || lesson.course.status !== 'published' || lesson.course.deletedAt) {
      throw new VexoraException('messages.course.not_published', {
        status: 404,
        code: 'E_COURSE_NOT_PUBLISHED',
      })
    }

    let existingEnrollment = await CourseEnrollment.query()
      .where('company_id', params.companyId)
      .where('user_id', params.userId)
      .where('course_id', lesson.courseId)
      .first()

    // Auto-enroll learner seamlessly when watching published company Short Reels from `/reels`
    if (!existingEnrollment && lesson.videoFormat === 'reel') {
      existingEnrollment = await CourseEnrollment.firstOrCreate(
        {
          companyId: params.companyId,
          userId: params.userId,
          courseId: lesson.courseId,
        },
        {
          progressPercentage: 0,
          completedLessonsCount: 0,
          averageQuizScore: 0,
          isCompleted: false,
          enrolledAt: DateTime.utc(),
          lastAccessedAt: DateTime.utc(),
        }
      )
      await Course.query().where('id', lesson.courseId).increment('enrolled_count', 1)
    }

    if (!existingEnrollment && !lesson.isPreview) {
      throw new VexoraException('messages.course.enrollment_required', {
        status: 403,
        code: 'E_ENROLLMENT_REQUIRED',
      })
    }

    const progress = await LessonProgress.firstOrCreate(
      { userId: params.userId, lessonId: lesson.id },
      {
        companyId: params.companyId,
        courseId: lesson.courseId,
        lastWatchedSecond: 0,
        uniqueWatchedSeconds: 0,
        watchedSegments: [],
        videoWatchPercentage: 0,
        videoCompleted: false,
        pdfPagesRead: [],
        lastPdfPage: 0,
        pdfReadPercentage: 0,
        pdfCompleted: false,
        isCompleted: false,
        expAwarded: false,
      }
    )

    const totalPages = Math.max(1, Number(lesson.pdfTotalPages || 1))
    const clampedPage = Math.max(1, Math.min(Math.floor(params.pageNumber), totalPages))

    const existingPages = new Set<number>(
      Array.isArray(progress.pdfPagesRead) ? progress.pdfPagesRead : []
    )
    existingPages.add(clampedPage)
    const sortedPages = Array.from(existingPages).sort((a, b) => a - b)

    const readPct = Math.min(100, Number(((sortedPages.length / totalPages) * 100).toFixed(2)))
    const wasAlreadyCompleted = progress.isCompleted

    progress.pdfPagesRead = sortedPages
    progress.lastPdfPage = clampedPage
    progress.pdfReadPercentage = readPct
    progress.lastHeartbeatAt = DateTime.utc()

    if (!progress.pdfCompleted && sortedPages.length >= totalPages) {
      progress.pdfCompleted = true
      progress.pdfCompletedAt = DateTime.utc()
    }

    if (!progress.isCompleted && this.isLessonFullyCompleted(lesson, progress)) {
      progress.isCompleted = true
      progress.completedAt = DateTime.utc()
    }

    await progress.save()

    if (!wasAlreadyCompleted && progress.isCompleted && !progress.expAwarded) {
      progress.expAwarded = true
      await progress.save()

      await LessonCompleted.dispatch({
        companyId: params.companyId,
        userId: params.userId,
        courseId: lesson.courseId,
        lessonId: lesson.id,
        completedMedia: lesson.contentType === 'video_and_pdf' ? 'both' : 'pdf',
      })
    }

    const enrollment = existingEnrollment
      ? await this.recalculateCourseEnrollment(params.companyId, params.userId, lesson.courseId)
      : null

    return { progress, enrollment }
  }

  /**
   * Recomputes course progress percentage, average quiz score across ALL required quizzes,
   * and dispatches `CourseCompleted` when 100% of lessons are finished.
   */
  async recalculateCourseEnrollment(companyId: string, userId: string, courseId: string) {
    const course = await Course.query()
      .where('id', courseId)
      .where('company_id', companyId)
      .where('status', 'published')
      .whereNull('deleted_at')
      .firstOrFail()

    const enrollment = await CourseEnrollment.query()
      .where('company_id', companyId)
      .where('user_id', userId)
      .where('course_id', courseId)
      .first()

    if (!enrollment) {
      return null
    }

    const totalLessons = await Lesson.query()
      .where('company_id', companyId)
      .where('course_id', courseId)
      .count('* as total')
      .first()

    const totalCount = Number(totalLessons?.$extras.total ?? 0)

    const completedLessons = await LessonProgress.query()
      .where('company_id', companyId)
      .where('user_id', userId)
      .where('course_id', courseId)
      .where('is_completed', true)
      .count('* as total')
      .first()

    const completedCount = Number(completedLessons?.$extras.total ?? 0)
    const progressPct =
      totalCount > 0 ? Math.min(100, Number(((completedCount / totalCount) * 100).toFixed(2))) : 0

    // Compute average quiz score across ALL quizzes in this course (unsubmitted quizzes count as 0)
    const [totalQuizzesRow, quizAttempts] = await Promise.all([
      Quiz.query()
        .where('company_id', companyId)
        .where('course_id', courseId)
        .count('* as total')
        .first(),
      QuizAttempt.query()
        .where('quiz_attempts.company_id', companyId)
        .where('quiz_attempts.user_id', userId)
        .where('quiz_attempts.status', 'submitted')
        .join('quizzes', 'quizzes.id', 'quiz_attempts.quiz_id')
        .where('quizzes.course_id', courseId)
        .select('quiz_attempts.score_percentage'),
    ])

    const totalQuizzesCount = Number(totalQuizzesRow?.$extras.total ?? 0)
    const avgQuizScore =
      totalQuizzesCount > 0
        ? Number(
            (
              quizAttempts.reduce((sum, a) => sum + Number(a.scorePercentage), 0) /
              totalQuizzesCount
            ).toFixed(2)
          )
        : 100

    enrollment.completedLessonsCount = completedCount
    enrollment.progressPercentage = progressPct
    enrollment.averageQuizScore = avgQuizScore
    enrollment.lastAccessedAt = DateTime.utc()

    const newlyCompleted = !enrollment.isCompleted && totalCount > 0 && completedCount >= totalCount
    if (newlyCompleted) {
      enrollment.isCompleted = true
      enrollment.completedAt = DateTime.utc()
    }

    await enrollment.save()

    if (newlyCompleted) {
      await Course.query().where('id', courseId).increment('completed_count', 1)

      await CourseCompleted.dispatch({
        companyId,
        userId,
        creatorId: course.creatorId,
        courseId: course.id,
        courseTitle: course.title,
        averageQuizScore: avgQuizScore,
      })
    }

    return enrollment
  }
}
