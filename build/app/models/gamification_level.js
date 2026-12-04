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
export default class GamificationLevel extends BaseModel {
    static table = 'gamification_levels';
    getLocalizedName(locale) {
        return locale === 'id' ? this.nameId : this.nameEn;
    }
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], GamificationLevel.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevel.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevel.prototype, "track", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], GamificationLevel.prototype, "levelNumber", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevel.prototype, "nameEn", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevel.prototype, "nameId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], GamificationLevel.prototype, "descriptionEn", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], GamificationLevel.prototype, "descriptionId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], GamificationLevel.prototype, "minExp", void 0);
__decorate([
    column({ columnName: 'badge_r2_key' }),
    __metadata("design:type", Object)
], GamificationLevel.prototype, "badgeR2Key", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], GamificationLevel.prototype, "badgeColor", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], GamificationLevel.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], GamificationLevel.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => Company),
    __metadata("design:type", Object)
], GamificationLevel.prototype, "company", void 0);
//# sourceMappingURL=gamification_level.js.map