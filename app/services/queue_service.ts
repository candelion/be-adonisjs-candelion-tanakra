import { Queue, Worker, type Job } from 'bullmq'
import { Redis } from 'ioredis'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import NotificationService, { type CreateNotificationInput } from '#services/notification_service'
import type { UserRole } from '../types/tanakra.js'

export type NotificationJobPayload =
  | {
      kind: 'user'
      input: CreateNotificationInput
    }
  | {
      kind: 'roles'
      roles: UserRole[]
      payload: Omit<CreateNotificationInput, 'userId'>
      excludeUserId?: string
    }

const NOTIFICATION_QUEUE = 'tanakra-notifications'

/**
 * Antrean latar belakang BullMQ di atas Redis.
 * Jika worker belum berjalan atau Redis tidak terjangkau, job dijalankan
 * langsung agar tidak tertinggal.
 */
export default class QueueService {
  private static notificationQueue: Queue<NotificationJobPayload> | null = null
  private static notificationWorker: Worker<NotificationJobPayload> | null = null
  private static workersRunning = false

  private static redisConnection() {
    return {
      host: env.get('REDIS_HOST'),
      port: env.get('REDIS_PORT'),
      password: env.get('REDIS_PASSWORD') || undefined,
      db: env.get('REDIS_DB', 0),
    }
  }

  private static getNotificationQueue(): Queue<NotificationJobPayload> {
    if (!QueueService.notificationQueue) {
      QueueService.notificationQueue = new Queue<NotificationJobPayload>(NOTIFICATION_QUEUE, {
        connection: { ...QueueService.redisConnection(), maxRetriesPerRequest: 1 },
      })
    }
    return QueueService.notificationQueue
  }

  /**
   * Menjalankan worker BullMQ saat server HTTP dimulai (`QueueWorkerProvider.ready`).
   * Jika Redis tidak terjangkau, worker tidak dijalankan supaya log tidak banjir
   * peringatan koneksi; job tetap diproses langsung (inline).
   */
  static async startWorkers() {
    if (QueueService.workersRunning) return

    const redisReachable = await QueueService.isRedisReachable()
    if (!redisReachable) {
      logger.warn('Redis tidak terjangkau; worker antrean tidak dimulai (job dijalankan langsung).')
      return
    }

    const notificationService = new NotificationService()

    QueueService.notificationWorker = new Worker<NotificationJobPayload>(
      NOTIFICATION_QUEUE,
      async (job: Job<NotificationJobPayload>) => {
        const data = job.data
        if (data.kind === 'user') {
          await notificationService.sendToUser(data.input)
        } else {
          await notificationService.notifyRoles(data.roles, data.payload, data.excludeUserId)
        }
      },
      {
        connection: { ...QueueService.redisConnection(), maxRetriesPerRequest: null },
        concurrency: 5,
      }
    )

    QueueService.notificationWorker.on('failed', (job, err) => {
      logger.error({ jobId: job?.id, err }, 'BullMQ notification worker job failed')
    })

    QueueService.notificationWorker.on('error', (err) => {
      logger.warn({ err: err.message }, 'BullMQ notification worker connection warning')
    })

    QueueService.workersRunning = true
  }

  /**
   * Memeriksa ketersediaan Redis dengan batas waktu singkat.
   */
  private static isRedisReachable(): Promise<boolean> {
    return new Promise((resolve) => {
      const client = new Redis({
        ...QueueService.redisConnection(),
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        retryStrategy: null,
        connectTimeout: 2000,
      })

      let settled = false
      const done = (reachable: boolean) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        void client.disconnect()
        resolve(reachable)
      }

      const timer = setTimeout(() => done(false), 2000)
      client.once('error', () => done(false))
      client
        .connect()
        .then(() => done(true))
        .catch(() => done(false))
    })
  }

  /**
   * Menutup worker dan koneksi antrean saat server berhenti.
   */
  static async shutdown() {
    QueueService.workersRunning = false
    await Promise.allSettled([
      QueueService.notificationWorker?.close(),
      QueueService.notificationQueue?.close(),
    ])
    QueueService.notificationWorker = null
    QueueService.notificationQueue = null
  }

  async enqueueNotification(payload: NotificationJobPayload) {
    if (QueueService.workersRunning) {
      try {
        await QueueService.getNotificationQueue().add(`notif:${payload.kind}`, payload, {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1500 },
          removeOnComplete: 200,
          removeOnFail: 200,
        })
        return
      } catch {
        // Lanjut ke eksekusi langsung
      }
    }

    const notificationService = new NotificationService()
    if (payload.kind === 'user') {
      await notificationService.sendToUser(payload.input)
    } else {
      await notificationService.notifyRoles(payload.roles, payload.payload, payload.excludeUserId)
    }
  }
}
