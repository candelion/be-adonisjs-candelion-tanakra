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
import hash from '@adonisjs/core/services/hash';
import { compose } from '@adonisjs/core/helpers';
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm';
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid';
import { DbAccessTokensProvider } from '@adonisjs/auth/access_tokens';
import Company from '#models/company';
import GamificationLevel from '#models/gamification_level';
import Certificate from '#models/certificate';
import UserKnowledgeMetric from '#models/user_knowledge_metric';
const AuthFinder = withAuthFinder(() => hash.use('scrypt'), {
    uids: ['email'],
    passwordColumnName: 'password',
});
export default class User extends compose(BaseModel, AuthFinder) {
    static table = 'users';
    static accessTokens = DbAccessTokensProvider.forModel(User, {
        expiresIn: '30 days',
        prefix: 'vxr_',
        table: 'auth_access_tokens',
        type: 'auth_token',
        tokenSecretLength: 40,
    });
    get initials() {
        const parts = this.fullName.trim().split(/\s+/);
        if (parts.length >= 2) {
            return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
        }
        return this.fullName.slice(0, 2).toUpperCase();
    }
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], User.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], User.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], User.prototype, "role", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], User.prototype, "fullName", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], User.prototype, "email", void 0);
__decorate([
    column({ serializeAs: null }),
    __metadata("design:type", String)
], User.prototype, "password", void 0);
__decorate([
    column({ columnName: 'avatar_r2_key' }),
    __metadata("design:type", Object)
], User.prototype, "avatarR2Key", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], User.prototype, "jobTitle", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], User.prototype, "department", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], User.prototype, "bio", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], User.prototype, "preferredLanguage", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], User.prototype, "learnerExp", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], User.prototype, "learnerLevelId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], User.prototype, "creatorExp", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], User.prototype, "creatorLevelId", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], User.prototype, "isActive", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], User.prototype, "lastLoginAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], User.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], User.prototype, "updatedAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], User.prototype, "deletedAt", void 0);
__decorate([
    belongsTo(() => Company),
    __metadata("design:type", Object)
], User.prototype, "company", void 0);
__decorate([
    belongsTo(() => GamificationLevel, { foreignKey: 'learnerLevelId' }),
    __metadata("design:type", Object)
], User.prototype, "learnerLevel", void 0);
__decorate([
    belongsTo(() => GamificationLevel, { foreignKey: 'creatorLevelId' }),
    __metadata("design:type", Object)
], User.prototype, "creatorLevel", void 0);
__decorate([
    hasMany(() => Certificate),
    __metadata("design:type", Object)
], User.prototype, "certificates", void 0);
__decorate([
    hasMany(() => UserKnowledgeMetric),
    __metadata("design:type", Object)
], User.prototype, "knowledgeMetrics", void 0);
//# sourceMappingURL=user.js.map