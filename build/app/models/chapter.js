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
import Course from '#models/course';
import Lesson from '#models/lesson';
export default class Chapter extends BaseModel {
    static table = 'chapters';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], Chapter.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Chapter.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Chapter.prototype, "courseId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Chapter.prototype, "title", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Chapter.prototype, "description", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Chapter.prototype, "orderIndex", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], Chapter.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], Chapter.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => Course),
    __metadata("design:type", Object)
], Chapter.prototype, "course", void 0);
__decorate([
    hasMany(() => Lesson),
    __metadata("design:type", Object)
], Chapter.prototype, "lessons", void 0);
//# sourceMappingURL=chapter.js.map