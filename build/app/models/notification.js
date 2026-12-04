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
export default class Notification extends BaseModel {
    static table = 'notifications';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], Notification.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Notification.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Notification.prototype, "userId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Notification.prototype, "actorUserId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], Notification.prototype, "type", void 0);
__decorate([
    column({ columnName: 'title_i18n' }),
    __metadata("design:type", Object)
], Notification.prototype, "titleI18n", void 0);
__decorate([
    column({ columnName: 'body_i18n' }),
    __metadata("design:type", Object)
], Notification.prototype, "bodyI18n", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Notification.prototype, "actionUrl", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Notification.prototype, "referenceType", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Notification.prototype, "referenceId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], Notification.prototype, "metadata", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], Notification.prototype, "readAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], Notification.prototype, "createdAt", void 0);
__decorate([
    belongsTo(() => User, { foreignKey: 'userId' }),
    __metadata("design:type", Object)
], Notification.prototype, "recipient", void 0);
__decorate([
    belongsTo(() => User, { foreignKey: 'actorUserId' }),
    __metadata("design:type", Object)
], Notification.prototype, "actor", void 0);
//# sourceMappingURL=notification.js.map