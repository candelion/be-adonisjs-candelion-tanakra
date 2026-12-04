import type { HttpContext } from '@adonisjs/core/http'
import NotificationService from '#services/notification_service'
import TanakraException from '#exceptions/tanakra_exception'

/**
 * Kotak masuk notifikasi dan kanal SSE. Semua operasi dibatasi ke
 * pengguna yang sedang login.
 */
export default class NotificationsController {
  private notifications = new NotificationService()

  /**
   * GET /api/v1/notifications?page=1&limit=20&unreadOnly=false
   */
  async index({ auth, request, locale }: HttpContext) {
    const user = auth.getUserOrFail()
    const parsedPage = Number(request.input('page', 1))
    const parsedLimit = Number(request.input('limit', 20))
    const page = Number.isFinite(parsedPage) ? Math.max(1, Math.floor(parsedPage)) : 1
    const limit = Number.isFinite(parsedLimit)
      ? Math.min(50, Math.max(1, Math.floor(parsedLimit)))
      : 20
    const unreadOnly = String(request.input('unreadOnly', 'false')) === 'true'

    const result = await this.notifications.listForUser({
      userId: user.id,
      locale,
      page,
      limit,
      unreadOnly,
    })

    return {
      success: true,
      meta: result.meta,
      data: {
        unreadCount: result.unreadCount,
        items: result.items,
      },
    }
  }

  /**
   * GET /api/v1/notifications/unread-count
   */
  async unreadCount({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const unreadCount = await this.notifications.getUnreadCount(user.id)
    return {
      success: true,
      data: { unreadCount },
    }
  }

  /**
   * GET /api/v1/notifications/stream
   * Kanal Server-Sent Events yang didukung Redis Pub/Sub.
   */
  async stream({ auth, locale, request, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const rawRes = response.response

    const stagedHeaders: Record<string, string | string[] | number> = {}
    for (const [key, val] of Object.entries(response.getHeaders())) {
      if (val !== undefined) {
        stagedHeaders[key] = val as string | string[] | number
      }
    }

    rawRes.writeHead(200, {
      ...stagedHeaders,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    })

    const sendEvent = (eventName: string, data: unknown) => {
      if (rawRes.writableEnded) return
      rawRes.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
    }

    const initialUnread = await this.notifications.getUnreadCount(user.id)
    sendEvent('connected', { unreadCount: initialUnread, timestamp: new Date().toISOString() })

    const unsubscribe = this.notifications.subscribeUserStream(user.id, locale, (item) => {
      sendEvent('notification', item)
    })

    const heartbeat = setInterval(() => {
      if (!rawRes.writableEnded) {
        rawRes.write(': heartbeat\n\n')
      }
    }, 25_000)

    try {
      await new Promise<void>((resolve) => {
        let cleanedUp = false
        const cleanup = () => {
          if (cleanedUp) return
          cleanedUp = true
          clearInterval(heartbeat)
          resolve()
        }

        request.request.once('close', cleanup)
        request.request.once('aborted', cleanup)
      })
    } finally {
      clearInterval(heartbeat)
      await unsubscribe()
      if (!rawRes.writableEnded) {
        rawRes.end()
      }
    }
  }

  /**
   * PATCH /api/v1/notifications/:id/read
   */
  async markAsRead({ auth, params }: HttpContext) {
    const user = auth.getUserOrFail()
    const updated = await this.notifications.markAsRead(user.id, params.id)
    if (!updated) {
      throw new TanakraException('messages.common.not_found', { status: 404, code: 'E_NOT_FOUND' })
    }
    const unreadCount = await this.notifications.getUnreadCount(user.id)
    return {
      success: true,
      data: { id: updated.id, readAt: updated.readAt?.toISO() ?? null, unreadCount },
    }
  }

  /**
   * PATCH /api/v1/notifications/read-all
   */
  async markAllAsRead({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    await this.notifications.markAllAsRead(user.id)
    return {
      success: true,
      data: { unreadCount: 0 },
    }
  }

  /**
   * DELETE /api/v1/notifications/:id
   */
  async destroy({ auth, params }: HttpContext) {
    const user = auth.getUserOrFail()
    const deleted = await this.notifications.deleteForUser(user.id, params.id)
    if (!deleted) {
      throw new TanakraException('messages.common.not_found', { status: 404, code: 'E_NOT_FOUND' })
    }
    const unreadCount = await this.notifications.getUnreadCount(user.id)
    return {
      success: true,
      data: { unreadCount },
    }
  }
}
