import { EventEmitter } from 'node:events';
import { DateTime } from 'luxon';
import { Redis } from 'ioredis';
import env from '#start/env';
import redis from '@adonisjs/redis/services/main';
import Notification from '#models/notification';
import Company from '#models/company';
import User from '#models/user';
const localNotificationBus = new EventEmitter();
localNotificationBus.setMaxListeners(1000);
export default class NotificationService {
    static channelName(companyId, userId) {
        return `vexora:notifications:${companyId}:${userId}`;
    }
    static serialize(notification, locale) {
        return {
            id: notification.id,
            type: notification.type,
            title: notification.titleI18n?.[locale] ?? notification.titleI18n?.en ?? '',
            body: notification.bodyI18n?.[locale] ?? notification.bodyI18n?.en ?? '',
            titleI18n: notification.titleI18n,
            bodyI18n: notification.bodyI18n,
            actionUrl: notification.actionUrl,
            referenceType: notification.referenceType,
            referenceId: notification.referenceId,
            metadata: notification.metadata ?? {},
            isRead: Boolean(notification.readAt),
            readAt: notification.readAt?.toISO() ?? null,
            createdAt: notification.createdAt.toISO() ?? new Date().toISOString(),
        };
    }
    async broadcastLive(notification) {
        const channel = NotificationService.channelName(notification.companyId, notification.userId);
        const rawPayload = JSON.stringify({
            id: notification.id,
            type: notification.type,
            titleI18n: notification.titleI18n,
            bodyI18n: notification.bodyI18n,
            actionUrl: notification.actionUrl,
            referenceType: notification.referenceType,
            referenceId: notification.referenceId,
            metadata: notification.metadata ?? {},
            isRead: false,
            readAt: null,
            createdAt: notification.createdAt.toISO() ?? new Date().toISOString(),
        });
        localNotificationBus.emit(channel, rawPayload);
        try {
            await redis.publish(channel, rawPayload);
        }
        catch {
        }
    }
    subscribeUserStream(companyId, userId, locale, onNotification) {
        const channel = NotificationService.channelName(companyId, userId);
        const seenIds = new Set();
        const dispatchRaw = (raw) => {
            try {
                const parsed = JSON.parse(raw);
                if (seenIds.has(parsed.id))
                    return;
                seenIds.add(parsed.id);
                if (seenIds.size > 200) {
                    const oldest = seenIds.values().next().value;
                    if (oldest)
                        seenIds.delete(oldest);
                }
                onNotification({
                    ...parsed,
                    title: parsed.titleI18n?.[locale] ?? parsed.titleI18n?.en ?? '',
                    body: parsed.bodyI18n?.[locale] ?? parsed.bodyI18n?.en ?? '',
                });
            }
            catch {
            }
        };
        localNotificationBus.on(channel, dispatchRaw);
        let subscriber = null;
        try {
            subscriber = new Redis({
                host: env.get('REDIS_HOST'),
                port: env.get('REDIS_PORT'),
                password: env.get('REDIS_PASSWORD') || undefined,
                db: env.get('REDIS_DB', 0),
                maxRetriesPerRequest: 1,
                enableReadyCheck: false,
                connectTimeout: 2000,
                retryStrategy: (times) => (times <= 3 ? Math.min(times * 500, 1500) : null),
            });
            subscriber.on('error', () => {
            });
            subscriber.on('message', (msgChannel, message) => {
                if (msgChannel === channel) {
                    dispatchRaw(message);
                }
            });
            void subscriber.subscribe(channel).catch(() => { });
        }
        catch {
            subscriber = null;
        }
        return async () => {
            localNotificationBus.off(channel, dispatchRaw);
            if (subscriber) {
                const sub = subscriber;
                subscriber = null;
                try {
                    if (sub.status === 'ready') {
                        await Promise.race([
                            sub.unsubscribe(channel),
                            new Promise((resolve) => setTimeout(resolve, 500)),
                        ]);
                    }
                }
                catch {
                }
                finally {
                    sub.disconnect();
                }
            }
        };
    }
    async sendToUser(input) {
        const created = await Notification.create({
            companyId: input.companyId,
            userId: input.userId,
            actorUserId: input.actorUserId ?? null,
            type: input.type,
            titleI18n: input.titleI18n,
            bodyI18n: input.bodyI18n,
            actionUrl: input.actionUrl ?? null,
            referenceType: input.referenceType ?? null,
            referenceId: input.referenceId ?? null,
            metadata: input.metadata ?? {},
            readAt: null,
        });
        await this.broadcastLive(created);
        return created;
    }
    async sendToUsers(companyId, userIds, payload) {
        const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
        if (uniqueIds.length === 0)
            return [];
        const createdList = await Notification.createMany(uniqueIds.map((userId) => ({
            companyId,
            userId,
            actorUserId: payload.actorUserId ?? null,
            type: payload.type,
            titleI18n: payload.titleI18n,
            bodyI18n: payload.bodyI18n,
            actionUrl: payload.actionUrl ?? null,
            referenceType: payload.referenceType ?? null,
            referenceId: payload.referenceId ?? null,
            metadata: payload.metadata ?? {},
            readAt: null,
        })));
        await Promise.all(createdList.map((n) => this.broadcastLive(n)));
        return createdList;
    }
    async notifyRoles(companyId, roles, payload, excludeUserId) {
        const recipients = await User.query()
            .where('company_id', companyId)
            .whereIn('role', roles)
            .where('is_active', true)
            .whereNull('deleted_at')
            .select('id');
        const targetIds = recipients
            .map((u) => u.id)
            .filter((id) => !excludeUserId || id !== excludeUserId);
        return this.sendToUsers(companyId, targetIds, payload);
    }
    async checkAndNotifyQuotaThreshold(companyId, kind) {
        const company = await Company.find(companyId);
        if (!company)
            return;
        const used = kind === 'video' ? Number(company.usedVideoSeconds) : Number(company.usedStorageBytes);
        const max = kind === 'video' ? Number(company.maxVideoSeconds) : Number(company.maxStorageBytes);
        if (max <= 0)
            return;
        const pct = (used / max) * 100;
        const threshold = pct >= 100 ? 100 : pct >= 80 ? 80 : 0;
        if (threshold === 0)
            return;
        const dedupeKey = `notif:quota:${companyId}:${kind}:${threshold}`;
        try {
            const acquired = await redis.set(dedupeKey, '1', 'EX', 60 * 60 * 24, 'NX');
            if (!acquired)
                return;
        }
        catch {
        }
        const titleEn = kind === 'video'
            ? threshold >= 100
                ? 'Video Duration Quota Reached (100%)'
                : 'Video Duration Quota Almost Full (80%+)'
            : threshold >= 100
                ? 'File Storage Quota Reached (100%)'
                : 'File Storage Quota Almost Full (80%+)';
        const titleId = kind === 'video'
            ? threshold >= 100
                ? 'Kuota Durasi Video Penuh (100%)'
                : 'Kuota Durasi Video Hampir Penuh (80%+)'
            : threshold >= 100
                ? 'Kuota Penyimpanan File Penuh (100%)'
                : 'Kuota Penyimpanan File Hampir Penuh (80%+)';
        const usedFormatted = kind === 'video'
            ? `${(used / 60).toFixed(1)} / ${(max / 60).toFixed(0)} min`
            : `${(used / 1024 ** 3).toFixed(2)} / ${(max / 1024 ** 3).toFixed(0)} GB`;
        await this.notifyRoles(companyId, ['company_admin'], {
            type: 'quota_warning',
            titleI18n: { en: titleEn, id: titleId },
            bodyI18n: {
                en: `Your company has used ${pct.toFixed(0)}% (${usedFormatted}). Upgrade your plan or delete unused media to free space.`,
                id: `Perusahaan Anda telah menggunakan ${pct.toFixed(0)}% (${usedFormatted}). Upgrade paket atau hapus media yang tidak terpakai untuk membebaskan kuota.`,
            },
            actionUrl: '/admin',
            referenceType: 'company',
            referenceId: company.id,
            metadata: { kind, threshold, percentage: Number(pct.toFixed(1)) },
        });
    }
    async listForUser(params) {
        const page = Math.max(1, params.page ?? 1);
        const limit = Math.min(50, Math.max(1, params.limit ?? 20));
        const query = Notification.query()
            .where('company_id', params.companyId)
            .where('user_id', params.userId)
            .orderBy('created_at', 'desc');
        if (params.unreadOnly) {
            query.whereNull('read_at');
        }
        const [paginated, unreadCount] = await Promise.all([
            query.paginate(page, limit),
            this.getUnreadCount(params.companyId, params.userId),
        ]);
        return {
            meta: paginated.getMeta(),
            unreadCount,
            items: paginated.all().map((n) => NotificationService.serialize(n, params.locale)),
        };
    }
    async getUnreadCount(companyId, userId) {
        const row = await Notification.query()
            .where('company_id', companyId)
            .where('user_id', userId)
            .whereNull('read_at')
            .count('* as total')
            .first();
        return Number(row?.$extras.total ?? 0);
    }
    async markAsRead(companyId, userId, notificationId) {
        const notif = await Notification.query()
            .where('id', notificationId)
            .where('company_id', companyId)
            .where('user_id', userId)
            .first();
        if (!notif)
            return null;
        if (!notif.readAt) {
            notif.readAt = DateTime.utc();
            await notif.save();
        }
        return notif;
    }
    async markAllAsRead(companyId, userId) {
        await Notification.query()
            .where('company_id', companyId)
            .where('user_id', userId)
            .whereNull('read_at')
            .update({ read_at: DateTime.utc().toSQL() });
    }
    async deleteForUser(companyId, userId, notificationId) {
        const notif = await Notification.query()
            .where('id', notificationId)
            .where('company_id', companyId)
            .where('user_id', userId)
            .first();
        if (!notif)
            return false;
        await notif.delete();
        return true;
    }
}
//# sourceMappingURL=notification_service.js.map