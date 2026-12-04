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
export default class Certificate extends BaseModel {
    static table = 'certificates';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], Certificate.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "userId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "courseId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "verificationCode", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "certificateNumber", void 0);
__decorate([
    column({ columnName: 'r2_pdf_key' }),
    __metadata("design:type", String)
], Certificate.prototype, "r2PdfKey", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "pdfUrl", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Certificate.prototype, "fileSizeBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Certificate.prototype, "finalQuizAverage", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "issuedLanguage", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "recipientNameSnapshot", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "courseTitleSnapshot", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Certificate.prototype, "companyNameSnapshot", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Certificate.prototype, "templateSnapshot", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], Certificate.prototype, "issuedAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], Certificate.prototype, "createdAt", void 0);
__decorate([
    belongsTo(() => User),
    __metadata("design:type", Object)
], Certificate.prototype, "user", void 0);
__decorate([
    belongsTo(() => Course),
    __metadata("design:type", Object)
], Certificate.prototype, "course", void 0);
//# sourceMappingURL=certificate.js.map