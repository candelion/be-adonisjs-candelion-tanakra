/*
|--------------------------------------------------------------------------
| VEXORA REST API Routes (Web Next.js + Mobile Flutter Ready)
|--------------------------------------------------------------------------
| All endpoints honor `Accept-Language: en | id` via LocaleMiddleware.
| All company-scoped routes enforce Bearer Opaque Token + TenantIsolationMiddleware.
*/

import router from '@adonisjs/core/services/router'
import db from '@adonisjs/lucid/services/db'
import { middleware } from '#start/kernel'

const AuthController = () => import('#controllers/auth_controller')
const CompanyAdminController = () => import('#controllers/company_admin_controller')
const CreatorCoursesController = () => import('#controllers/creator_courses_controller')
const CuratorReviewsController = () => import('#controllers/curator_reviews_controller')
const LearningController = () => import('#controllers/learning_controller')
const QuizzesController = () => import('#controllers/quizzes_controller')
const CertificatesController = () => import('#controllers/certificates_controller')
const SocialFeedController = () => import('#controllers/social_feed_controller')
const LeaderboardsController = () => import('#controllers/leaderboards_controller')
const PublicProfilesController = () => import('#controllers/public_profiles_controller')
const NotificationsController = () => import('#controllers/notifications_controller')
const WebhooksController = () => import('#controllers/webhooks_controller')
const DocsController = () => import('#controllers/docs_controller')

router.get('/', async () => {
  // Lightweight readiness probe: pings PostgreSQL so `GET /` can be used
  // as a deployment smoke test (e.g. `https://hiwayapi.com/api-vexora`).
  let database = 'disconnected'
  try {
    await db.rawQuery('SELECT 1')
    database = 'connected'
  } catch {
    database = 'disconnected'
  }

  return {
    status: 'Connected!',
    name: 'VEXORA API',
    tagline: 'Map Your Growth, Elevate Your Team',
    version: '1.0.0',
    database,
    locales: ['en', 'id'],
    openapi: '/api/v1/openapi.yaml',
  }
})

router
  .group(() => {
    /**
     * Public & Machine-to-Machine Endpoints
     */
    router.get('openapi.yaml', [DocsController, 'openapi'])
    router.get('auth/registration-companies', [AuthController, 'registrationCompanies'])
    router.post('auth/register', [AuthController, 'register']).use(
      middleware.rateLimit({
        keyPrefix: 'auth_register',
        maxRequests: 10,
        windowSeconds: 900,
      })
    )
    router.post('auth/login', [AuthController, 'login']).use(
      middleware.rateLimit({
        keyPrefix: 'auth_login',
        maxRequests: 15,
        windowSeconds: 300,
      })
    )
    router
      .get('public/certificates/verify/:verificationCode', [
        CertificatesController,
        'verifyPublic',
      ])
      .use(
        middleware.rateLimit({
          keyPrefix: 'cert_verify',
          maxRequests: 30,
          windowSeconds: 60,
        })
      )
    router.post('webhooks/cloudflare/stream', [WebhooksController, 'cloudflareStream']).use(
      middleware.rateLimit({
        keyPrefix: 'cf_webhook',
        maxRequests: 120,
        windowSeconds: 60,
      })
    )
    router.post('webhooks/xendit/invoice', [WebhooksController, 'xenditInvoice']).use(
      middleware.rateLimit({
        keyPrefix: 'xendit_webhook',
        maxRequests: 120,
        windowSeconds: 60,
      })
    )

    /**
     * Authenticated User Account Endpoints
     */
    router
      .group(() => {
        router.get('auth/me', [AuthController, 'me'])
        router.post('auth/logout', [AuthController, 'logout'])
        router.patch('auth/language', [AuthController, 'updateLanguage'])
        router.patch('auth/profile', [AuthController, 'updateProfile'])
      })
      .use([middleware.auth()])

    /**
     * Tenant-Isolated Company Endpoints (All 4 Internal Roles)
     */
    router
      .group(() => {
        // Learner Course Catalog, Short Reels Feed & Learning Player
        router.get('reels', [LearningController, 'reelsFeed'])
        router.get('courses', [LearningController, 'catalog'])
        router.get('courses/:courseId', [LearningController, 'show'])
        router.post('courses/:courseId/enroll', [LearningController, 'enroll'])
        router.get('lessons/:lessonId/playback', [LearningController, 'getSignedVideoPlayback'])
        router.post('lessons/:lessonId/progress/video', [
          LearningController,
          'recordVideoHeartbeat',
        ])
        router.post('lessons/:lessonId/progress/pdf', [LearningController, 'recordPdfPageView'])

        // Strict One-Attempt Sub-Chapter Quiz & Instant Explanation
        router.post('quizzes/:quizId/start', [QuizzesController, 'start'])
        router.post('quizzes/:quizId/submit', [QuizzesController, 'submit'])
        router.get('quizzes/:quizId/review', [QuizzesController, 'review'])
        router.get('quizzes/:quizId/leaderboard', [QuizzesController, 'leaderboard'])

        // Smart E-Certificates
        router.get('certificates', [CertificatesController, 'myCertificates'])
        router.post('courses/:courseId/certificate', [CertificatesController, 'claim'])

        // Social Recognition Feed
        router.get('feed', [SocialFeedController, 'index'])
        router.post('feed/:postId/reactions', [SocialFeedController, 'react'])
        router.get('feed/:postId/comments', [SocialFeedController, 'listComments'])
        router.post('feed/:postId/comments', [SocialFeedController, 'createComment'])
        router.delete('feed/comments/:commentId', [SocialFeedController, 'deleteComment'])
        router
          .patch('feed/:postId/pin', [SocialFeedController, 'togglePin'])
          .use([middleware.role({ roles: ['company_admin'] })])
        router
          .delete('feed/:postId', [SocialFeedController, 'deletePost'])
          .use([middleware.role({ roles: ['company_admin'] })])

        // Multi-Tier Leaderboards
        router.get('leaderboards/learners', [LeaderboardsController, 'learners'])
        router.get('leaderboards/creators', [LeaderboardsController, 'creators'])

        // Public Profile & User Behavior Matrix (Company-Scoped)
        router.get('profiles/:userId', [PublicProfilesController, 'show'])

        // In-App Notifications Inbox & Real-Time SSE Push
        router.get('notifications', [NotificationsController, 'index'])
        router.get('notifications/unread-count', [NotificationsController, 'unreadCount'])
        router.get('notifications/stream', [NotificationsController, 'stream'])
        router.patch('notifications/read-all', [NotificationsController, 'markAllAsRead'])
        router.patch('notifications/:id/read', [NotificationsController, 'markAsRead'])
        router.delete('notifications/:id', [NotificationsController, 'destroy'])

        // Knowledge Taxonomy Lookup (for Catalog Filters & Radar Axes)
        router
          .get('knowledge-categories', [CompanyAdminController, 'listKnowledgeCategories'])
          .as('knowledge_categories.index')

        /**
         * Creator Studio Workspace (`creator` & `company_admin`)
         */
        router
          .group(() => {
            router.get('media/quota', [CreatorCoursesController, 'getMediaQuota'])
            router.get('courses', [CreatorCoursesController, 'index'])
            router.post('courses', [CreatorCoursesController, 'store'])
            router.patch('courses/:courseId', [CreatorCoursesController, 'update'])
            router.post('courses/:courseId/chapters', [CreatorCoursesController, 'createChapter'])
            router.delete('chapters/:chapterId', [CreatorCoursesController, 'deleteChapter'])
            router.post('chapters/:chapterId/lessons', [CreatorCoursesController, 'createLesson'])
            router.post('lessons/:lessonId/video/direct-upload', [
              CreatorCoursesController,
              'requestVideoUploadUrl',
            ])
            router.post('lessons/:lessonId/video/complete', [
              CreatorCoursesController,
              'completeVideoUpload',
            ])
            router.post('lessons/:lessonId/video/youtube', [
              CreatorCoursesController,
              'attachYoutubeVideo',
            ])
            router.delete('lessons/:lessonId/video', [
              CreatorCoursesController,
              'deleteLessonVideo',
            ])
            router.delete('lessons/:lessonId/pdf', [CreatorCoursesController, 'deleteLessonPdf'])
            router.delete('lessons/:lessonId', [CreatorCoursesController, 'deleteLesson'])
            router.delete('courses/:courseId', [CreatorCoursesController, 'destroy'])
            router.post('lessons/:lessonId/pdf', [CreatorCoursesController, 'uploadLessonPdf'])
            router.get('lessons/:lessonId/quiz', [CreatorCoursesController, 'getLessonQuiz'])
            router.put('lessons/:lessonId/quiz', [CreatorCoursesController, 'upsertLessonQuiz'])
            router.post('courses/:courseId/publish', [
              CreatorCoursesController,
              'submitForPublication',
            ])
          })
          .prefix('creator')
          .use([middleware.role({ roles: ['creator', 'company_admin'] })])

        /**
         * Curator Quality Control Workspace (`curator` & `company_admin`)
         */
        router
          .group(() => {
            router.get('queue', [CuratorReviewsController, 'pendingQueue'])
            router.get('courses/:courseId', [CuratorReviewsController, 'inspectCourse'])
            router.post('courses/:courseId/review', [CuratorReviewsController, 'review'])
          })
          .prefix('curator')
          .use([middleware.role({ roles: ['curator', 'company_admin'] })])

        /**
         * Company Admin Console (`company_admin`)
         */
        router
          .group(() => {
            router.get('settings', [CompanyAdminController, 'getSettings'])
            router.patch('settings', [CompanyAdminController, 'updateSettings'])

            router.get('billing/quota', [CompanyAdminController, 'getBillingQuota'])
            router.post('billing/upgrade', [CompanyAdminController, 'upgradeSubscription'])

            router.get('gamification/rules', [CompanyAdminController, 'listGamificationRules'])
            router.put('gamification/rules', [CompanyAdminController, 'upsertGamificationRule'])

            router.get('gamification/levels', [CompanyAdminController, 'listGamificationLevels'])
            router.put('gamification/levels', [CompanyAdminController, 'upsertGamificationLevel'])
            router.delete('gamification/levels/:id', [
              CompanyAdminController,
              'deleteGamificationLevel',
            ])

            router
              .get('knowledge-categories', [CompanyAdminController, 'listKnowledgeCategories'])
              .as('admin.knowledge_categories.index')
            router.post('knowledge-categories', [CompanyAdminController, 'createKnowledgeCategory'])
            router.put('knowledge-categories/:id', [
              CompanyAdminController,
              'updateKnowledgeCategory',
            ])
            router.delete('knowledge-categories/:id', [
              CompanyAdminController,
              'deleteKnowledgeCategory',
            ])

            router.get('users', [CompanyAdminController, 'listUsers'])
            router.post('users', [CompanyAdminController, 'createUser'])
            router.patch('users/:id/role', [CompanyAdminController, 'updateUserRole'])
          })
          .prefix('admin')
          .use([middleware.role({ roles: ['company_admin'] })])
      })
      .use([middleware.auth(), middleware.tenant()])
  })
  .prefix('/api/v1')
