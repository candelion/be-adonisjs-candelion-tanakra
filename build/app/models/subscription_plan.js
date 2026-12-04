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
import { BaseModel, column } from '@adonisjs/lucid/orm';
export default class SubscriptionPlan extends BaseModel {
    static table = 'subscription_plans';
    getLocalizedName(locale) {
        return locale === 'id' ? this.nameId : this.nameEn;
    }
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "code", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "nameEn", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "nameId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlan.prototype, "descriptionEn", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlan.prototype, "descriptionId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "priceIdr", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "priceUsdCents", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "billingCycleDays", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "maxVideoSeconds", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "maxStorageBytes", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlan.prototype, "maxUsers", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionPlan.prototype, "features", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], SubscriptionPlan.prototype, "isActive", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], SubscriptionPlan.prototype, "isPublic", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "sortOrder", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], SubscriptionPlan.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], SubscriptionPlan.prototype, "updatedAt", void 0);
//# sourceMappingURL=subscription_plan.js.map