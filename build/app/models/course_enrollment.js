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
import User from '#models/user';
import Course from '#models/course';
export default class CourseEnrollment extends BaseModel {
    static table = 'course_enrollments';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], CourseEnrollment.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseEnrollment.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseEnrollment.prototype, "userId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], CourseEnrollment.prototype, "courseId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseEnrollment.prototype, "completedLessonsCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], CourseEnrollment.prototype, "progressPercentage", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], CourseEnrollment.prototype, "averageQuizScore", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CourseEnrollment.prototype, "isCompleted", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CourseEnrollment.prototype, "completionExpAwarded", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], CourseEnrollment.prototype, "creatorCompletionExpAwarded", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], CourseEnrollment.prototype, "enrolledAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CourseEnrollment.prototype, "lastAccessedAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], CourseEnrollment.prototype, "completedAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], CourseEnrollment.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], CourseEnrollment.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => User),
    __metadata("design:type", Object)
], CourseEnrollment.prototype, "user", void 0);
__decorate([
    belongsTo(() => Course),
    __metadata("design:type", Object)
], CourseEnrollment.prototype, "course", void 0);
//# sourceMappingURL=course_enrollment.js.map