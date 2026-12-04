import { Queue, Worker, type Job } from 'bullmq'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'
import CertificateService from '#services/certificate_service'
import NotificationService, {
  type CreateNotificationInput,
} from '#services/notification_service'
import XenditService from '#services/xendit_service'
import type { SupportedLocale } from '../types/vexora.js'

export interface CertificateJobPayload {
  companyId: string
  userId: string
  courseId: string
  locale?: SupportedLocale
}

export type NotificationJobPayload =
  | {
      kind: 'user'
      input: CreateNotificationInput
    }
  | {
      kind: 'roles'
      companyId: string
      roles: Array<'company_admin' | 'curator' | 'creator' | 'learner'>
      payload: Omit<CreateNotificationInput, 'companyId' | 'userId'>
      excludeUserId?: string
    }
  | {
      kind: 'quota_check'
      companyId: string
      quotaKind: 'video' | 'storage'
    }

/**
 * BullMQ Background Job Dispatcher & Real Worker Engine backed by Redis.
 * Runs two queues:
 * - `vexora-certificates`: asynchronous PDFKit E-Certificate generation & R2 upload
 * - `vexora-notifications`: asynchronous in-app notification fan-out & quota threshold alerts
 *
 * Automatically falls back to inline execution if workers are not started or Redis is unreachable,
 * ensuring jobs are never stranded in an unconsumed queue.
 */
export default class QueueService {
  private static certificateQueue: Queue<CertificateJobPayload> | null = null
  private static notificationQueue: Queue<NotificationJobPayload> | null = null
  private static billingQueue: Queue<{ kind: 'sync_expired' }> | null = null
  private static certificateWorker: Worker<CertificateJobPayload> | null = null
  private static notificationWorker: Worker<NotificationJobPayload> | null = null
  private static billingWorker: Worker<{ kind: 'sync_expired' }> | null = null
  private static workersRunning = false

  private static getWorkerRedisConnection() {
    return {
      host: env.get('REDIS_HOST'),
      port: env.get('REDIS_PORT'),
      password: env.get('REDIS_PASSWORD') || undefined,
      db: env.get('REDIS_DB', 0),
      maxRetriesPerRequest: null as null,
    }
  }

  /**
   * Fail-fast Redis options for BullMQ Queue producers so HTTP requests never hang
   * if Redis is unreachable (immediately degrades to inline execution).
   */
  private static getProducerRedisConnection() {
    return {
      host: env.get('REDIS_HOST'),
      port: env.get('REDIS_PORT'),
      password: env.get('REDIS_PASSWORD') || undefined,
      db: env.get('REDIS_DB', 0),
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 2000,
    }
  }

  private getCertificateQueue(): Queue<CertificateJobPayload> {
    if (!QueueService.certificateQueue) {
      QueueService.certificateQueue = new Queue<CertificateJobPayload>('vexora-certificates', {
        connection: QueueService.getProducerRedisConnection(),
      })
    }
    return QueueService.certificateQueue
  }

  private getNotificationQueue(): Queue<NotificationJobPayload> {
    if (!QueueService.notificationQueue) {
      QueueService.notificationQueue = new Queue<NotificationJobPayload>('vexora-notifications', {
        connection: QueueService.getProducerRedisConnection(),
      })
    }
    return QueueService.notificationQueue
  }

  /**
   * Boots live BullMQ Workers when the web server starts (`QueueWorkerProvider.ready`).
   */
  static startWorkers() {
    if (QueueService.workersRunning) return

    const connection = QueueService.getWorkerRedisConnection()
    const producerConnection = QueueService.getProducerRedisConnection()
    const certificateService = new CertificateService()
    const notificationService = new NotificationService()
    const xenditService = new XenditService()

    QueueService.certificateWorker = new Worker<CertificateJobPayload>(
      'vexora-certificates',
      async (job: Job<CertificateJobPayload>) => {
        await certificateService.issueIfEligible({
          ...job.data,
          throwOnIneligible: false,
        })
      },
      { connection, concurrency: 3 }
    )

    QueueService.notificationWorker = new Worker<NotificationJobPayload>(
      'vexora-notifications',
      async (job: Job<NotificationJobPayload>) => {
        const data = job.data
        if (data.kind === 'user') {
          await notificationService.sendToUser(data.input)
        } else if (data.kind === 'roles') {
          await notificationService.notifyRoles(
            data.companyId,
            data.roles,
            data.payload,
            data.excludeUserId
          )
        } else if (data.kind === 'quota_check') {
          await notificationService.checkAndNotifyQuotaThreshold(data.companyId, data.quotaKind)
        }
      },
      { connection, concurrency: 5 }
    )

    QueueService.certificateWorker.on('failed', (job, err) => {
      logger.error({ jobId: job?.id, err }, 'BullMQ certificate worker job failed')
    })

    QueueService.notificationWorker.on('failed', (job, err) => {
      logger.error({ jobId: job?.id, err }, 'BullMQ notification worker job failed')
    })

    QueueService.certificateWorker.on('error', (err) => {
      logger.warn({ err: err.message }, 'BullMQ certificate worker connection warning')
    })

    QueueService.notificationWorker.on('error', (err) => {
      logger.warn({ err: err.message }, 'BullMQ notification worker connection warning')
    })

    QueueService.billingQueue = new Queue<{ kind: 'sync_expired' }>('vexora-billing-maintenance', {
      connection: producerConnection,
    })

    QueueService.billingWorker = new Worker<{ kind: 'sync_expired' }>(
      'vexora-billing-maintenance',
      async () => {
        const res = await xenditService.syncExpiredSubscriptions()
        if (res.expiredCount > 0) {
          logger.info(res, 'Marked expired company subscriptions as past_due')
        }
      },
      { connection, concurrency: 1 }
    )

    QueueService.billingWorker.on('failed', (job, err) => {
      logger.error({ jobId: job?.id, err }, 'BullMQ billing maintenance job failed')
    })

    QueueService.billingWorker.on('error', (err) => {
      logger.warn({ err: err.message }, 'BullMQ billing worker connection warning')
    })

    // Schedule hourly subscription expiry check via BullMQ Job Scheduler
    void QueueService.billingQueue
      .upsertJobScheduler(
        'hourly-subscription-expiry-sync',
        { every: 60 * 60 * 1000 },
        {
          name: 'sync-expired-subscriptions',
          data: { kind: 'sync_expired' },
        }
      )
      .catch((err) => {
        logger.warn({ err: err?.message }, 'Unable to register BullMQ billing scheduler')
      })

    QueueService.workersRunning = true
    logger.info(
      'BullMQ workers started for vexora-certificates, vexora-notifications, and vexora-billing-maintenance'
    )
  }

  /**
   * Gracefully disposes all BullMQ workers and queue connections on server shutdown.
   */
  static async shutdown() {
    QueueService.workersRunning = false
    await Promise.allSettled([
      QueueService.certificateWorker?.close(),
      QueueService.notificationWorker?.close(),
      QueueService.billingWorker?.close(),
      QueueService.certificateQueue?.close(),
      QueueService.notificationQueue?.close(),
      QueueService.billingQueue?.close(),
    ])
    QueueService.certificateWorker = null
    QueueService.notificationWorker = null
    QueueService.billingWorker = null
    QueueService.certificateQueue = null
    QueueService.notificationQueue = null
    QueueService.billingQueue = null
  }

  async enqueueCertificateGeneration(payload: CertificateJobPayload) {
    if (QueueService.workersRunning) {
      try {
        const queue = this.getCertificateQueue()
        await queue.add('generate-certificate', payload, {
          jobId: `cert:${payload.userId}:${payload.courseId}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 100,
          removeOnFail: 200,
        })
        return
      } catch {
        // Fall through to inline execution
      }
    }

    const certificateService = new CertificateService()
    await certificateService.issueIfEligible({
      ...payload,
      throwOnIneligible: false,
    })
  }

  async enqueueNotification(payload: NotificationJobPayload) {
    if (QueueService.workersRunning) {
      try {
        const queue = this.getNotificationQueue()
        await queue.add(`notif:${payload.kind}`, payload, {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1500 },
          removeOnComplete: 200,
          removeOnFail: 200,
        })
        return
      } catch {
        // Fall through to inline execution
      }
    }

    const notificationService = new NotificationService()
    if (payload.kind === 'user') {
      await notificationService.sendToUser(payload.input)
    } else if (payload.kind === 'roles') {
      await notificationService.notifyRoles(
        payload.companyId,
        payload.roles,
        payload.payload,
        payload.excludeUserId
      )
    } else if (payload.kind === 'quota_check') {
      await notificationService.checkAndNotifyQuotaThreshold(payload.companyId, payload.quotaKind)
    }
  }
}
