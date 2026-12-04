import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import Course from '#models/course'
import Lesson from '#models/lesson'
import CourseEnrollment from '#models/course_enrollment'
import LessonProgress from '#models/lesson_progress'
import QuizAttempt from '#models/quiz_attempt'
import CloudflareStreamService from '#services/cloudflare_stream_service'
import CloudflareR2Service from '#services/cloudflare_r2_service'
import ProgressService from '#services/progress_service'
import { pdfPageProgressValidator, videoHeartbeatValidator } from '#validators/course'
import VexoraException from '#exceptions/vexora_exception'

/**
 * Learner Catalog, Course Player, Signed Video Playback & Anti-Cheat Milestone Tracking Controller.
 */
export default class LearningController {
  private streamService = new CloudflareStreamService()
  private r2Service = new CloudflareR2Service()
  private progressService = new ProgressService()

  /**
   * GET /api/v1/reels
   * YouTube Shorts/Reels-style vertical portrait feed (9:16, max 2 minutes)
   * across all published company courses.
   */
  async reelsFeed({ auth, tenantCompanyId, locale }: HttpContext) {
    const user = auth.getUserOrFail()

    const lessons = await Lesson.query()
      .where('lessons.company_id', tenantCompanyId!)
      .where('lessons.video_format', 'reel')
      .where((builder) => {
        builder.whereNotNull('lessons.stream_video_uid').orWhereNotNull('lessons.youtube_video_id')
      })
      .whereHas('course', (courseQ) => {
        courseQ.where('status', 'published').whereNull('deleted_at')
      })
      .preload('course', (courseQ) => {
        courseQ.preload('creator').preload('knowledgeCategories')
      })
      .preload('chapter')
      .orderBy('lessons.created_at', 'desc')

    const lessonIds = lessons.map((l) => l.id)
    const progresses =
      lessonIds.length > 0
        ? await LessonProgress.query()
            .where('company_id', tenantCompanyId!)
            .where('user_id', user.id)
            .whereIn('lesson_id', lessonIds)
        : []

    const progressMap = new Map(progresses.map((p) => [p.lessonId, p]))

    return {
      success: true,
      data: lessons.map((lesson) => {
        const p = progressMap.get(lesson.id)
        const source = lesson.videoSource ?? (lesson.youtubeVideoId ? 'youtube' : 'cloudflare_stream')
        const playback =
          source === 'cloudflare_stream' && lesson.streamVideoUid
            ? this.streamService.generateSignedPlayback(lesson.streamVideoUid)
            : null

        return {
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          videoSource: source,
          videoFormat: lesson.videoFormat,
          videoAspectRatio: lesson.videoAspectRatio ?? '9:16',
          durationSeconds: Number(lesson.videoDurationSeconds || 0),
          streamPlayback: playback,
          youtubeUrl: lesson.youtubeUrl,
          youtubeVideoId: lesson.youtubeVideoId,
          youtubeEmbedUrl: lesson.youtubeVideoId
            ? `https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}?rel=0&modestbranding=1&playsinline=1`
            : null,
          course: {
            id: lesson.course.id,
            title: lesson.course.title,
            slug: lesson.course.slug,
            creator: {
              id: lesson.course.creator.id,
              fullName: lesson.course.creator.fullName,
              jobTitle: lesson.course.creator.jobTitle,
            },
            knowledgeCategories: lesson.course.knowledgeCategories.map((cat) => ({
              id: cat.id,
              name: cat.getLocalizedName(locale),
              colorHex: cat.colorHex,
            })),
          },
          chapterTitle: lesson.chapter?.title ?? null,
          progress: p
            ? {
                lastWatchedSecond: p.lastWatchedSecond,
                videoWatchPercentage: Number(p.videoWatchPercentage),
                videoCompleted: p.videoCompleted,
              }
            : null,
        }
      }),
    }
  }

  /**
   * GET /api/v1/courses
   * Published company courses filterable by dynamic Knowledge Category ID & search query.
   */
  async catalog({ tenantCompanyId, request, locale }: HttpContext) {
    const categoryId = request.input('knowledgeCategoryId') as string | undefined
    const search = (request.input('search') as string | undefined)?.trim()

    const query = Course.query()
      .where('company_id', tenantCompanyId!)
      .where('status', 'published')
      .whereNull('deleted_at')
      .preload('creator')
      .preload('knowledgeCategories')
      .orderBy('published_at', 'desc')

    if (categoryId) {
      query.whereHas('knowledgeCategories', (q) => {
        q.where('knowledge_categories.id', categoryId)
      })
    }

    if (search) {
      query.where((builder) => {
        builder.whereILike('title', `%${search}%`).orWhereILike('description', `%${search}%`)
      })
    }

    const courses = await query

    return {
      success: true,
      data: courses.map((course) => ({
        id: course.id,
        title: course.title,
        slug: course.slug,
        description: course.description,
        thumbnailUrl: course.thumbnailR2Key
          ? this.r2Service.getPublicUrl(course.thumbnailR2Key)
          : null,
        hasCertificate: course.hasCertificate,
        passingGrade: course.passingGrade,
        totalLessonsCount: course.totalLessonsCount,
        totalDurationSeconds: course.totalDurationSeconds,
        enrolledCount: course.enrolledCount,
        creator: {
          id: course.creator.id,
          fullName: course.creator.fullName,
          avatarR2Key: course.creator.avatarR2Key,
        },
        knowledgeCategories: course.knowledgeCategories.map((cat) => ({
          id: cat.id,
          slug: cat.slug,
          name: cat.getLocalizedName(locale),
          colorHex: cat.colorHex,
        })),
      })),
    }
  }

  /**
   * GET /api/v1/courses/:courseId
   * Full Learning Player syllabus with enrollment state, per-lesson resume/completion milestones, and quiz lock status.
   */
  async show({ auth, tenantCompanyId, params, locale }: HttpContext) {
    const user = auth.getUserOrFail()

    const course = await Course.query()
      .where('id', params.courseId)
      .where('company_id', tenantCompanyId!)
      .where('status', 'published')
      .whereNull('deleted_at')
      .preload('creator')
      .preload('knowledgeCategories')
      .preload('chapters', (chQuery) => {
        chQuery.orderBy('order_index', 'asc').preload('lessons', (lQuery) => {
          lQuery.orderBy('order_index', 'asc').preload('quiz')
        })
      })
      .first()

    if (!course) {
      throw new VexoraException('messages.course.not_published', { status: 404 })
    }

    const [enrollment, progresses, quizAttempts] = await Promise.all([
      CourseEnrollment.query()
        .where('company_id', tenantCompanyId!)
        .where('user_id', user.id)
        .where('course_id', course.id)
        .first(),
      LessonProgress.query()
        .where('company_id', tenantCompanyId!)
        .where('user_id', user.id)
        .where('course_id', course.id),
      QuizAttempt.query()
        .where('company_id', tenantCompanyId!)
        .where('user_id', user.id)
        .whereIn(
          'quiz_id',
          course.chapters.flatMap(
            (c) => c.lessons.map((l) => l.quiz?.id).filter(Boolean) as string[]
          )
        ),
    ])

    const progressMap = new Map(progresses.map((p) => [p.lessonId, p]))
    const attemptMap = new Map(quizAttempts.map((a) => [a.quizId, a]))

    return {
      success: true,
      data: {
        id: course.id,
        title: course.title,
        description: course.description,
        hasCertificate: course.hasCertificate,
        passingGrade: course.passingGrade,
        totalLessonsCount: course.totalLessonsCount,
        totalDurationSeconds: course.totalDurationSeconds,
        knowledgeCategories: course.knowledgeCategories.map((cat) => ({
          id: cat.id,
          name: cat.getLocalizedName(locale),
          colorHex: cat.colorHex,
        })),
        enrollment,
        chapters: course.chapters.map((chapter) => ({
          id: chapter.id,
          title: chapter.title,
          orderIndex: chapter.orderIndex,
          lessons: chapter.lessons.map((lesson) => {
            const p = progressMap.get(lesson.id)
            const attempt = lesson.quiz ? attemptMap.get(lesson.quiz.id) : null
            const canAccessMedia = Boolean(enrollment || lesson.isPreview)
            return {
              id: lesson.id,
              title: lesson.title,
              description: lesson.description,
              orderIndex: lesson.orderIndex,
              contentType: lesson.contentType,
              isPreview: lesson.isPreview,
              videoSource:
                lesson.videoSource ??
                (lesson.youtubeVideoId
                  ? 'youtube'
                  : lesson.streamVideoUid
                    ? 'cloudflare_stream'
                    : null),
              videoFormat: lesson.videoFormat ?? 'standard',
              videoAspectRatio:
                lesson.videoAspectRatio ?? (lesson.videoFormat === 'reel' ? '9:16' : '16:9'),
              videoDurationSeconds: lesson.videoDurationSeconds,
              hasVideo: Boolean(lesson.streamVideoUid || lesson.youtubeVideoId),
              youtubeUrl: canAccessMedia ? lesson.youtubeUrl : null,
              youtubeVideoId: canAccessMedia ? lesson.youtubeVideoId : null,
              youtubeEmbedUrl:
                canAccessMedia && lesson.youtubeVideoId
                  ? `https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}?rel=0&modestbranding=1&playsinline=1`
                  : null,
              pdfUrl:
                canAccessMedia && lesson.r2PdfKey
                  ? this.r2Service.getPublicUrl(lesson.r2PdfKey)
                  : null,
              pdfOriginalFilename: lesson.pdfOriginalFilename,
              fileSizeBytes: Number(lesson.fileSizeBytes || 0),
              pdfTotalPages: lesson.pdfTotalPages,
              progress: p
                ? {
                    lastWatchedSecond: p.lastWatchedSecond,
                    videoWatchPercentage: Number(p.videoWatchPercentage),
                    videoCompleted: p.videoCompleted,
                    pdfPagesRead: p.pdfPagesRead,
                    pdfReadPercentage: Number(p.pdfReadPercentage),
                    pdfCompleted: p.pdfCompleted,
                    isCompleted: p.isCompleted,
                  }
                : null,
              quiz: lesson.quiz
                ? {
                    id: lesson.quiz.id,
                    title: lesson.quiz.title,
                    passingScore: lesson.quiz.passingScore,
                    timeLimitSeconds: lesson.quiz.timeLimitSeconds,
                    attemptStatus: attempt?.status ?? 'not_started',
                    attemptScore: attempt ? Number(attempt.scorePercentage) : null,
                  }
                : null,
            }
          }),
        })),
      },
    }
  }

  async enroll({ auth, tenantCompanyId, params, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    const course = await Course.query()
      .where('id', params.courseId)
      .where('company_id', tenantCompanyId!)
      .where('status', 'published')
      .whereNull('deleted_at')
      .first()

    if (!course) {
      throw new VexoraException('messages.course.not_published', { status: 404 })
    }

    const existing = await CourseEnrollment.query()
      .where('company_id', tenantCompanyId!)
      .where('user_id', user.id)
      .where('course_id', course.id)
      .first()

    if (existing) {
      return { success: true, message: i18n.t('messages.course.enrolled'), data: existing }
    }

    const enrollment = await db.transaction(async (trx) => {
      const created = await CourseEnrollment.create(
        {
          companyId: tenantCompanyId!,
          userId: user.id,
          courseId: course.id,
          enrolledAt: DateTime.utc(),
          lastAccessedAt: DateTime.utc(),
        },
        { client: trx }
      )
      await Course.query({ client: trx }).where('id', course.id).increment('enrolled_count', 1)
      return created
    })

    return {
      success: true,
      message: i18n.t('messages.course.enrolled'),
      data: enrollment,
    }
  }

  /**
   * GET /api/v1/lessons/:lessonId/playback
   * Issues a short-lived Cloudflare Stream Signed HLS Playback Token + resume second.
   * Strictly enforces published course status and enrollment (unless lesson is marked preview).
   */
  async getSignedVideoPlayback({ auth, tenantCompanyId, params }: HttpContext) {
    const user = auth.getUserOrFail()
    const lesson = await Lesson.query()
      .where('id', params.lessonId)
      .where('company_id', tenantCompanyId!)
      .preload('course')
      .first()

    if (!lesson || (!lesson.streamVideoUid && !lesson.youtubeVideoId)) {
      throw new VexoraException('messages.tenant.not_found', { status: 404 })
    }

    if (!lesson.course || lesson.course.status !== 'published' || lesson.course.deletedAt) {
      throw new VexoraException('messages.course.not_published', { status: 404 })
    }

    if (!lesson.isPreview) {
      const enrollment = await CourseEnrollment.query()
        .where('company_id', tenantCompanyId!)
        .where('user_id', user.id)
        .where('course_id', lesson.courseId)
        .first()

      if (!enrollment) {
        throw new VexoraException('messages.course.enrollment_required', {
          status: 403,
          code: 'E_ENROLLMENT_REQUIRED',
        })
      }
    }

    const progress = await LessonProgress.query()
      .where('user_id', user.id)
      .where('lesson_id', lesson.id)
      .first()

    const source = lesson.videoSource ?? (lesson.youtubeVideoId ? 'youtube' : 'cloudflare_stream')
    const playback =
      source === 'cloudflare_stream' && lesson.streamVideoUid
        ? this.streamService.generateSignedPlayback(lesson.streamVideoUid)
        : null

    return {
      success: true,
      data: {
        videoSource: source,
        videoFormat: lesson.videoFormat ?? 'standard',
        videoAspectRatio:
          lesson.videoAspectRatio ?? (lesson.videoFormat === 'reel' ? '9:16' : '16:9'),
        ...(playback ?? {
          streamVideoUid: null,
          token: null,
          expiresAt: null,
          hlsUrl: null,
          iframeUrl: null,
        }),
        youtubeUrl: lesson.youtubeUrl,
        youtubeVideoId: lesson.youtubeVideoId,
        youtubeEmbedUrl: lesson.youtubeVideoId
          ? `https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}?rel=0&modestbranding=1&playsinline=1`
          : null,
        durationSeconds: lesson.videoDurationSeconds,
        resumeAtSecond: progress?.lastWatchedSecond ?? 0,
      },
    }
  }

  /**
   * POST /api/v1/lessons/:lessonId/progress/video
   * Periodic anti-cheat video heartbeat (auto-completes at >= 90% unique watched seconds).
   */
  async recordVideoHeartbeat({ auth, tenantCompanyId, params, request, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(videoHeartbeatValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const result = await this.progressService.recordVideoHeartbeat({
      companyId: tenantCompanyId!,
      userId: user.id,
      lessonId: params.lessonId,
      currentSecond: payload.currentSecond,
      segmentStartSecond: payload.segmentStartSecond,
      segmentEndSecond: payload.segmentEndSecond,
    })

    return { success: true, data: result }
  }

  /**
   * POST /api/v1/lessons/:lessonId/progress/pdf
   * Tracks unique PDF pages read (auto-completes at 100% of total pages).
   */
  async recordPdfPageView({ auth, tenantCompanyId, params, request, i18n }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(pdfPageProgressValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const result = await this.progressService.recordPdfPageView({
      companyId: tenantCompanyId!,
      userId: user.id,
      lessonId: params.lessonId,
      pageNumber: payload.pageNumber,
    })

    return { success: true, data: result }
  }
}
