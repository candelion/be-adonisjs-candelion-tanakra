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
import FeedPost from '#models/feed_post';
import User from '#models/user';
export default class FeedReaction extends BaseModel {
    static table = 'feed_reactions';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], FeedReaction.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedReaction.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedReaction.prototype, "feedPostId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedReaction.prototype, "userId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedReaction.prototype, "reactionType", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], FeedReaction.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], FeedReaction.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => FeedPost),
    __metadata("design:type", Object)
], FeedReaction.prototype, "feedPost", void 0);
__decorate([
    belongsTo(() => User),
    __metadata("design:type", Object)
], FeedReaction.prototype, "user", void 0);
//# sourceMappingURL=feed_reaction.js.map