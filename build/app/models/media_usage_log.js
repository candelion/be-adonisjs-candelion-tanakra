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
export default class MediaUsageLog extends BaseModel {
    static table = 'media_usage_logs';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], MediaUsageLog.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], MediaUsageLog.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], MediaUsageLog.prototype, "actorUserId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], MediaUsageLog.prototype, "mediaProvider", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], MediaUsageLog.prototype, "operation", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], MediaUsageLog.prototype, "videoSecondsDelta", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], MediaUsageLog.prototype, "storageBytesDelta", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], MediaUsageLog.prototype, "videoCountDelta", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], MediaUsageLog.prototype, "fileCountDelta", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], MediaUsageLog.prototype, "assetReference", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], MediaUsageLog.prototype, "idempotencyKey", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], MediaUsageLog.prototype, "metadata", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], MediaUsageLog.prototype, "createdAt", void 0);
//# sourceMappingURL=media_usage_log.js.map