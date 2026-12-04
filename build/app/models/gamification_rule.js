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
import Company from '#models/company';
export default class GamificationRule extends BaseModel {
    static table = 'gamification_rules';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], GamificationRule.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationRule.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationRule.prototype, "track", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationRule.prototype, "actionType", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], GamificationRule.prototype, "expAmount", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationRule.prototype, "labelEn", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationRule.prototype, "labelId", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], GamificationRule.prototype, "isActive", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], GamificationRule.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], GamificationRule.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => Company),
    __metadata("design:type", Object)
], GamificationRule.prototype, "company", void 0);
//# sourceMappingURL=gamification_rule.js.map