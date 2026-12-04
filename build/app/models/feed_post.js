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
import User from '#models/user';
import FeedReaction from '#models/feed_reaction';
import FeedComment from '#models/feed_comment';
export default class FeedPost extends BaseModel {
    static table = 'feed_posts';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], FeedPost.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedPost.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedPost.prototype, "actorUserId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], FeedPost.prototype, "postType", void 0);
__decorate([
    column({ columnName: 'title_i18n' }),
    __metadata("design:type", Object)
], FeedPost.prototype, "titleI18n", void 0);
__decorate([
    column({ columnName: 'body_i18n' }),
    __metadata("design:type", Object)
], FeedPost.prototype, "bodyI18n", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedPost.prototype, "metadata", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedPost.prototype, "referenceType", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], FeedPost.prototype, "referenceId", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], FeedPost.prototype, "reactionsCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], FeedPost.prototype, "commentsCount", void 0);
__decorate([
    column(),
    __metadata("design:type", Boolean)
], FeedPost.prototype, "isPinned", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], FeedPost.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], FeedPost.prototype, "updatedAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], FeedPost.prototype, "deletedAt", void 0);
__decorate([
    belongsTo(() => User, { foreignKey: 'actorUserId' }),
    __metadata("design:type", Object)
], FeedPost.prototype, "actor", void 0);
__decorate([
    hasMany(() => FeedReaction),
    __metadata("design:type", Object)
], FeedPost.prototype, "reactions", void 0);
__decorate([
    hasMany(() => FeedComment),
    __metadata("design:type", Object)
], FeedPost.prototype, "comments", void 0);
//# sourceMappingURL=feed_post.js.map