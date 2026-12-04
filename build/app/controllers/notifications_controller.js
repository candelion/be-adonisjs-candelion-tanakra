import NotificationService from '#services/notification_service';
import VexoraException from '#exceptions/vexora_exception';
export default class NotificationsController {
    notifications = new NotificationService();
    async index({ auth, tenantCompanyId, request, locale }) {
        const user = auth.getUserOrFail();
        const parsedPage = Number(request.input('page', 1));
        const parsedLimit = Number(request.input('limit', 20));
        const page = Number.isFinite(parsedPage) ? Math.max(1, Math.floor(parsedPage)) : 1;
        const limit = Number.isFinite(parsedLimit)
            ? Math.min(50, Math.max(1, Math.floor(parsedLimit)))
            : 20;
        const unreadOnly = String(request.input('unreadOnly', 'false')) === 'true';
        const result = await this.notifications.listForUser({
            companyId: tenantCompanyId,
            userId: user.id,
            locale,
            page,
            limit,
            unreadOnly,
        });
        return {
            success: true,
            meta: result.meta,
            data: {
                unreadCount: result.unreadCount,
                items: result.items,
            },
        };
    }
    async unreadCount({ auth, tenantCompanyId }) {
        const user = auth.getUserOrFail();
        const unreadCount = await this.notifications.getUnreadCount(tenantCompanyId, user.id);
        return {
            success: true,
            data: { unreadCount },
        };
    }
    async stream({ auth, tenantCompanyId, locale, request, response }) {
        const user = auth.getUserOrFail();
        const rawRes = response.response;
        const stagedHeaders = {};
        for (const [key, val] of Object.entries(response.getHeaders())) {
            if (val !== undefined) {
                stagedHeaders[key] = val;
            }
        }
        rawRes.writeHead(200, {
            ...stagedHeaders,
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
            'X-Accel-Buffering': 'no',
        });
        const sendEvent = (eventName, data) => {
            if (rawRes.writableEnded)
                return;
            rawRes.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
        };
        const initialUnread = await this.notifications.getUnreadCount(tenantCompanyId, user.id);
        sendEvent('connected', { unreadCount: initialUnread, timestamp: new Date().toISOString() });
        const unsubscribe = this.notifications.subscribeUserStream(tenantCompanyId, user.id, locale, (item) => {
            sendEvent('notification', item);
        });
        const heartbeat = setInterval(() => {
            if (!rawRes.writableEnded) {
                rawRes.write(': heartbeat\n\n');
            }
        }, 25_000);
        await new Promise((resolve) => {
            let cleanedUp = false;
            const cleanup = () => {
                if (cleanedUp)
                    return;
                cleanedUp = true;
                clearInterval(heartbeat);
                void unsubscribe().finally(() => {
                    if (!rawRes.writableEnded) {
                        rawRes.end();
                    }
                    resolve();
                });
            };
            request.request.once('close', cleanup);
            request.request.once('aborted', cleanup);
        });
    }
    async markAsRead({ auth, tenantCompanyId, params }) {
        const user = auth.getUserOrFail();
        const updated = await this.notifications.markAsRead(tenantCompanyId, user.id, params.id);
        if (!updated) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const unreadCount = await this.notifications.getUnreadCount(tenantCompanyId, user.id);
        return {
            success: true,
            data: { id: updated.id, readAt: updated.readAt?.toISO() ?? null, unreadCount },
        };
    }
    async markAllAsRead({ auth, tenantCompanyId }) {
        const user = auth.getUserOrFail();
        await this.notifications.markAllAsRead(tenantCompanyId, user.id);
        return {
            success: true,
            data: { unreadCount: 0 },
        };
    }
    async destroy({ auth, tenantCompanyId, params }) {
        const user = auth.getUserOrFail();
        const deleted = await this.notifications.deleteForUser(tenantCompanyId, user.id, params.id);
        if (!deleted) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const unreadCount = await this.notifications.getUnreadCount(tenantCompanyId, user.id);
        return {
            success: true,
            data: { unreadCount },
        };
    }
}
//# sourceMappingURL=notifications_controller.js.map