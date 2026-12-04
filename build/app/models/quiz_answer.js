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
import QuizAttempt from '#models/quiz_attempt';
import QuizQuestion from '#models/quiz_question';
export default class QuizAnswer extends BaseModel {
    static table = 'quiz_answers';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], QuizAnswer.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAnswer.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAnswer.prototype, "quizAttemptId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], QuizAnswer.prototype, "quizQuestionId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], QuizAnswer.prototype, "selectedOptionKey", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], QuizAnswer.prototype, "isCorrect", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], QuizAnswer.prototype, "earnedExp", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], QuizAnswer.prototype, "createdAt", void 0);
__decorate([
    belongsTo(() => QuizAttempt),
    __metadata("design:type", Object)
], QuizAnswer.prototype, "attempt", void 0);
__decorate([
    belongsTo(() => QuizQuestion),
    __metadata("design:type", Object)
], QuizAnswer.prototype, "question", void 0);
//# sourceMappingURL=quiz_answer.js.map