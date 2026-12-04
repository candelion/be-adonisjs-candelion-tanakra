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
import SubscriptionPlan from '#models/subscription_plan';
import User from '#models/user';
import KnowledgeCategory from '#models/knowledge_category';
export default class Company extends BaseModel {
    static table = 'companies';
    get remainingVideoSeconds() {
        return Math.max(0, Number(this.maxVideoSeconds) - Number(this.usedVideoSeconds));
    }
    get remainingStorageBytes() {
        return Math.max(0, Number(this.maxStorageBytes) - Number(this.usedStorageBytes));
    }
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], Company.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Company.prototype, "subscriptionPlanId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Company.prototype, "name", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Company.prototype, "slug", void 0);
__decorate([
    column({ columnName: 'logo_r2_key' }),
    __metadata("design:type", Object)
], Company.prototype, "logoR2Key", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Company.prototype, "primaryDomain", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Company.prototype, "defaultLanguage", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], Company.prototype, "autoPublishCourses", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], Company.prototype, "allowSelfRegistration", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Company.prototype, "billingStatus", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], Company.prototype, "subscriptionStartsAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], Company.prototype, "subscriptionEndsAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Company.prototype, "maxVideoSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Company.prototype, "usedVideoSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Company.prototype, "maxStorageBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Company.prototype, "usedStorageBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Company.prototype, "uploadedVideosCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Company.prototype, "uploadedReelsCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], Company.prototype, "uploadedFilesCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Company.prototype, "certificateTemplateConfig", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], Company.prototype, "isActive", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], Company.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], Company.prototype, "updatedAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], Company.prototype, "deletedAt", void 0);
__decorate([
    belongsTo(() => SubscriptionPlan),
    __metadata("design:type", Object)
], Company.prototype, "subscriptionPlan", void 0);
__decorate([
    hasMany(() => User),
    __metadata("design:type", Object)
], Company.prototype, "users", void 0);
__decorate([
    hasMany(() => KnowledgeCategory),
    __metadata("design:type", Object)
], Company.prototype, "knowledgeCategories", void 0);
//# sourceMappingURL=company.js.map