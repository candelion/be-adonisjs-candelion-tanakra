import { EventEmitter } from 'node:events'
import { DateTime } from 'luxon'
import { Redis } from 'ioredis'
import env from '#start/env'
import Notification from '#models/notification'
import User from '#models/user'
import { getFailFastRedis } from '#services/redis_utils'
import type {
  BilingualText,
  NotificationType,
  SupportedLocale,
  UserRole,
} from '../types/tanakra.js'

export interface CreateNotificationInput {
  userId: string
  actorUserId?: string | null
  type: NotificationType
  titleI18n: BilingualText
  bodyI18n: BilingualText
  actionUrl?: string | null
  referenceType?: string | null
  referenceId?: string | null
  metadata?: Record<string, unknown>
}

export interface SerializedNotification {
  id: string
  type: NotificationType
  title: string
  body: string
  titleI18n: BilingualText
  bodyI18n: BilingualText
  actionUrl: string | null
  referenceType: string | null
  referenceId: string | null
  metadata: Record<string, unknown>
  isRead: boolean
  readAt: string | null
  createdAt: string
}

interface LiveNotificationPayload {
  id: string
  type: NotificationType
  titleI18n: BilingualText
  bodyI18n: BilingualText
  actionUrl: string | null
  referenceType: string | null
  referenceId: string | null
  metadata: Record<string, unknown>
  isRead: boolean
  readAt: string | null
  createdAt: string
}

/**
 * Bus lokal dalam proses untuk pengiriman SSE ketika Redis Pub/Sub tidak tersedia.
 * Redis Pub/Sub dipakai untuk menyebarkan notifikasi antar instance.
 */
const localNotificationBus = new EventEmitter()
localNotificationBus.setMaxListeners(1000)

export default class NotificationService {
  static channelName(userId: string): string {
    return `tanakra:notifications:${userId}`
  }

  static serialize(notification: Notification, locale: SupportedLocale): SerializedNotification {
    return {
      id: notification.id,
      type: notification.type,
      title: notification.titleI18n?.[locale] ?? notification.titleI18n?.id ?? '',
      body: notification.bodyI18n?.[locale] ?? notification.bodyI18n?.id ?? '',
      titleI18n: notification.titleI18n,
      bodyI18n: notification.bodyI18n,
      actionUrl: notification.actionUrl,
      referenceType: notification.referenceType,
      referenceId: notification.referenceId,
      metadata: notification.metadata ?? {},
      isRead: Boolean(notification.readAt),
      readAt: notification.readAt?.toISO() ?? null,
      createdAt: notification.createdAt.toISO() ?? new Date().toISOString(),
    }
  }

  private toLivePayload(notification: Notification): LiveNotificationPayload {
    return {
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
    }
  }

  private async broadcastLive(notification: Notification) {
    const channel = NotificationService.channelName(notification.userId)
    const rawPayload = JSON.stringify(this.toLivePayload(notification))

    localNotificationBus.emit(channel, rawPayload)

    try {
      await getFailFastRedis().publish(channel, rawPayload)
    } catch {
      // Pelanggan SSE di proses ini tetap menerima event lewat localNotificationBus
    }
  }

  /**
   * Menghubungkan satu koneksi SSE ke notifikasi pengguna.
   * Mengembalikan fungsi `unsubscribe()` yang menutup koneksi Redis pelanggan.
   */
  subscribeUserStream(
    userId: string,
    locale: SupportedLocale,
    onNotification: (item: SerializedNotification) => void
  ): () => Promise<void> {
    const channel = NotificationService.channelName(userId)
    const seenIds = new Set<string>()

    const dispatchRaw = (raw: string) => {
      try {
        const parsed = JSON.parse(raw) as LiveNotificationPayload
        if (seenIds.has(parsed.id)) return
        seenIds.add(parsed.id)
        if (seenIds.size > 200) {
          const oldest = seenIds.values().next().value
          if (oldest) seenIds.delete(oldest)
        }

        onNotification({
          ...parsed,
          title: parsed.titleI18n?.[locale] ?? parsed.titleI18n?.id ?? '',
          body: parsed.bodyI18n?.[locale] ?? parsed.bodyI18n?.id ?? '',
        })
      } catch {
        // Abaikan payload event yang rusak
      }
    }

    localNotificationBus.on(channel, dispatchRaw)

    let subscriber: Redis | null = null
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
      })

      subscriber.on('error', () => {
        // Turun ke localNotificationBus ketika Redis tidak tersedia
      })
      subscriber.on('message', (msgChannel: string, message: string) => {
        if (msgChannel === channel) {
          dispatchRaw(message)
        }
      })
      void subscriber.subscribe(channel).catch(() => {})
    } catch {
      subscriber = null
    }

    return async () => {
      localNotificationBus.off(channel, dispatchRaw)
      if (subscriber) {
        const sub = subscriber
        subscriber = null
        try {
          if (sub.status === 'ready') {
            await Promise.race([
              sub.unsubscribe(channel),
              new Promise((resolve) => setTimeout(resolve, 500)),
            ])
          }
        } catch {
          // Abaikan error putus koneksi Redis
        } finally {
          sub.disconnect()
        }
      }
    }
  }

  /**
   * Menyimpan notifikasi di PostgreSQL lalu menyiarkannya lewat SSE.
   */
  async sendToUser(input: CreateNotificationInput): Promise<Notification> {
    const created = await Notification.create({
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
    })

    await this.broadcastLive(created)
    return created
  }

  /**
   * Mengirim notifikasi yang sama ke beberapa pengguna.
   */
  async sendToUsers(
    userIds: string[],
    payload: Omit<CreateNotificationInput, 'userId'>
  ): Promise<Notification[]> {
    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)))
    if (uniqueIds.length === 0) return []

    const createdList = await Notification.createMany(
      uniqueIds.map((userId) => ({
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
      }))
    )

    for (const notification of createdList) {
      await this.broadcastLive(notification)
    }
    return createdList
  }

  /**
   * Memberi notifikasi ke semua pengguna aktif dengan peran tertentu.
   */
  async notifyRoles(
    roles: UserRole[],
    payload: Omit<CreateNotificationInput, 'userId'>,
    excludeUserId?: string
  ) {
    const recipients = await User.query()
      .whereIn('role', roles)
      .where('is_active', true)
      .whereNull('deleted_at')
      .select('id')

    const targetIds = recipients
      .map((user) => user.id)
      .filter((id) => !excludeUserId || id !== excludeUserId)

    return this.sendToUsers(targetIds, payload)
  }

  async listForUser(params: {
    userId: string
    locale: SupportedLocale
    page?: number
    limit?: number
    unreadOnly?: boolean
  }) {
    const page = Math.max(1, params.page ?? 1)
    const limit = Math.min(50, Math.max(1, params.limit ?? 20))

    const query = Notification.query().where('user_id', params.userId).orderBy('created_at', 'desc')

    if (params.unreadOnly) {
      query.whereNull('read_at')
    }

    const [paginated, unreadCount] = await Promise.all([
      query.paginate(page, limit),
      this.getUnreadCount(params.userId),
    ])

    return {
      meta: paginated.getMeta(),
      unreadCount,
      items: paginated.all().map((n) => NotificationService.serialize(n, params.locale)),
    }
  }

  async getUnreadCount(userId: string): Promise<number> {
    const row = await Notification.query()
      .where('user_id', userId)
      .whereNull('read_at')
      .count('* as total')
      .first()
    return Number(row?.$extras.total ?? 0)
  }

  async markAsRead(userId: string, notificationId: string) {
    const notification = await Notification.query()
      .where('id', notificationId)
      .where('user_id', userId)
      .first()

    if (!notification) return null

    if (!notification.readAt) {
      notification.readAt = DateTime.utc()
      await notification.save()
    }
    return notification
  }

  async markAllAsRead(userId: string) {
    await Notification.query()
      .where('user_id', userId)
      .whereNull('read_at')
      .update({ read_at: DateTime.utc().toSQL() })
  }

  async deleteForUser(userId: string, notificationId: string): Promise<boolean> {
    const notification = await Notification.query()
      .where('id', notificationId)
      .where('user_id', userId)
      .first()

    if (!notification) return false
    await notification.delete()
    return true
  }
}
