import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'docs.openapi': { paramsTuple?: []; params?: {} }
    'auth.registration_companies': { paramsTuple?: []; params?: {} }
    'auth.register': { paramsTuple?: []; params?: {} }
    'auth.login': { paramsTuple?: []; params?: {} }
    'certificates.verify_public': { paramsTuple: [ParamValue]; params: {'verificationCode': ParamValue} }
    'webhooks.cloudflare_stream': { paramsTuple?: []; params?: {} }
    'auth.me': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'auth.update_language': { paramsTuple?: []; params?: {} }
    'auth.update_profile': { paramsTuple?: []; params?: {} }
    'learning.catalog': { paramsTuple?: []; params?: {} }
    'learning.show': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'learning.enroll': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'learning.get_signed_video_playback': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'learning.record_video_heartbeat': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'learning.record_pdf_page_view': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'quizzes.start': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'quizzes.submit': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'quizzes.review': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'quizzes.leaderboard': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'certificates.my_certificates': { paramsTuple?: []; params?: {} }
    'certificates.claim': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'social_feed.index': { paramsTuple?: []; params?: {} }
    'social_feed.react': { paramsTuple: [ParamValue]; params: {'postId': ParamValue} }
    'social_feed.list_comments': { paramsTuple: [ParamValue]; params: {'postId': ParamValue} }
    'social_feed.create_comment': { paramsTuple: [ParamValue]; params: {'postId': ParamValue} }
    'social_feed.delete_comment': { paramsTuple: [ParamValue]; params: {'commentId': ParamValue} }
    'leaderboards.learners': { paramsTuple?: []; params?: {} }
    'leaderboards.creators': { paramsTuple?: []; params?: {} }
    'public_profiles.show': { paramsTuple: [ParamValue]; params: {'userId': ParamValue} }
    'knowledge_categories.index': { paramsTuple?: []; params?: {} }
    'creator_courses.index': { paramsTuple?: []; params?: {} }
    'creator_courses.store': { paramsTuple?: []; params?: {} }
    'creator_courses.update': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'creator_courses.create_chapter': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'creator_courses.create_lesson': { paramsTuple: [ParamValue]; params: {'chapterId': ParamValue} }
    'creator_courses.request_video_upload_url': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.delete_lesson_video': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.delete_lesson': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.destroy': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'creator_courses.upload_lesson_pdf': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.upsert_lesson_quiz': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.submit_for_publication': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'curator_reviews.pending_queue': { paramsTuple?: []; params?: {} }
    'curator_reviews.inspect_course': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'curator_reviews.review': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'company_admin.get_settings': { paramsTuple?: []; params?: {} }
    'company_admin.update_settings': { paramsTuple?: []; params?: {} }
    'company_admin.get_billing_quota': { paramsTuple?: []; params?: {} }
    'company_admin.upgrade_subscription': { paramsTuple?: []; params?: {} }
    'company_admin.list_gamification_rules': { paramsTuple?: []; params?: {} }
    'company_admin.upsert_gamification_rule': { paramsTuple?: []; params?: {} }
    'company_admin.list_gamification_levels': { paramsTuple?: []; params?: {} }
    'company_admin.upsert_gamification_level': { paramsTuple?: []; params?: {} }
    'company_admin.delete_gamification_level': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.knowledge_categories.index': { paramsTuple?: []; params?: {} }
    'company_admin.create_knowledge_category': { paramsTuple?: []; params?: {} }
    'company_admin.update_knowledge_category': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'company_admin.delete_knowledge_category': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'company_admin.list_users': { paramsTuple?: []; params?: {} }
    'company_admin.create_user': { paramsTuple?: []; params?: {} }
    'company_admin.update_user_role': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  GET: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'docs.openapi': { paramsTuple?: []; params?: {} }
    'auth.registration_companies': { paramsTuple?: []; params?: {} }
    'certificates.verify_public': { paramsTuple: [ParamValue]; params: {'verificationCode': ParamValue} }
    'auth.me': { paramsTuple?: []; params?: {} }
    'learning.catalog': { paramsTuple?: []; params?: {} }
    'learning.show': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'learning.get_signed_video_playback': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'quizzes.review': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'quizzes.leaderboard': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'certificates.my_certificates': { paramsTuple?: []; params?: {} }
    'social_feed.index': { paramsTuple?: []; params?: {} }
    'social_feed.list_comments': { paramsTuple: [ParamValue]; params: {'postId': ParamValue} }
    'leaderboards.learners': { paramsTuple?: []; params?: {} }
    'leaderboards.creators': { paramsTuple?: []; params?: {} }
    'public_profiles.show': { paramsTuple: [ParamValue]; params: {'userId': ParamValue} }
    'knowledge_categories.index': { paramsTuple?: []; params?: {} }
    'creator_courses.index': { paramsTuple?: []; params?: {} }
    'curator_reviews.pending_queue': { paramsTuple?: []; params?: {} }
    'curator_reviews.inspect_course': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'company_admin.get_settings': { paramsTuple?: []; params?: {} }
    'company_admin.get_billing_quota': { paramsTuple?: []; params?: {} }
    'company_admin.list_gamification_rules': { paramsTuple?: []; params?: {} }
    'company_admin.list_gamification_levels': { paramsTuple?: []; params?: {} }
    'admin.knowledge_categories.index': { paramsTuple?: []; params?: {} }
    'company_admin.list_users': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'docs.openapi': { paramsTuple?: []; params?: {} }
    'auth.registration_companies': { paramsTuple?: []; params?: {} }
    'certificates.verify_public': { paramsTuple: [ParamValue]; params: {'verificationCode': ParamValue} }
    'auth.me': { paramsTuple?: []; params?: {} }
    'learning.catalog': { paramsTuple?: []; params?: {} }
    'learning.show': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'learning.get_signed_video_playback': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'quizzes.review': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'quizzes.leaderboard': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'certificates.my_certificates': { paramsTuple?: []; params?: {} }
    'social_feed.index': { paramsTuple?: []; params?: {} }
    'social_feed.list_comments': { paramsTuple: [ParamValue]; params: {'postId': ParamValue} }
    'leaderboards.learners': { paramsTuple?: []; params?: {} }
    'leaderboards.creators': { paramsTuple?: []; params?: {} }
    'public_profiles.show': { paramsTuple: [ParamValue]; params: {'userId': ParamValue} }
    'knowledge_categories.index': { paramsTuple?: []; params?: {} }
    'creator_courses.index': { paramsTuple?: []; params?: {} }
    'curator_reviews.pending_queue': { paramsTuple?: []; params?: {} }
    'curator_reviews.inspect_course': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'company_admin.get_settings': { paramsTuple?: []; params?: {} }
    'company_admin.get_billing_quota': { paramsTuple?: []; params?: {} }
    'company_admin.list_gamification_rules': { paramsTuple?: []; params?: {} }
    'company_admin.list_gamification_levels': { paramsTuple?: []; params?: {} }
    'admin.knowledge_categories.index': { paramsTuple?: []; params?: {} }
    'company_admin.list_users': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'auth.register': { paramsTuple?: []; params?: {} }
    'auth.login': { paramsTuple?: []; params?: {} }
    'webhooks.cloudflare_stream': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'learning.enroll': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'learning.record_video_heartbeat': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'learning.record_pdf_page_view': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'quizzes.start': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'quizzes.submit': { paramsTuple: [ParamValue]; params: {'quizId': ParamValue} }
    'certificates.claim': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'social_feed.react': { paramsTuple: [ParamValue]; params: {'postId': ParamValue} }
    'social_feed.create_comment': { paramsTuple: [ParamValue]; params: {'postId': ParamValue} }
    'creator_courses.store': { paramsTuple?: []; params?: {} }
    'creator_courses.create_chapter': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'creator_courses.create_lesson': { paramsTuple: [ParamValue]; params: {'chapterId': ParamValue} }
    'creator_courses.request_video_upload_url': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.upload_lesson_pdf': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.submit_for_publication': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'curator_reviews.review': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'company_admin.upgrade_subscription': { paramsTuple?: []; params?: {} }
    'company_admin.create_knowledge_category': { paramsTuple?: []; params?: {} }
    'company_admin.create_user': { paramsTuple?: []; params?: {} }
  }
  PATCH: {
    'auth.update_language': { paramsTuple?: []; params?: {} }
    'auth.update_profile': { paramsTuple?: []; params?: {} }
    'creator_courses.update': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'company_admin.update_settings': { paramsTuple?: []; params?: {} }
    'company_admin.update_user_role': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  DELETE: {
    'social_feed.delete_comment': { paramsTuple: [ParamValue]; params: {'commentId': ParamValue} }
    'creator_courses.delete_lesson_video': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.delete_lesson': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'creator_courses.destroy': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'company_admin.delete_gamification_level': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'company_admin.delete_knowledge_category': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PUT: {
    'creator_courses.upsert_lesson_quiz': { paramsTuple: [ParamValue]; params: {'lessonId': ParamValue} }
    'company_admin.upsert_gamification_rule': { paramsTuple?: []; params?: {} }
    'company_admin.upsert_gamification_level': { paramsTuple?: []; params?: {} }
    'company_admin.update_knowledge_category': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}