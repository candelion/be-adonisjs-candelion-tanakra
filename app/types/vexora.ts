import type { I18n } from '@adonisjs/i18n'
import type Company from '#models/company'

export type SupportedLocale = 'en' | 'id'

export type UserRole = 'platform_super_admin' | 'company_admin' | 'curator' | 'creator' | 'learner'

export type CompanyInternalRole = Exclude<UserRole, 'platform_super_admin'>

export type BillingStatus = 'trial' | 'active' | 'past_due' | 'suspended' | 'cancelled'

export type GamificationTrack = 'learner' | 'creator'

export type GamificationActionType =
  | 'lesson_video_completed'
  | 'lesson_pdf_completed'
  | 'quiz_passed'
  | 'quiz_top_rank'
  | 'course_completed'
  | 'certificate_earned'
  | 'creator_course_published'
  | 'creator_lesson_added'
  | 'creator_course_completed_by_learner'

export type CourseStatus = 'draft' | 'pending_review' | 'revision_needed' | 'published'

export type ReviewDecision = 'approved' | 'rejected_with_notes'

export type LessonContentType = 'video' | 'pdf' | 'video_and_pdf'

export type VideoSource = 'cloudflare_stream' | 'youtube'

export type VideoFormat = 'standard' | 'reel'

export type StreamVideoStatus = 'pending_upload' | 'processing' | 'ready' | 'error'

/**
 * Platform Media Quota Constants:
 * Every Rp 5.000.000 tier step grants 1.000 video minutes and 500 GB file storage.
 * Portrait Short Reels are strictly capped at 2 minutes (120 seconds).
 */
export const REEL_MAX_DURATION_SECONDS = 120
export const QUOTA_UNIT_PRICE_IDR = 5_000_000
export const VIDEO_MINUTES_PER_5M_IDR = 1000
export const STORAGE_GB_PER_5M_IDR = 500

export type QuizAttemptStatus = 'in_progress' | 'submitted'

export type FeedPostType =
  | 'level_up_learner'
  | 'level_up_creator'
  | 'course_completed'
  | 'certificate_earned'
  | 'quiz_rank_one'
  | 'course_published'

export type FeedReactionType = 'like' | 'celebrate' | 'insightful' | 'fire'

export type NotificationType =
  | 'course_submitted_for_review'
  | 'course_approved'
  | 'course_revision_needed'
  | 'certificate_issued'
  | 'level_up'
  | 'quiz_rank_one'
  | 'feed_reaction'
  | 'feed_comment'
  | 'quota_warning'
  | 'system'

export interface BilingualText {
  en: string
  id: string
}

export interface QuizOption {
  key: string
  text: string
}

export interface LessonReviewNote {
  chapterId: string
  lessonId: string
  note: string
}

export interface CertificateTemplateConfig {
  accentColor?: string
  signatoryName?: string
  signatoryTitle?: BilingualText
  organizationTagline?: BilingualText
}

declare module '@adonisjs/core/http' {
  interface HttpContext {
    i18n: I18n
    locale: SupportedLocale
    tenantCompanyId?: string
    tenantCompany?: Company
  }
}
