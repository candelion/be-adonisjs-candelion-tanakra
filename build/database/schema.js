var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BaseModel, column } from '@adonisjs/lucid/orm';
import { DateTime } from 'luxon';
export class AuthAccessTokenSchema extends BaseModel {
    static $columns = ['abilities', 'createdAt', 'expiresAt', 'hash', 'id', 'lastUsedAt', 'name', 'tokenableId', 'type', 'updatedAt'];
    $columns = AuthAccessTokenSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], AuthAccessTokenSchema.prototype, "abilities", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], AuthAccessTokenSchema.prototype, "createdAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], AuthAccessTokenSchema.prototype, "expiresAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], AuthAccessTokenSchema.prototype, "hash", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", Number)
], AuthAccessTokenSchema.prototype, "id", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], AuthAccessTokenSchema.prototype, "lastUsedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], AuthAccessTokenSchema.prototype, "name", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], AuthAccessTokenSchema.prototype, "tokenableId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], AuthAccessTokenSchema.prototype, "type", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], AuthAccessTokenSchema.prototype, "updatedAt", void 0);
export class CertificateSchema extends BaseModel {
    static $columns = ['certificateNumber', 'companyId', 'companyNameSnapshot', 'courseId', 'courseTitleSnapshot', 'createdAt', 'fileSizeBytes', 'finalQuizAverage', 'id', 'issuedAt', 'issuedLanguage', 'pdfUrl', 'r2PdfKey', 'recipientNameSnapshot', 'templateSnapshot', 'userId', 'verificationCode'];
    $columns = CertificateSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "certificateNumber", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "companyNameSnapshot", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "courseId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "courseTitleSnapshot", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], CertificateSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CertificateSchema.prototype, "fileSizeBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "finalQuizAverage", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], CertificateSchema.prototype, "id", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], CertificateSchema.prototype, "issuedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CertificateSchema.prototype, "issuedLanguage", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "pdfUrl", void 0);
__decorate([
    column({ columnName: 'r2_pdf_key' }),
    __metadata("design:type", String)
], CertificateSchema.prototype, "r2PdfKey", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "recipientNameSnapshot", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CertificateSchema.prototype, "templateSnapshot", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "userId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CertificateSchema.prototype, "verificationCode", void 0);
export class ChapterSchema extends BaseModel {
    static $columns = ['companyId', 'courseId', 'createdAt', 'description', 'id', 'orderIndex', 'title', 'updatedAt'];
    $columns = ChapterSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], ChapterSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], ChapterSchema.prototype, "courseId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], ChapterSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], ChapterSchema.prototype, "description", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], ChapterSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], ChapterSchema.prototype, "orderIndex", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], ChapterSchema.prototype, "title", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], ChapterSchema.prototype, "updatedAt", void 0);
export class CompanySchema extends BaseModel {
    static $columns = ['allowSelfRegistration', 'autoPublishCourses', 'billingStatus', 'certificateTemplateConfig', 'createdAt', 'defaultLanguage', 'deletedAt', 'id', 'isActive', 'logoR2Key', 'maxStorageBytes', 'maxVideoSeconds', 'name', 'primaryDomain', 'slug', 'subscriptionEndsAt', 'subscriptionPlanId', 'subscriptionStartsAt', 'updatedAt', 'usedStorageBytes', 'usedVideoSeconds'];
    $columns = CompanySchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CompanySchema.prototype, "allowSelfRegistration", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CompanySchema.prototype, "autoPublishCourses", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "billingStatus", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "certificateTemplateConfig", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], CompanySchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "defaultLanguage", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "deletedAt", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], CompanySchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CompanySchema.prototype, "isActive", void 0);
__decorate([
    column({ columnName: 'logo_r2_key' }),
    __metadata("design:type", Object)
], CompanySchema.prototype, "logoR2Key", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "maxStorageBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "maxVideoSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CompanySchema.prototype, "name", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "primaryDomain", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CompanySchema.prototype, "slug", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "subscriptionEndsAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CompanySchema.prototype, "subscriptionPlanId", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "subscriptionStartsAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], CompanySchema.prototype, "updatedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "usedStorageBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CompanySchema.prototype, "usedVideoSeconds", void 0);
export class CourseEnrollmentSchema extends BaseModel {
    static $columns = ['averageQuizScore', 'companyId', 'completedAt', 'completedLessonsCount', 'completionExpAwarded', 'courseId', 'createdAt', 'creatorCompletionExpAwarded', 'enrolledAt', 'id', 'isCompleted', 'lastAccessedAt', 'progressPercentage', 'updatedAt', 'userId'];
    $columns = CourseEnrollmentSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseEnrollmentSchema.prototype, "averageQuizScore", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseEnrollmentSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CourseEnrollmentSchema.prototype, "completedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseEnrollmentSchema.prototype, "completedLessonsCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CourseEnrollmentSchema.prototype, "completionExpAwarded", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseEnrollmentSchema.prototype, "courseId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], CourseEnrollmentSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CourseEnrollmentSchema.prototype, "creatorCompletionExpAwarded", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], CourseEnrollmentSchema.prototype, "enrolledAt", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], CourseEnrollmentSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CourseEnrollmentSchema.prototype, "isCompleted", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CourseEnrollmentSchema.prototype, "lastAccessedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseEnrollmentSchema.prototype, "progressPercentage", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], CourseEnrollmentSchema.prototype, "updatedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseEnrollmentSchema.prototype, "userId", void 0);
export class CourseKnowledgeCategorySchema extends BaseModel {
    static $columns = ['companyId', 'courseId', 'createdAt', 'id', 'knowledgeCategoryId'];
    $columns = CourseKnowledgeCategorySchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], CourseKnowledgeCategorySchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseKnowledgeCategorySchema.prototype, "courseId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], CourseKnowledgeCategorySchema.prototype, "createdAt", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], CourseKnowledgeCategorySchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseKnowledgeCategorySchema.prototype, "knowledgeCategoryId", void 0);
export class CourseReviewSchema extends BaseModel {
    static $columns = ['companyId', 'courseId', 'createdAt', 'curatorId', 'decision', 'id', 'lessonNotes', 'overallNotes', 'reviewedAt', 'submissionRound', 'submittedByCreatorId'];
    $columns = CourseReviewSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReviewSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReviewSchema.prototype, "courseId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], CourseReviewSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReviewSchema.prototype, "curatorId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseReviewSchema.prototype, "decision", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], CourseReviewSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseReviewSchema.prototype, "lessonNotes", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseReviewSchema.prototype, "overallNotes", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], CourseReviewSchema.prototype, "reviewedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseReviewSchema.prototype, "submissionRound", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReviewSchema.prototype, "submittedByCreatorId", void 0);
export class CourseSchema extends BaseModel {
    static $columns = ['companyId', 'completedCount', 'createdAt', 'creatorId', 'deletedAt', 'description', 'enrolledCount', 'hasCertificate', 'id', 'passingGrade', 'publishExpAwarded', 'publishedAt', 'slug', 'status', 'submittedForReviewAt', 'thumbnailR2Key', 'thumbnailSizeBytes', 'title', 'totalDurationSeconds', 'totalLessonsCount', 'updatedAt'];
    $columns = CourseSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], CourseSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseSchema.prototype, "completedCount", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], CourseSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseSchema.prototype, "creatorId", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CourseSchema.prototype, "deletedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseSchema.prototype, "description", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseSchema.prototype, "enrolledCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CourseSchema.prototype, "hasCertificate", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], CourseSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseSchema.prototype, "passingGrade", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CourseSchema.prototype, "publishExpAwarded", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CourseSchema.prototype, "publishedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseSchema.prototype, "slug", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseSchema.prototype, "status", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CourseSchema.prototype, "submittedForReviewAt", void 0);
__decorate([
    column({ columnName: 'thumbnail_r2_key' }),
    __metadata("design:type", Object)
], CourseSchema.prototype, "thumbnailR2Key", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseSchema.prototype, "thumbnailSizeBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseSchema.prototype, "title", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseSchema.prototype, "totalDurationSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseSchema.prototype, "totalLessonsCount", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], CourseSchema.prototype, "updatedAt", void 0);
export class FeedCommentSchema extends BaseModel {
    static $columns = ['body', 'companyId', 'createdAt', 'deletedAt', 'feedPostId', 'id', 'parentCommentId', 'updatedAt', 'userId'];
    $columns = FeedCommentSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], FeedCommentSchema.prototype, "body", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedCommentSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], FeedCommentSchema.prototype, "createdAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], FeedCommentSchema.prototype, "deletedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedCommentSchema.prototype, "feedPostId", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], FeedCommentSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedCommentSchema.prototype, "parentCommentId", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], FeedCommentSchema.prototype, "updatedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedCommentSchema.prototype, "userId", void 0);
export class FeedPostSchema extends BaseModel {
    static $columns = ['actorUserId', 'bodyI18N', 'commentsCount', 'companyId', 'createdAt', 'deletedAt', 'id', 'isPinned', 'metadata', 'postType', 'reactionsCount', 'referenceId', 'referenceType', 'titleI18N', 'updatedAt'];
    $columns = FeedPostSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], FeedPostSchema.prototype, "actorUserId", void 0);
__decorate([
    column({ columnName: 'body_i18n' }),
    __metadata("design:type", Object)
], FeedPostSchema.prototype, "bodyI18N", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], FeedPostSchema.prototype, "commentsCount", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedPostSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], FeedPostSchema.prototype, "createdAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], FeedPostSchema.prototype, "deletedAt", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], FeedPostSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], FeedPostSchema.prototype, "isPinned", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedPostSchema.prototype, "metadata", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedPostSchema.prototype, "postType", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], FeedPostSchema.prototype, "reactionsCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedPostSchema.prototype, "referenceId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedPostSchema.prototype, "referenceType", void 0);
__decorate([
    column({ columnName: 'title_i18n' }),
    __metadata("design:type", Object)
], FeedPostSchema.prototype, "titleI18N", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], FeedPostSchema.prototype, "updatedAt", void 0);
export class FeedReactionSchema extends BaseModel {
    static $columns = ['companyId', 'createdAt', 'feedPostId', 'id', 'reactionType', 'updatedAt', 'userId'];
    $columns = FeedReactionSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], FeedReactionSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], FeedReactionSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedReactionSchema.prototype, "feedPostId", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], FeedReactionSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedReactionSchema.prototype, "reactionType", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], FeedReactionSchema.prototype, "updatedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedReactionSchema.prototype, "userId", void 0);
export class GamificationLevelSchema extends BaseModel {
    static $columns = ['badgeColor', 'badgeR2Key', 'companyId', 'createdAt', 'descriptionEn', 'descriptionId', 'id', 'levelNumber', 'minExp', 'nameEn', 'nameId', 'track', 'updatedAt'];
    $columns = GamificationLevelSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevelSchema.prototype, "badgeColor", void 0);
__decorate([
    column({ columnName: 'badge_r2_key' }),
    __metadata("design:type", Object)
], GamificationLevelSchema.prototype, "badgeR2Key", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevelSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], GamificationLevelSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], GamificationLevelSchema.prototype, "descriptionEn", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], GamificationLevelSchema.prototype, "descriptionId", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], GamificationLevelSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], GamificationLevelSchema.prototype, "levelNumber", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], GamificationLevelSchema.prototype, "minExp", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevelSchema.prototype, "nameEn", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevelSchema.prototype, "nameId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], GamificationLevelSchema.prototype, "track", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], GamificationLevelSchema.prototype, "updatedAt", void 0);
export class GamificationRuleSchema extends BaseModel {
    static $columns = ['actionType', 'companyId', 'createdAt', 'expAmount', 'id', 'isActive', 'labelEn', 'labelId', 'track', 'updatedAt'];
    $columns = GamificationRuleSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", Object)
], GamificationRuleSchema.prototype, "actionType", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationRuleSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], GamificationRuleSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], GamificationRuleSchema.prototype, "expAmount", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], GamificationRuleSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], GamificationRuleSchema.prototype, "isActive", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationRuleSchema.prototype, "labelEn", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationRuleSchema.prototype, "labelId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], GamificationRuleSchema.prototype, "track", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], GamificationRuleSchema.prototype, "updatedAt", void 0);
export class KnowledgeCategorySchema extends BaseModel {
    static $columns = ['colorHex', 'companyId', 'createdAt', 'descriptionEn', 'descriptionId', 'iconName', 'id', 'isActive', 'nameEn', 'nameId', 'slug', 'sortOrder', 'updatedAt'];
    $columns = KnowledgeCategorySchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], KnowledgeCategorySchema.prototype, "colorHex", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], KnowledgeCategorySchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], KnowledgeCategorySchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], KnowledgeCategorySchema.prototype, "descriptionEn", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], KnowledgeCategorySchema.prototype, "descriptionId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], KnowledgeCategorySchema.prototype, "iconName", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], KnowledgeCategorySchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], KnowledgeCategorySchema.prototype, "isActive", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], KnowledgeCategorySchema.prototype, "nameEn", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], KnowledgeCategorySchema.prototype, "nameId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], KnowledgeCategorySchema.prototype, "slug", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], KnowledgeCategorySchema.prototype, "sortOrder", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], KnowledgeCategorySchema.prototype, "updatedAt", void 0);
export class LessonProgressSchema extends BaseModel {
    static $columns = ['companyId', 'completedAt', 'courseId', 'createdAt', 'expAwarded', 'id', 'isCompleted', 'lastHeartbeatAt', 'lastPdfPage', 'lastWatchedSecond', 'lessonId', 'pdfCompleted', 'pdfCompletedAt', 'pdfPagesRead', 'pdfReadPercentage', 'uniqueWatchedSeconds', 'updatedAt', 'userId', 'videoCompleted', 'videoCompletedAt', 'videoWatchPercentage', 'watchedSegments'];
    $columns = LessonProgressSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], LessonProgressSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], LessonProgressSchema.prototype, "completedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], LessonProgressSchema.prototype, "courseId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], LessonProgressSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], LessonProgressSchema.prototype, "expAwarded", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], LessonProgressSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], LessonProgressSchema.prototype, "isCompleted", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], LessonProgressSchema.prototype, "lastHeartbeatAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], LessonProgressSchema.prototype, "lastPdfPage", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], LessonProgressSchema.prototype, "lastWatchedSecond", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], LessonProgressSchema.prototype, "lessonId", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], LessonProgressSchema.prototype, "pdfCompleted", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], LessonProgressSchema.prototype, "pdfCompletedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], LessonProgressSchema.prototype, "pdfPagesRead", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], LessonProgressSchema.prototype, "pdfReadPercentage", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], LessonProgressSchema.prototype, "uniqueWatchedSeconds", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], LessonProgressSchema.prototype, "updatedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], LessonProgressSchema.prototype, "userId", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], LessonProgressSchema.prototype, "videoCompleted", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], LessonProgressSchema.prototype, "videoCompletedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], LessonProgressSchema.prototype, "videoWatchPercentage", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], LessonProgressSchema.prototype, "watchedSegments", void 0);
export class LessonSchema extends BaseModel {
    static $columns = ['chapterId', 'companyId', 'contentType', 'courseId', 'createdAt', 'description', 'fileSizeBytes', 'hasQuiz', 'id', 'isPreview', 'orderIndex', 'pdfOriginalFilename', 'pdfTotalPages', 'r2PdfKey', 'streamVideoStatus', 'streamVideoUid', 'title', 'updatedAt', 'videoDurationSeconds', 'videoQuotaDeducted'];
    $columns = LessonSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], LessonSchema.prototype, "chapterId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], LessonSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], LessonSchema.prototype, "contentType", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], LessonSchema.prototype, "courseId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], LessonSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], LessonSchema.prototype, "description", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], LessonSchema.prototype, "fileSizeBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], LessonSchema.prototype, "hasQuiz", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], LessonSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], LessonSchema.prototype, "isPreview", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], LessonSchema.prototype, "orderIndex", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], LessonSchema.prototype, "pdfOriginalFilename", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], LessonSchema.prototype, "pdfTotalPages", void 0);
__decorate([
    column({ columnName: 'r2_pdf_key' }),
    __metadata("design:type", Object)
], LessonSchema.prototype, "r2PdfKey", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], LessonSchema.prototype, "streamVideoStatus", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], LessonSchema.prototype, "streamVideoUid", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], LessonSchema.prototype, "title", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], LessonSchema.prototype, "updatedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], LessonSchema.prototype, "videoDurationSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], LessonSchema.prototype, "videoQuotaDeducted", void 0);
export class MediaUsageLogSchema extends BaseModel {
    static $columns = ['actorUserId', 'assetReference', 'companyId', 'createdAt', 'id', 'idempotencyKey', 'mediaProvider', 'metadata', 'operation', 'storageBytesDelta', 'videoSecondsDelta'];
    $columns = MediaUsageLogSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", Object)
], MediaUsageLogSchema.prototype, "actorUserId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], MediaUsageLogSchema.prototype, "assetReference", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], MediaUsageLogSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], MediaUsageLogSchema.prototype, "createdAt", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], MediaUsageLogSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], MediaUsageLogSchema.prototype, "idempotencyKey", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], MediaUsageLogSchema.prototype, "mediaProvider", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], MediaUsageLogSchema.prototype, "metadata", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], MediaUsageLogSchema.prototype, "operation", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], MediaUsageLogSchema.prototype, "storageBytesDelta", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], MediaUsageLogSchema.prototype, "videoSecondsDelta", void 0);
export class QuizAnswerSchema extends BaseModel {
    static $columns = ['companyId', 'createdAt', 'earnedExp', 'id', 'isCorrect', 'quizAttemptId', 'quizQuestionId', 'selectedOptionKey'];
    $columns = QuizAnswerSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAnswerSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], QuizAnswerSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAnswerSchema.prototype, "earnedExp", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], QuizAnswerSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], QuizAnswerSchema.prototype, "isCorrect", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAnswerSchema.prototype, "quizAttemptId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAnswerSchema.prototype, "quizQuestionId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], QuizAnswerSchema.prototype, "selectedOptionKey", void 0);
export class QuizAttemptSchema extends BaseModel {
    static $columns = ['companyId', 'correctCount', 'createdAt', 'durationSeconds', 'earnedExp', 'id', 'isPassed', 'quizId', 'scorePercentage', 'startedAt', 'status', 'submittedAt', 'totalQuestions', 'updatedAt', 'userId'];
    $columns = QuizAttemptSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAttemptSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAttemptSchema.prototype, "correctCount", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], QuizAttemptSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], QuizAttemptSchema.prototype, "durationSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAttemptSchema.prototype, "earnedExp", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], QuizAttemptSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], QuizAttemptSchema.prototype, "isPassed", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAttemptSchema.prototype, "quizId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAttemptSchema.prototype, "scorePercentage", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], QuizAttemptSchema.prototype, "startedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], QuizAttemptSchema.prototype, "status", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], QuizAttemptSchema.prototype, "submittedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAttemptSchema.prototype, "totalQuestions", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], QuizAttemptSchema.prototype, "updatedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAttemptSchema.prototype, "userId", void 0);
export class QuizQuestionSchema extends BaseModel {
    static $columns = ['companyId', 'correctOptionKey', 'createdAt', 'expReward', 'explanation', 'id', 'options', 'orderIndex', 'questionText', 'quizId', 'updatedAt'];
    $columns = QuizQuestionSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], QuizQuestionSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizQuestionSchema.prototype, "correctOptionKey", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], QuizQuestionSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizQuestionSchema.prototype, "expReward", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizQuestionSchema.prototype, "explanation", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], QuizQuestionSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], QuizQuestionSchema.prototype, "options", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizQuestionSchema.prototype, "orderIndex", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizQuestionSchema.prototype, "questionText", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizQuestionSchema.prototype, "quizId", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], QuizQuestionSchema.prototype, "updatedAt", void 0);
export class QuizSchema extends BaseModel {
    static $columns = ['companyId', 'courseId', 'createdAt', 'description', 'id', 'lessonId', 'passingScore', 'timeLimitSeconds', 'title', 'updatedAt'];
    $columns = QuizSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", String)
], QuizSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizSchema.prototype, "courseId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], QuizSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], QuizSchema.prototype, "description", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], QuizSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizSchema.prototype, "lessonId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizSchema.prototype, "passingScore", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], QuizSchema.prototype, "timeLimitSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizSchema.prototype, "title", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], QuizSchema.prototype, "updatedAt", void 0);
export class SubscriptionInvoiceSchema extends BaseModel {
    static $columns = ['amount', 'companyId', 'createdAt', 'currency', 'externalReferenceId', 'id', 'invoiceNumber', 'metadata', 'paidAt', 'paymentGateway', 'paymentUrl', 'periodEndsAt', 'periodStartsAt', 'status', 'subscriptionPlanId', 'updatedAt'];
    $columns = SubscriptionInvoiceSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoiceSchema.prototype, "amount", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoiceSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], SubscriptionInvoiceSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoiceSchema.prototype, "currency", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoiceSchema.prototype, "externalReferenceId", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], SubscriptionInvoiceSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoiceSchema.prototype, "invoiceNumber", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoiceSchema.prototype, "metadata", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], SubscriptionInvoiceSchema.prototype, "paidAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoiceSchema.prototype, "paymentGateway", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoiceSchema.prototype, "paymentUrl", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], SubscriptionInvoiceSchema.prototype, "periodEndsAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], SubscriptionInvoiceSchema.prototype, "periodStartsAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoiceSchema.prototype, "status", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoiceSchema.prototype, "subscriptionPlanId", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], SubscriptionInvoiceSchema.prototype, "updatedAt", void 0);
export class SubscriptionPlanSchema extends BaseModel {
    static $columns = ['billingCycleDays', 'code', 'createdAt', 'descriptionEn', 'descriptionId', 'features', 'id', 'isActive', 'isPublic', 'maxStorageBytes', 'maxUsers', 'maxVideoSeconds', 'nameEn', 'nameId', 'priceIdr', 'priceUsdCents', 'sortOrder', 'updatedAt'];
    $columns = SubscriptionPlanSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionPlanSchema.prototype, "billingCycleDays", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionPlanSchema.prototype, "code", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], SubscriptionPlanSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlanSchema.prototype, "descriptionEn", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlanSchema.prototype, "descriptionId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlanSchema.prototype, "features", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], SubscriptionPlanSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], SubscriptionPlanSchema.prototype, "isActive", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], SubscriptionPlanSchema.prototype, "isPublic", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlanSchema.prototype, "maxStorageBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlanSchema.prototype, "maxUsers", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlanSchema.prototype, "maxVideoSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionPlanSchema.prototype, "nameEn", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionPlanSchema.prototype, "nameId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlanSchema.prototype, "priceIdr", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlanSchema.prototype, "priceUsdCents", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionPlanSchema.prototype, "sortOrder", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], SubscriptionPlanSchema.prototype, "updatedAt", void 0);
export class UserKnowledgeMetricSchema extends BaseModel {
    static $columns = ['activityPoints', 'companyId', 'coursesCompletedCount', 'createdAt', 'id', 'knowledgeCategoryId', 'lastActivityAt', 'lessonsCompletedCount', 'quizzesCompletedCount', 'updatedAt', 'userId'];
    $columns = UserKnowledgeMetricSchema.$columns;
}
__decorate([
    column(),
    __metadata("design:type", Object)
], UserKnowledgeMetricSchema.prototype, "activityPoints", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], UserKnowledgeMetricSchema.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], UserKnowledgeMetricSchema.prototype, "coursesCompletedCount", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], UserKnowledgeMetricSchema.prototype, "createdAt", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], UserKnowledgeMetricSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], UserKnowledgeMetricSchema.prototype, "knowledgeCategoryId", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], UserKnowledgeMetricSchema.prototype, "lastActivityAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], UserKnowledgeMetricSchema.prototype, "lessonsCompletedCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], UserKnowledgeMetricSchema.prototype, "quizzesCompletedCount", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], UserKnowledgeMetricSchema.prototype, "updatedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], UserKnowledgeMetricSchema.prototype, "userId", void 0);
export class UserSchema extends BaseModel {
    static $columns = ['avatarR2Key', 'bio', 'companyId', 'createdAt', 'creatorExp', 'creatorLevelId', 'deletedAt', 'department', 'email', 'fullName', 'id', 'isActive', 'jobTitle', 'lastLoginAt', 'learnerExp', 'learnerLevelId', 'password', 'preferredLanguage', 'role', 'updatedAt'];
    $columns = UserSchema.$columns;
}
__decorate([
    column({ columnName: 'avatar_r2_key' }),
    __metadata("design:type", Object)
], UserSchema.prototype, "avatarR2Key", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "bio", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "companyId", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], UserSchema.prototype, "createdAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "creatorExp", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "creatorLevelId", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], UserSchema.prototype, "deletedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "department", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], UserSchema.prototype, "email", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], UserSchema.prototype, "fullName", void 0);
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], UserSchema.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], UserSchema.prototype, "isActive", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "jobTitle", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], UserSchema.prototype, "lastLoginAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "learnerExp", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "learnerLevelId", void 0);
__decorate([
    column({ serializeAs: null }),
    __metadata("design:type", String)
], UserSchema.prototype, "password", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "preferredLanguage", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], UserSchema.prototype, "role", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], UserSchema.prototype, "updatedAt", void 0);
//# sourceMappingURL=schema.js.map