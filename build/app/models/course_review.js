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
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm';
import Course from '#models/course';
import User from '#models/user';
export default class CourseReview extends BaseModel {
    static table = 'course_reviews';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], CourseReview.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReview.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReview.prototype, "courseId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReview.prototype, "curatorId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReview.prototype, "submittedByCreatorId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseReview.prototype, "submissionRound", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseReview.prototype, "decision", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseReview.prototype, "overallNotes", void 0);
__decorate([
    column({
        prepare: (value) => JSON.stringify(value ?? []),
    }),
    __metadata("design:type", Array)
], CourseReview.prototype, "lessonNotes", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], CourseReview.prototype, "reviewedAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], CourseReview.prototype, "createdAt", void 0);
__decorate([
    belongsTo(() => Course),
    __metadata("design:type", Object)
], CourseReview.prototype, "course", void 0);
__decorate([
    belongsTo(() => User, { foreignKey: 'curatorId' }),
    __metadata("design:type", Object)
], CourseReview.prototype, "curator", void 0);
//# sourceMappingURL=course_review.js.map