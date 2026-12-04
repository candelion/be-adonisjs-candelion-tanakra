/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'drive.fs.serve': {
    methods: ["GET","HEAD"],
    pattern: '/uploads/*',
    tokens: [[0,"uploads"],[2,"*"]],
    types: placeholder as Registry['drive.fs.serve']['types'],
  },
  'docs.openapi': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/openapi.yaml',
    tokens: [[0,"api"],[0,"v1"],[0,"openapi.yaml"]],
    types: placeholder as Registry['docs.openapi']['types'],
  },
  'auth.registration_companies': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/auth/registration-companies',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"registration-companies"]],
    types: placeholder as Registry['auth.registration_companies']['types'],
  },
  'auth.register': {
    methods: ["POST"],
    pattern: '/api/v1/auth/register',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"register"]],
    types: placeholder as Registry['auth.register']['types'],
  },
  'auth.login': {
    methods: ["POST"],
    pattern: '/api/v1/auth/login',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"login"]],
    types: placeholder as Registry['auth.login']['types'],
  },
  'certificates.verify_public': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/public/certificates/verify/:verificationCode',
    tokens: [[0,"api"],[0,"v1"],[0,"public"],[0,"certificates"],[0,"verify"],[1,"verificationCode"]],
    types: placeholder as Registry['certificates.verify_public']['types'],
  },
  'webhooks.cloudflare_stream': {
    methods: ["POST"],
    pattern: '/api/v1/webhooks/cloudflare/stream',
    tokens: [[0,"api"],[0,"v1"],[0,"webhooks"],[0,"cloudflare"],[0,"stream"]],
    types: placeholder as Registry['webhooks.cloudflare_stream']['types'],
  },
  'auth.me': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/auth/me',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"me"]],
    types: placeholder as Registry['auth.me']['types'],
  },
  'auth.logout': {
    methods: ["POST"],
    pattern: '/api/v1/auth/logout',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"logout"]],
    types: placeholder as Registry['auth.logout']['types'],
  },
  'auth.update_language': {
    methods: ["PATCH"],
    pattern: '/api/v1/auth/language',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"language"]],
    types: placeholder as Registry['auth.update_language']['types'],
  },
  'auth.update_profile': {
    methods: ["PATCH"],
    pattern: '/api/v1/auth/profile',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"profile"]],
    types: placeholder as Registry['auth.update_profile']['types'],
  },
  'learning.catalog': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/courses',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"]],
    types: placeholder as Registry['learning.catalog']['types'],
  },
  'learning.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/courses/:courseId',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"courseId"]],
    types: placeholder as Registry['learning.show']['types'],
  },
  'learning.enroll': {
    methods: ["POST"],
    pattern: '/api/v1/courses/:courseId/enroll',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"courseId"],[0,"enroll"]],
    types: placeholder as Registry['learning.enroll']['types'],
  },
  'learning.get_signed_video_playback': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/lessons/:lessonId/playback',
    tokens: [[0,"api"],[0,"v1"],[0,"lessons"],[1,"lessonId"],[0,"playback"]],
    types: placeholder as Registry['learning.get_signed_video_playback']['types'],
  },
  'learning.record_video_heartbeat': {
    methods: ["POST"],
    pattern: '/api/v1/lessons/:lessonId/progress/video',
    tokens: [[0,"api"],[0,"v1"],[0,"lessons"],[1,"lessonId"],[0,"progress"],[0,"video"]],
    types: placeholder as Registry['learning.record_video_heartbeat']['types'],
  },
  'learning.record_pdf_page_view': {
    methods: ["POST"],
    pattern: '/api/v1/lessons/:lessonId/progress/pdf',
    tokens: [[0,"api"],[0,"v1"],[0,"lessons"],[1,"lessonId"],[0,"progress"],[0,"pdf"]],
    types: placeholder as Registry['learning.record_pdf_page_view']['types'],
  },
  'quizzes.start': {
    methods: ["POST"],
    pattern: '/api/v1/quizzes/:quizId/start',
    tokens: [[0,"api"],[0,"v1"],[0,"quizzes"],[1,"quizId"],[0,"start"]],
    types: placeholder as Registry['quizzes.start']['types'],
  },
  'quizzes.submit': {
    methods: ["POST"],
    pattern: '/api/v1/quizzes/:quizId/submit',
    tokens: [[0,"api"],[0,"v1"],[0,"quizzes"],[1,"quizId"],[0,"submit"]],
    types: placeholder as Registry['quizzes.submit']['types'],
  },
  'quizzes.review': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/quizzes/:quizId/review',
    tokens: [[0,"api"],[0,"v1"],[0,"quizzes"],[1,"quizId"],[0,"review"]],
    types: placeholder as Registry['quizzes.review']['types'],
  },
  'quizzes.leaderboard': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/quizzes/:quizId/leaderboard',
    tokens: [[0,"api"],[0,"v1"],[0,"quizzes"],[1,"quizId"],[0,"leaderboard"]],
    types: placeholder as Registry['quizzes.leaderboard']['types'],
  },
  'certificates.my_certificates': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/certificates',
    tokens: [[0,"api"],[0,"v1"],[0,"certificates"]],
    types: placeholder as Registry['certificates.my_certificates']['types'],
  },
  'certificates.claim': {
    methods: ["POST"],
    pattern: '/api/v1/courses/:courseId/certificate',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"courseId"],[0,"certificate"]],
    types: placeholder as Registry['certificates.claim']['types'],
  },
  'social_feed.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/feed',
    tokens: [[0,"api"],[0,"v1"],[0,"feed"]],
    types: placeholder as Registry['social_feed.index']['types'],
  },
  'social_feed.react': {
    methods: ["POST"],
    pattern: '/api/v1/feed/:postId/reactions',
    tokens: [[0,"api"],[0,"v1"],[0,"feed"],[1,"postId"],[0,"reactions"]],
    types: placeholder as Registry['social_feed.react']['types'],
  },
  'social_feed.list_comments': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/feed/:postId/comments',
    tokens: [[0,"api"],[0,"v1"],[0,"feed"],[1,"postId"],[0,"comments"]],
    types: placeholder as Registry['social_feed.list_comments']['types'],
  },
  'social_feed.create_comment': {
    methods: ["POST"],
    pattern: '/api/v1/feed/:postId/comments',
    tokens: [[0,"api"],[0,"v1"],[0,"feed"],[1,"postId"],[0,"comments"]],
    types: placeholder as Registry['social_feed.create_comment']['types'],
  },
  'social_feed.delete_comment': {
    methods: ["DELETE"],
    pattern: '/api/v1/feed/comments/:commentId',
    tokens: [[0,"api"],[0,"v1"],[0,"feed"],[0,"comments"],[1,"commentId"]],
    types: placeholder as Registry['social_feed.delete_comment']['types'],
  },
  'leaderboards.learners': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/leaderboards/learners',
    tokens: [[0,"api"],[0,"v1"],[0,"leaderboards"],[0,"learners"]],
    types: placeholder as Registry['leaderboards.learners']['types'],
  },
  'leaderboards.creators': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/leaderboards/creators',
    tokens: [[0,"api"],[0,"v1"],[0,"leaderboards"],[0,"creators"]],
    types: placeholder as Registry['leaderboards.creators']['types'],
  },
  'public_profiles.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/profiles/:userId',
    tokens: [[0,"api"],[0,"v1"],[0,"profiles"],[1,"userId"]],
    types: placeholder as Registry['public_profiles.show']['types'],
  },
  'knowledge_categories.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/knowledge-categories',
    tokens: [[0,"api"],[0,"v1"],[0,"knowledge-categories"]],
    types: placeholder as Registry['knowledge_categories.index']['types'],
  },
  'creator_courses.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/creator/courses',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"courses"]],
    types: placeholder as Registry['creator_courses.index']['types'],
  },
  'creator_courses.store': {
    methods: ["POST"],
    pattern: '/api/v1/creator/courses',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"courses"]],
    types: placeholder as Registry['creator_courses.store']['types'],
  },
  'creator_courses.update': {
    methods: ["PATCH"],
    pattern: '/api/v1/creator/courses/:courseId',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"courses"],[1,"courseId"]],
    types: placeholder as Registry['creator_courses.update']['types'],
  },
  'creator_courses.create_chapter': {
    methods: ["POST"],
    pattern: '/api/v1/creator/courses/:courseId/chapters',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"courses"],[1,"courseId"],[0,"chapters"]],
    types: placeholder as Registry['creator_courses.create_chapter']['types'],
  },
  'creator_courses.create_lesson': {
    methods: ["POST"],
    pattern: '/api/v1/creator/chapters/:chapterId/lessons',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"chapters"],[1,"chapterId"],[0,"lessons"]],
    types: placeholder as Registry['creator_courses.create_lesson']['types'],
  },
  'creator_courses.request_video_upload_url': {
    methods: ["POST"],
    pattern: '/api/v1/creator/lessons/:lessonId/video/direct-upload',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"lessons"],[1,"lessonId"],[0,"video"],[0,"direct-upload"]],
    types: placeholder as Registry['creator_courses.request_video_upload_url']['types'],
  },
  'creator_courses.delete_lesson_video': {
    methods: ["DELETE"],
    pattern: '/api/v1/creator/lessons/:lessonId/video',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"lessons"],[1,"lessonId"],[0,"video"]],
    types: placeholder as Registry['creator_courses.delete_lesson_video']['types'],
  },
  'creator_courses.delete_lesson': {
    methods: ["DELETE"],
    pattern: '/api/v1/creator/lessons/:lessonId',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"lessons"],[1,"lessonId"]],
    types: placeholder as Registry['creator_courses.delete_lesson']['types'],
  },
  'creator_courses.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/creator/courses/:courseId',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"courses"],[1,"courseId"]],
    types: placeholder as Registry['creator_courses.destroy']['types'],
  },
  'creator_courses.upload_lesson_pdf': {
    methods: ["POST"],
    pattern: '/api/v1/creator/lessons/:lessonId/pdf',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"lessons"],[1,"lessonId"],[0,"pdf"]],
    types: placeholder as Registry['creator_courses.upload_lesson_pdf']['types'],
  },
  'creator_courses.upsert_lesson_quiz': {
    methods: ["PUT"],
    pattern: '/api/v1/creator/lessons/:lessonId/quiz',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"lessons"],[1,"lessonId"],[0,"quiz"]],
    types: placeholder as Registry['creator_courses.upsert_lesson_quiz']['types'],
  },
  'creator_courses.submit_for_publication': {
    methods: ["POST"],
    pattern: '/api/v1/creator/courses/:courseId/publish',
    tokens: [[0,"api"],[0,"v1"],[0,"creator"],[0,"courses"],[1,"courseId"],[0,"publish"]],
    types: placeholder as Registry['creator_courses.submit_for_publication']['types'],
  },
  'curator_reviews.pending_queue': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/curator/queue',
    tokens: [[0,"api"],[0,"v1"],[0,"curator"],[0,"queue"]],
    types: placeholder as Registry['curator_reviews.pending_queue']['types'],
  },
  'curator_reviews.inspect_course': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/curator/courses/:courseId',
    tokens: [[0,"api"],[0,"v1"],[0,"curator"],[0,"courses"],[1,"courseId"]],
    types: placeholder as Registry['curator_reviews.inspect_course']['types'],
  },
  'curator_reviews.review': {
    methods: ["POST"],
    pattern: '/api/v1/curator/courses/:courseId/review',
    tokens: [[0,"api"],[0,"v1"],[0,"curator"],[0,"courses"],[1,"courseId"],[0,"review"]],
    types: placeholder as Registry['curator_reviews.review']['types'],
  },
  'company_admin.get_settings': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/settings',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"settings"]],
    types: placeholder as Registry['company_admin.get_settings']['types'],
  },
  'company_admin.update_settings': {
    methods: ["PATCH"],
    pattern: '/api/v1/admin/settings',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"settings"]],
    types: placeholder as Registry['company_admin.update_settings']['types'],
  },
  'company_admin.get_billing_quota': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/billing/quota',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"billing"],[0,"quota"]],
    types: placeholder as Registry['company_admin.get_billing_quota']['types'],
  },
  'company_admin.upgrade_subscription': {
    methods: ["POST"],
    pattern: '/api/v1/admin/billing/upgrade',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"billing"],[0,"upgrade"]],
    types: placeholder as Registry['company_admin.upgrade_subscription']['types'],
  },
  'company_admin.list_gamification_rules': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/gamification/rules',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"gamification"],[0,"rules"]],
    types: placeholder as Registry['company_admin.list_gamification_rules']['types'],
  },
  'company_admin.upsert_gamification_rule': {
    methods: ["PUT"],
    pattern: '/api/v1/admin/gamification/rules',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"gamification"],[0,"rules"]],
    types: placeholder as Registry['company_admin.upsert_gamification_rule']['types'],
  },
  'company_admin.list_gamification_levels': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/gamification/levels',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"gamification"],[0,"levels"]],
    types: placeholder as Registry['company_admin.list_gamification_levels']['types'],
  },
  'company_admin.upsert_gamification_level': {
    methods: ["PUT"],
    pattern: '/api/v1/admin/gamification/levels',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"gamification"],[0,"levels"]],
    types: placeholder as Registry['company_admin.upsert_gamification_level']['types'],
  },
  'company_admin.delete_gamification_level': {
    methods: ["DELETE"],
    pattern: '/api/v1/admin/gamification/levels/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"gamification"],[0,"levels"],[1,"id"]],
    types: placeholder as Registry['company_admin.delete_gamification_level']['types'],
  },
  'admin.knowledge_categories.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/knowledge-categories',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"knowledge-categories"]],
    types: placeholder as Registry['admin.knowledge_categories.index']['types'],
  },
  'company_admin.create_knowledge_category': {
    methods: ["POST"],
    pattern: '/api/v1/admin/knowledge-categories',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"knowledge-categories"]],
    types: placeholder as Registry['company_admin.create_knowledge_category']['types'],
  },
  'company_admin.update_knowledge_category': {
    methods: ["PUT"],
    pattern: '/api/v1/admin/knowledge-categories/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"knowledge-categories"],[1,"id"]],
    types: placeholder as Registry['company_admin.update_knowledge_category']['types'],
  },
  'company_admin.delete_knowledge_category': {
    methods: ["DELETE"],
    pattern: '/api/v1/admin/knowledge-categories/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"knowledge-categories"],[1,"id"]],
    types: placeholder as Registry['company_admin.delete_knowledge_category']['types'],
  },
  'company_admin.list_users': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/users',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"users"]],
    types: placeholder as Registry['company_admin.list_users']['types'],
  },
  'company_admin.create_user': {
    methods: ["POST"],
    pattern: '/api/v1/admin/users',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"users"]],
    types: placeholder as Registry['company_admin.create_user']['types'],
  },
  'company_admin.update_user_role': {
    methods: ["PATCH"],
    pattern: '/api/v1/admin/users/:id/role',
    tokens: [[0,"api"],[0,"v1"],[0,"admin"],[0,"users"],[1,"id"],[0,"role"]],
    types: placeholder as Registry['company_admin.update_user_role']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
