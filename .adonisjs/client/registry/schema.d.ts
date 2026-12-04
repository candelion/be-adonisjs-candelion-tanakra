/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractRawResponse, ExtractResponse, Method, PathWithRegistry, PatternsByMethod, RouteWithRegistry } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'
import type { routes } from './index.ts'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'drive.fs.serve': {
    methods: ["GET","HEAD"]
    pattern: '/uploads/*'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { '*': ParamValue[] }
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'docs.openapi': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/openapi.yaml'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/docs_controller').default['openapi']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/docs_controller').default['openapi']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/docs_controller').default['openapi']>>>
    }
  }
  'auth.registration_companies': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/registration-companies'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['registrationCompanies']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['registrationCompanies']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['registrationCompanies']>>>
    }
  }
  'auth.register': {
    methods: ["POST"]
    pattern: '/api/v1/auth/register'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/auth').registerLearnerValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/auth').registerLearnerValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['register']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['register']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['register']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.login': {
    methods: ["POST"]
    pattern: '/api/v1/auth/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/auth').loginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/auth').loginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['login']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'certificates.verify_public': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/public/certificates/verify/:verificationCode'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { verificationCode: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['verifyPublic']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['verifyPublic']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['verifyPublic']>>>
    }
  }
  'webhooks.cloudflare_stream': {
    methods: ["POST"]
    pattern: '/api/v1/webhooks/cloudflare/stream'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/webhooks_controller').default['cloudflareStream']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/webhooks_controller').default['cloudflareStream']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/webhooks_controller').default['cloudflareStream']>>>
    }
  }
  'auth.me': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/me'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['me']>>>
    }
  }
  'auth.logout': {
    methods: ["POST"]
    pattern: '/api/v1/auth/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['logout']>>>
    }
  }
  'auth.update_language': {
    methods: ["PATCH"]
    pattern: '/api/v1/auth/language'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/auth').updateLanguageValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/auth').updateLanguageValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['updateLanguage']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['updateLanguage']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['updateLanguage']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.update_profile': {
    methods: ["PATCH"]
    pattern: '/api/v1/auth/profile'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/auth').updateProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/auth').updateProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['updateProfile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['updateProfile']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/auth_controller').default['updateProfile']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'learning.catalog': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/courses'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['catalog']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['catalog']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['catalog']>>>
    }
  }
  'learning.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/courses/:courseId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['show']>>>
    }
  }
  'learning.enroll': {
    methods: ["POST"]
    pattern: '/api/v1/courses/:courseId/enroll'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['enroll']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['enroll']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['enroll']>>>
    }
  }
  'learning.get_signed_video_playback': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/lessons/:lessonId/playback'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { lessonId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['getSignedVideoPlayback']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['getSignedVideoPlayback']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['getSignedVideoPlayback']>>>
    }
  }
  'learning.record_video_heartbeat': {
    methods: ["POST"]
    pattern: '/api/v1/lessons/:lessonId/progress/video'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/course').videoHeartbeatValidator)>>
      paramsTuple: [ParamValue]
      params: { lessonId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/course').videoHeartbeatValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['recordVideoHeartbeat']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['recordVideoHeartbeat']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['recordVideoHeartbeat']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'learning.record_pdf_page_view': {
    methods: ["POST"]
    pattern: '/api/v1/lessons/:lessonId/progress/pdf'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/course').pdfPageProgressValidator)>>
      paramsTuple: [ParamValue]
      params: { lessonId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/course').pdfPageProgressValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['recordPdfPageView']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['recordPdfPageView']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/learning_controller').default['recordPdfPageView']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'quizzes.start': {
    methods: ["POST"]
    pattern: '/api/v1/quizzes/:quizId/start'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { quizId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['start']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['start']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['start']>>>
    }
  }
  'quizzes.submit': {
    methods: ["POST"]
    pattern: '/api/v1/quizzes/:quizId/submit'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/quiz').submitQuizValidator)>>
      paramsTuple: [ParamValue]
      params: { quizId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/quiz').submitQuizValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['submit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['submit']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['submit']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'quizzes.review': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/quizzes/:quizId/review'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { quizId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['review']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['review']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['review']>>>
    }
  }
  'quizzes.leaderboard': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/quizzes/:quizId/leaderboard'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { quizId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['leaderboard']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['leaderboard']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/quizzes_controller').default['leaderboard']>>>
    }
  }
  'certificates.my_certificates': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/certificates'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['myCertificates']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['myCertificates']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['myCertificates']>>>
    }
  }
  'certificates.claim': {
    methods: ["POST"]
    pattern: '/api/v1/courses/:courseId/certificate'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['claim']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['claim']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/certificates_controller').default['claim']>>>
    }
  }
  'social_feed.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/feed'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['index']>>>
    }
  }
  'social_feed.react': {
    methods: ["POST"]
    pattern: '/api/v1/feed/:postId/reactions'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/feed').reactFeedPostValidator)>>
      paramsTuple: [ParamValue]
      params: { postId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/feed').reactFeedPostValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['react']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['react']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['react']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social_feed.list_comments': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/feed/:postId/comments'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { postId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['listComments']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['listComments']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['listComments']>>>
    }
  }
  'social_feed.create_comment': {
    methods: ["POST"]
    pattern: '/api/v1/feed/:postId/comments'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/feed').createCommentValidator)>>
      paramsTuple: [ParamValue]
      params: { postId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/feed').createCommentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['createComment']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['createComment']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['createComment']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social_feed.delete_comment': {
    methods: ["DELETE"]
    pattern: '/api/v1/feed/comments/:commentId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { commentId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['deleteComment']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['deleteComment']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_feed_controller').default['deleteComment']>>>
    }
  }
  'leaderboards.learners': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/leaderboards/learners'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/leaderboards_controller').default['learners']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/leaderboards_controller').default['learners']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/leaderboards_controller').default['learners']>>>
    }
  }
  'leaderboards.creators': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/leaderboards/creators'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/leaderboards_controller').default['creators']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/leaderboards_controller').default['creators']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/leaderboards_controller').default['creators']>>>
    }
  }
  'public_profiles.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/profiles/:userId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { userId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/public_profiles_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/public_profiles_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/public_profiles_controller').default['show']>>>
    }
  }
  'knowledge_categories.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/knowledge-categories'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listKnowledgeCategories']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listKnowledgeCategories']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listKnowledgeCategories']>>>
    }
  }
  'creator_courses.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/creator/courses'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['index']>>>
    }
  }
  'creator_courses.store': {
    methods: ["POST"]
    pattern: '/api/v1/creator/courses'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/course').createCourseValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/course').createCourseValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'creator_courses.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/creator/courses/:courseId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/course').updateCourseValidator)>>
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/course').updateCourseValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'creator_courses.create_chapter': {
    methods: ["POST"]
    pattern: '/api/v1/creator/courses/:courseId/chapters'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/course').createChapterValidator)>>
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/course').createChapterValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['createChapter']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['createChapter']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['createChapter']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'creator_courses.create_lesson': {
    methods: ["POST"]
    pattern: '/api/v1/creator/chapters/:chapterId/lessons'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/course').createLessonValidator)>>
      paramsTuple: [ParamValue]
      params: { chapterId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/course').createLessonValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['createLesson']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['createLesson']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['createLesson']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'creator_courses.request_video_upload_url': {
    methods: ["POST"]
    pattern: '/api/v1/creator/lessons/:lessonId/video/direct-upload'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/course').directUploadVideoValidator)>>
      paramsTuple: [ParamValue]
      params: { lessonId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/course').directUploadVideoValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['requestVideoUploadUrl']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['requestVideoUploadUrl']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['requestVideoUploadUrl']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'creator_courses.delete_lesson_video': {
    methods: ["DELETE"]
    pattern: '/api/v1/creator/lessons/:lessonId/video'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { lessonId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['deleteLessonVideo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['deleteLessonVideo']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['deleteLessonVideo']>>>
    }
  }
  'creator_courses.delete_lesson': {
    methods: ["DELETE"]
    pattern: '/api/v1/creator/lessons/:lessonId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { lessonId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['deleteLesson']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['deleteLesson']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['deleteLesson']>>>
    }
  }
  'creator_courses.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/creator/courses/:courseId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['destroy']>>>
    }
  }
  'creator_courses.upload_lesson_pdf': {
    methods: ["POST"]
    pattern: '/api/v1/creator/lessons/:lessonId/pdf'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { lessonId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['uploadLessonPdf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['uploadLessonPdf']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['uploadLessonPdf']>>>
    }
  }
  'creator_courses.upsert_lesson_quiz': {
    methods: ["PUT"]
    pattern: '/api/v1/creator/lessons/:lessonId/quiz'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/quiz').upsertQuizValidator)>>
      paramsTuple: [ParamValue]
      params: { lessonId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/quiz').upsertQuizValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['upsertLessonQuiz']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['upsertLessonQuiz']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['upsertLessonQuiz']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'creator_courses.submit_for_publication': {
    methods: ["POST"]
    pattern: '/api/v1/creator/courses/:courseId/publish'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['submitForPublication']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['submitForPublication']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/creator_courses_controller').default['submitForPublication']>>>
    }
  }
  'curator_reviews.pending_queue': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/curator/queue'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['pendingQueue']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['pendingQueue']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['pendingQueue']>>>
    }
  }
  'curator_reviews.inspect_course': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/curator/courses/:courseId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['inspectCourse']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['inspectCourse']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['inspectCourse']>>>
    }
  }
  'curator_reviews.review': {
    methods: ["POST"]
    pattern: '/api/v1/curator/courses/:courseId/review'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/course').curatorReviewValidator)>>
      paramsTuple: [ParamValue]
      params: { courseId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/course').curatorReviewValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['review']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['review']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/curator_reviews_controller').default['review']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'company_admin.get_settings': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/settings'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['getSettings']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['getSettings']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['getSettings']>>>
    }
  }
  'company_admin.update_settings': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/settings'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/company_admin').updateCompanySettingsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/company_admin').updateCompanySettingsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateSettings']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateSettings']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateSettings']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'company_admin.get_billing_quota': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/billing/quota'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['getBillingQuota']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['getBillingQuota']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['getBillingQuota']>>>
    }
  }
  'company_admin.upgrade_subscription': {
    methods: ["POST"]
    pattern: '/api/v1/admin/billing/upgrade'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/company_admin').upgradeSubscriptionValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/company_admin').upgradeSubscriptionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upgradeSubscription']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upgradeSubscription']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upgradeSubscription']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'company_admin.list_gamification_rules': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/gamification/rules'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listGamificationRules']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listGamificationRules']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listGamificationRules']>>>
    }
  }
  'company_admin.upsert_gamification_rule': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/gamification/rules'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/company_admin').upsertGamificationRuleValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/company_admin').upsertGamificationRuleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upsertGamificationRule']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upsertGamificationRule']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upsertGamificationRule']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'company_admin.list_gamification_levels': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/gamification/levels'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listGamificationLevels']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listGamificationLevels']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listGamificationLevels']>>>
    }
  }
  'company_admin.upsert_gamification_level': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/gamification/levels'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/company_admin').upsertGamificationLevelValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/company_admin').upsertGamificationLevelValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upsertGamificationLevel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upsertGamificationLevel']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['upsertGamificationLevel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'company_admin.delete_gamification_level': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/gamification/levels/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['deleteGamificationLevel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['deleteGamificationLevel']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['deleteGamificationLevel']>>>
    }
  }
  'admin.knowledge_categories.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/knowledge-categories'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listKnowledgeCategories']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listKnowledgeCategories']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listKnowledgeCategories']>>>
    }
  }
  'company_admin.create_knowledge_category': {
    methods: ["POST"]
    pattern: '/api/v1/admin/knowledge-categories'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/company_admin').upsertKnowledgeCategoryValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/company_admin').upsertKnowledgeCategoryValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['createKnowledgeCategory']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['createKnowledgeCategory']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['createKnowledgeCategory']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'company_admin.update_knowledge_category': {
    methods: ["PUT"]
    pattern: '/api/v1/admin/knowledge-categories/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/company_admin').upsertKnowledgeCategoryValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/company_admin').upsertKnowledgeCategoryValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateKnowledgeCategory']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateKnowledgeCategory']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateKnowledgeCategory']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'company_admin.delete_knowledge_category': {
    methods: ["DELETE"]
    pattern: '/api/v1/admin/knowledge-categories/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['deleteKnowledgeCategory']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['deleteKnowledgeCategory']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['deleteKnowledgeCategory']>>>
    }
  }
  'company_admin.list_users': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin/users'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listUsers']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listUsers']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['listUsers']>>>
    }
  }
  'company_admin.create_user': {
    methods: ["POST"]
    pattern: '/api/v1/admin/users'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/company_admin').createCompanyUserValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/company_admin').createCompanyUserValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['createUser']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['createUser']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['createUser']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'company_admin.update_user_role': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin/users/:id/role'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/company_admin').updateUserRoleValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/company_admin').updateUserRoleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateUserRole']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateUserRole']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/company_admin_controller').default['updateUserRole']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
}

export namespace Route {
  export type Request<Name extends keyof typeof routes> = RouteWithRegistry.Request<typeof routes, Name>
  export type Response<Name extends keyof typeof routes> = RouteWithRegistry.Response<typeof routes, Name>
  export type Params<Name extends keyof typeof routes> = RouteWithRegistry.Params<typeof routes, Name>
  export type Body<Name extends keyof typeof routes> = RouteWithRegistry.Body<typeof routes, Name>
  export type Query<Name extends keyof typeof routes> = RouteWithRegistry.Query<typeof routes, Name>
  export type Error<Name extends keyof typeof routes> = RouteWithRegistry.Error<typeof routes, Name>
}

export namespace Path {
  export type Request<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Request<typeof routes, M, P>
  export type Response<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Response<typeof routes, M, P>
  export type Params<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Params<typeof routes, M, P>
  export type Body<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Body<typeof routes, M, P>
  export type Query<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Query<typeof routes, M, P>
  export type Error<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Error<typeof routes, M, P>
}
