/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  drive: {
    fs: {
      serve: typeof routes['drive.fs.serve']
    }
  }
  docs: {
    openapi: typeof routes['docs.openapi']
  }
  auth: {
    registrationCompanies: typeof routes['auth.registration_companies']
    register: typeof routes['auth.register']
    login: typeof routes['auth.login']
    me: typeof routes['auth.me']
    logout: typeof routes['auth.logout']
    updateLanguage: typeof routes['auth.update_language']
    updateProfile: typeof routes['auth.update_profile']
  }
  certificates: {
    verifyPublic: typeof routes['certificates.verify_public']
    myCertificates: typeof routes['certificates.my_certificates']
    claim: typeof routes['certificates.claim']
  }
  webhooks: {
    cloudflareStream: typeof routes['webhooks.cloudflare_stream']
  }
  learning: {
    catalog: typeof routes['learning.catalog']
    show: typeof routes['learning.show']
    enroll: typeof routes['learning.enroll']
    getSignedVideoPlayback: typeof routes['learning.get_signed_video_playback']
    recordVideoHeartbeat: typeof routes['learning.record_video_heartbeat']
    recordPdfPageView: typeof routes['learning.record_pdf_page_view']
  }
  quizzes: {
    start: typeof routes['quizzes.start']
    submit: typeof routes['quizzes.submit']
    review: typeof routes['quizzes.review']
    leaderboard: typeof routes['quizzes.leaderboard']
  }
  socialFeed: {
    index: typeof routes['social_feed.index']
    react: typeof routes['social_feed.react']
    listComments: typeof routes['social_feed.list_comments']
    createComment: typeof routes['social_feed.create_comment']
    deleteComment: typeof routes['social_feed.delete_comment']
  }
  leaderboards: {
    learners: typeof routes['leaderboards.learners']
    creators: typeof routes['leaderboards.creators']
  }
  publicProfiles: {
    show: typeof routes['public_profiles.show']
  }
  knowledgeCategories: {
    index: typeof routes['knowledge_categories.index']
  }
  creatorCourses: {
    index: typeof routes['creator_courses.index']
    store: typeof routes['creator_courses.store']
    update: typeof routes['creator_courses.update']
    createChapter: typeof routes['creator_courses.create_chapter']
    createLesson: typeof routes['creator_courses.create_lesson']
    requestVideoUploadUrl: typeof routes['creator_courses.request_video_upload_url']
    deleteLessonVideo: typeof routes['creator_courses.delete_lesson_video']
    deleteLesson: typeof routes['creator_courses.delete_lesson']
    destroy: typeof routes['creator_courses.destroy']
    uploadLessonPdf: typeof routes['creator_courses.upload_lesson_pdf']
    upsertLessonQuiz: typeof routes['creator_courses.upsert_lesson_quiz']
    submitForPublication: typeof routes['creator_courses.submit_for_publication']
  }
  curatorReviews: {
    pendingQueue: typeof routes['curator_reviews.pending_queue']
    inspectCourse: typeof routes['curator_reviews.inspect_course']
    review: typeof routes['curator_reviews.review']
  }
  companyAdmin: {
    getSettings: typeof routes['company_admin.get_settings']
    updateSettings: typeof routes['company_admin.update_settings']
    getBillingQuota: typeof routes['company_admin.get_billing_quota']
    upgradeSubscription: typeof routes['company_admin.upgrade_subscription']
    listGamificationRules: typeof routes['company_admin.list_gamification_rules']
    upsertGamificationRule: typeof routes['company_admin.upsert_gamification_rule']
    listGamificationLevels: typeof routes['company_admin.list_gamification_levels']
    upsertGamificationLevel: typeof routes['company_admin.upsert_gamification_level']
    deleteGamificationLevel: typeof routes['company_admin.delete_gamification_level']
    createKnowledgeCategory: typeof routes['company_admin.create_knowledge_category']
    updateKnowledgeCategory: typeof routes['company_admin.update_knowledge_category']
    deleteKnowledgeCategory: typeof routes['company_admin.delete_knowledge_category']
    listUsers: typeof routes['company_admin.list_users']
    createUser: typeof routes['company_admin.create_user']
    updateUserRole: typeof routes['company_admin.update_user_role']
  }
  admin: {
    knowledgeCategories: {
      index: typeof routes['admin.knowledge_categories.index']
    }
  }
}
