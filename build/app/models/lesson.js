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
import { BaseModel, belongsTo, column, hasOne } from '@adonisjs/lucid/orm';
import Course from '#models/course';
import Chapter from '#models/chapter';
import Quiz from '#models/quiz';
export default class Lesson extends BaseModel {
    static table = 'lessons';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], Lesson.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Lesson.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Lesson.prototype, "courseId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Lesson.prototype, "chapterId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Lesson.prototype, "title", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "description", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Lesson.prototype, "orderIndex", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Lesson.prototype, "contentType", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "videoSource", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Lesson.prototype, "videoFormat", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "streamVideoUid", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "streamVideoStatus", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "youtubeUrl", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "youtubeVideoId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "videoAspectRatio", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "videoWidth", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "videoHeight", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Lesson.prototype, "videoDurationSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], Lesson.prototype, "videoQuotaDeducted", void 0);
__decorate([
    column({ columnName: 'r2_pdf_key' }),
    __metadata("design:type", Object)
], Lesson.prototype, "r2PdfKey", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Lesson.prototype, "pdfOriginalFilename", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Lesson.prototype, "pdfTotalPages", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Lesson.prototype, "fileSizeBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], Lesson.prototype, "hasQuiz", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], Lesson.prototype, "isPreview", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], Lesson.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], Lesson.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => Course),
    __metadata("design:type", Object)
], Lesson.prototype, "course", void 0);
__decorate([
    belongsTo(() => Chapter),
    __metadata("design:type", Object)
], Lesson.prototype, "chapter", void 0);
__decorate([
    hasOne(() => Quiz),
    __metadata("design:type", Object)
], Lesson.prototype, "quiz", void 0);
//# sourceMappingURL=lesson.js.map