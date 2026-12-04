import { DateTime } from 'luxon';
import db from '@adonisjs/lucid/services/db';
import FeedPost from '#models/feed_post';
import FeedReaction from '#models/feed_reaction';
import FeedComment from '#models/feed_comment';
import FeedInteracted from '#events/feed_interacted';
import { createCommentValidator, reactFeedPostValidator } from '#validators/feed';
import VexoraException from '#exceptions/vexora_exception';
export default class SocialFeedController {
    async index({ auth, tenantCompanyId, request, locale }) {
        const user = auth.getUserOrFail();
        const rawPage = Number(request.input('page', 1));
        const rawLimit = Number(request.input('limit', 15));
        const page = Number.isFinite(rawPage) ? Math.max(1, Math.floor(rawPage)) : 1;
        const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, Math.floor(rawLimit))) : 15;
        const posts = await FeedPost.query()
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .preload('actor', (q) => q.preload('learnerLevel').preload('creatorLevel'))
            .orderBy('is_pinned', 'desc')
            .orderBy('created_at', 'desc')
            .paginate(page, limit);
        const postList = posts.all();
        const postIds = postList.map((p) => p.id);
        const breakdownByPost = new Map();
        const myReactionByPost = new Map();
        if (postIds.length > 0) {
            const [aggregatedRows, userReactionRows] = await Promise.all([
                db
                    .from('feed_reactions')
                    .where('company_id', tenantCompanyId)
                    .whereIn('feed_post_id', postIds)
                    .select('feed_post_id', 'reaction_type')
                    .count('* as total')
                    .groupBy('feed_post_id', 'reaction_type'),
                db
                    .from('feed_reactions')
                    .where('company_id', tenantCompanyId)
                    .where('user_id', user.id)
                    .whereIn('feed_post_id', postIds)
                    .select('feed_post_id', 'reaction_type'),
            ]);
            for (const row of aggregatedRows) {
                const entry = breakdownByPost.get(row.feed_post_id) ?? {
                    like: 0,
                    celebrate: 0,
                    insightful: 0,
                    fire: 0,
                };
                if (row.reaction_type in entry) {
                    entry[row.reaction_type] = Number(row.total);
                }
                breakdownByPost.set(row.feed_post_id, entry);
            }
            for (const row of userReactionRows) {
                myReactionByPost.set(row.feed_post_id, row.reaction_type);
            }
        }
        return {
            success: true,
            meta: posts.getMeta(),
            data: postList.map((post) => {
                const reactionBreakdown = breakdownByPost.get(post.id) ?? {
                    like: 0,
                    celebrate: 0,
                    insightful: 0,
                    fire: 0,
                };
                const myReaction = myReactionByPost.get(post.id) ?? null;
                return {
                    id: post.id,
                    postType: post.postType,
                    title: post.titleI18n?.[locale] ?? post.titleI18n?.en ?? '',
                    body: post.bodyI18n?.[locale] ?? post.bodyI18n?.en ?? '',
                    titleI18n: post.titleI18n,
                    bodyI18n: post.bodyI18n,
                    metadata: post.metadata,
                    referenceType: post.referenceType,
                    referenceId: post.referenceId,
                    reactionsCount: post.reactionsCount,
                    commentsCount: post.commentsCount,
                    reactionBreakdown,
                    myReaction,
                    isPinned: post.isPinned,
                    createdAt: post.createdAt.toISO(),
                    actor: {
                        id: post.actor.id,
                        fullName: post.actor.fullName,
                        avatarR2Key: post.actor.avatarR2Key,
                        jobTitle: post.actor.jobTitle,
                        learnerLevelName: post.actor.learnerLevel?.getLocalizedName(locale) ?? null,
                        creatorLevelName: post.actor.creatorLevel?.getLocalizedName(locale) ?? null,
                    },
                };
            }),
        };
    }
    async react({ auth, tenantCompanyId, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const payload = await request.validateUsing(reactFeedPostValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const post = await FeedPost.query()
            .where('id', params.postId)
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .first();
        if (!post) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        let action = 'added';
        let activeReaction = payload.reactionType;
        await db.transaction(async (trx) => {
            const existing = await FeedReaction.query({ client: trx })
                .where('feed_post_id', post.id)
                .where('user_id', user.id)
                .first();
            if (existing && existing.reactionType === payload.reactionType) {
                await existing.useTransaction(trx).delete();
                await trx.rawQuery('UPDATE feed_posts SET reactions_count = GREATEST(0, reactions_count - 1) WHERE id = ?', [post.id]);
                action = 'removed';
                activeReaction = null;
            }
            else if (existing) {
                existing.reactionType = payload.reactionType;
                await existing.useTransaction(trx).save();
                action = 'updated';
            }
            else {
                await FeedReaction.create({
                    companyId: tenantCompanyId,
                    feedPostId: post.id,
                    userId: user.id,
                    reactionType: payload.reactionType,
                }, { client: trx });
                await FeedPost.query({ client: trx }).where('id', post.id).increment('reactions_count', 1);
                action = 'added';
            }
        });
        if (action === 'added') {
            await FeedInteracted.dispatch({
                companyId: tenantCompanyId,
                postId: post.id,
                postAuthorId: post.actorUserId,
                actorUserId: user.id,
                actorName: user.fullName,
                interaction: 'reaction',
                reactionType: payload.reactionType,
            });
        }
        return {
            success: true,
            data: {
                feedPostId: post.id,
                action,
                myReaction: activeReaction,
            },
        };
    }
    async listComments({ tenantCompanyId, params, request }) {
        const post = await FeedPost.query()
            .where('id', params.postId)
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .first();
        if (!post) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const rawPage = Number(request.input('page', 1));
        const rawLimit = Number(request.input('limit', 30));
        const page = Number.isFinite(rawPage) ? Math.max(1, Math.floor(rawPage)) : 1;
        const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 30;
        const comments = await FeedComment.query()
            .where('company_id', tenantCompanyId)
            .where('feed_post_id', params.postId)
            .whereNull('deleted_at')
            .preload('user')
            .orderBy('created_at', 'asc')
            .paginate(page, limit);
        return {
            success: true,
            meta: comments.getMeta(),
            data: comments.all().map((c) => ({
                id: c.id,
                feedPostId: c.feedPostId,
                parentCommentId: c.parentCommentId,
                body: c.body,
                createdAt: c.createdAt.toISO(),
                user: {
                    id: c.user.id,
                    fullName: c.user.fullName,
                    avatarR2Key: c.user.avatarR2Key,
                    jobTitle: c.user.jobTitle,
                },
            })),
        };
    }
    async createComment({ auth, tenantCompanyId, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const payload = await request.validateUsing(createCommentValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const post = await FeedPost.query()
            .where('id', params.postId)
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .first();
        if (!post) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        if (payload.parentCommentId) {
            const parentComment = await FeedComment.query()
                .where('id', payload.parentCommentId)
                .where('company_id', tenantCompanyId)
                .where('feed_post_id', post.id)
                .whereNull('deleted_at')
                .first();
            if (!parentComment) {
                throw new VexoraException('messages.tenant.not_found', {
                    status: 404,
                    code: 'E_PARENT_COMMENT_NOT_FOUND',
                });
            }
        }
        const comment = await db.transaction(async (trx) => {
            const created = await FeedComment.create({
                companyId: tenantCompanyId,
                feedPostId: post.id,
                userId: user.id,
                parentCommentId: payload.parentCommentId ?? null,
                body: payload.body,
            }, { client: trx });
            await FeedPost.query({ client: trx }).where('id', post.id).increment('comments_count', 1);
            return created;
        });
        await comment.load('user');
        await FeedInteracted.dispatch({
            companyId: tenantCompanyId,
            postId: post.id,
            postAuthorId: post.actorUserId,
            actorUserId: user.id,
            actorName: user.fullName,
            interaction: 'comment',
            commentPreview: payload.body,
        });
        return {
            success: true,
            data: {
                id: comment.id,
                feedPostId: comment.feedPostId,
                parentCommentId: comment.parentCommentId,
                body: comment.body,
                createdAt: comment.createdAt.toISO(),
                user: {
                    id: comment.user.id,
                    fullName: comment.user.fullName,
                    avatarR2Key: comment.user.avatarR2Key,
                    jobTitle: comment.user.jobTitle,
                },
            },
        };
    }
    async deleteComment({ auth, tenantCompanyId, params }) {
        const user = auth.getUserOrFail();
        const comment = await FeedComment.query()
            .where('id', params.commentId)
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .first();
        if (!comment || (comment.userId !== user.id && user.role !== 'company_admin')) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        await db.transaction(async (trx) => {
            comment.deletedAt = DateTime.utc();
            await comment.useTransaction(trx).save();
            await trx.rawQuery('UPDATE feed_posts SET comments_count = GREATEST(0, comments_count - 1) WHERE id = ?', [comment.feedPostId]);
        });
        return { success: true };
    }
    async togglePin({ tenantCompanyId, params }) {
        const post = await FeedPost.query()
            .where('id', params.postId)
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .first();
        if (!post) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        post.isPinned = !post.isPinned;
        await post.save();
        return {
            success: true,
            data: { id: post.id, isPinned: post.isPinned },
        };
    }
    async deletePost({ tenantCompanyId, params }) {
        const post = await FeedPost.query()
            .where('id', params.postId)
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .first();
        if (!post) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        post.deletedAt = DateTime.utc();
        await post.save();
        return { success: true };
    }
}
//# sourceMappingURL=social_feed_controller.js.map