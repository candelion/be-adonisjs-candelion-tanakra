var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { DateTime } from 'luxon';
import { BaseModel, belongsTo, column, hasMany, manyToMany } from '@adonisjs/lucid/orm';
import Company from '#models/company';
import User from '#models/user';
import Chapter from '#models/chapter';
import Lesson from '#models/lesson';
import KnowledgeCategory from '#models/knowledge_category';
import CourseReview from '#models/course_review';
export default class Course extends BaseModel {
    static table = 'courses';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], Course.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Course.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Course.prototype, "creatorId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Course.prototype, "title", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Course.prototype, "slug", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Course.prototype, "description", void 0);
__decorate([
    column({ columnName: 'thumbnail_r2_key' }),
    __metadata("design:type", Object)
], Course.prototype, "thumbnailR2Key", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Course.prototype, "thumbnailSizeBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], Course.prototype, "hasCertificate", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Course.prototype, "passingGrade", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Course.prototype, "status", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Course.prototype, "totalLessonsCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Course.prototype, "totalDurationSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Course.prototype, "enrolledCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Course.prototype, "completedCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], Course.prototype, "publishExpAwarded", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], Course.prototype, "submittedForReviewAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], Course.prototype, "publishedAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], Course.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], Course.prototype, "updatedAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], Course.prototype, "deletedAt", void 0);
__decorate([
    belongsTo(() => Company),
    __metadata("design:type", Object)
], Course.prototype, "company", void 0);
__decorate([
    belongsTo(() => User, { foreignKey: 'creatorId' }),
    __metadata("design:type", Object)
], Course.prototype, "creator", void 0);
__decorate([
    hasMany(() => Chapter),
    __metadata("design:type", Object)
], Course.prototype, "chapters", void 0);
__decorate([
    hasMany(() => Lesson),
    __metadata("design:type", Object)
], Course.prototype, "lessons", void 0);
__decorate([
    hasMany(() => CourseReview),
    __metadata("design:type", Object)
], Course.prototype, "reviews", void 0);
__decorate([
    manyToMany(() => KnowledgeCategory, {
        pivotTable: 'course_knowledge_categories',
        pivotForeignKey: 'course_id',
        pivotRelatedForeignKey: 'knowledge_category_id',
        pivotColumns: ['company_id'],
    }),
    __metadata("design:type", Object)
], Course.prototype, "knowledgeCategories", void 0);
//# sourceMappingURL=course.js.map