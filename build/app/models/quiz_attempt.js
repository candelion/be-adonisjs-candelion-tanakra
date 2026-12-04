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
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm';
import Quiz from '#models/quiz';
import User from '#models/user';
import QuizAnswer from '#models/quiz_answer';
export default class QuizAttempt extends BaseModel {
    static table = 'quiz_attempts';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], QuizAttempt.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAttempt.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAttempt.prototype, "quizId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAttempt.prototype, "userId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAttempt.prototype, "status", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], QuizAttempt.prototype, "startedAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], QuizAttempt.prototype, "submittedAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], QuizAttempt.prototype, "durationSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAttempt.prototype, "scorePercentage", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAttempt.prototype, "correctCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAttempt.prototype, "totalQuestions", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAttempt.prototype, "earnedExp", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], QuizAttempt.prototype, "isPassed", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], QuizAttempt.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], QuizAttempt.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => Quiz),
    __metadata("design:type", Object)
], QuizAttempt.prototype, "quiz", void 0);
__decorate([
    belongsTo(() => User),
    __metadata("design:type", Object)
], QuizAttempt.prototype, "user", void 0);
__decorate([
    hasMany(() => QuizAnswer),
    __metadata("design:type", Object)
], QuizAttempt.prototype, "answers", void 0);
//# sourceMappingURL=quiz_attempt.js.map