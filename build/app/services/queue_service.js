import { Queue, Worker } from 'bullmq';
import logger from '@adonisjs/core/services/logger';
import env from '#start/env';
import CertificateService from '#services/certificate_service';
import NotificationService from '#services/notification_service';
import XenditService from '#services/xendit_service';
export default class QueueService {
    static certificateQueue = null;
    static notificationQueue = null;
    static billingQueue = null;
    static certificateWorker = null;
    static notificationWorker = null;
    static billingWorker = null;
    static workersRunning = false;
    static getWorkerRedisConnection() {
        return {
            host: env.get('REDIS_HOST'),
            port: env.get('REDIS_PORT'),
            password: env.get('REDIS_PASSWORD') || undefined,
            db: env.get('REDIS_DB', 0),
            maxRetriesPerRequest: null,
        };
    }
    static getProducerRedisConnection() {
        return {
            host: env.get('REDIS_HOST'),
            port: env.get('REDIS_PORT'),
            password: env.get('REDIS_PASSWORD') || undefined,
            db: env.get('REDIS_DB', 0),
            maxRetriesPerRequest: 1,
            enableOfflineQueue: false,
            connectTimeout: 2000,
        };
    }
    getCertificateQueue() {
        if (!QueueService.certificateQueue) {
            QueueService.certificateQueue = new Queue('vexora-certificates', {
                connection: QueueService.getProducerRedisConnection(),
            });
        }
        return QueueService.certificateQueue;
    }
    getNotificationQueue() {
        if (!QueueService.notificationQueue) {
            QueueService.notificationQueue = new Queue('vexora-notifications', {
                connection: QueueService.getProducerRedisConnection(),
            });
        }
        return QueueService.notificationQueue;
    }
    static startWorkers() {
        if (QueueService.workersRunning)
            return;
        const connection = QueueService.getWorkerRedisConnection();
        const producerConnection = QueueService.getProducerRedisConnection();
        const certificateService = new CertificateService();
        const notificationService = new NotificationService();
        const xenditService = new XenditService();
        QueueService.certificateWorker = new Worker('vexora-certificates', async (job) => {
            await certificateService.issueIfEligible({
                ...job.data,
                throwOnIneligible: false,
            });
        }, { connection, concurrency: 3 });
        QueueService.notificationWorker = new Worker('vexora-notifications', async (job) => {
            const data = job.data;
            if (data.kind === 'user') {
                await notificationService.sendToUser(data.input);
            }
            else if (data.kind === 'roles') {
                await notificationService.notifyRoles(data.companyId, data.roles, data.payload, data.excludeUserId);
            }
            else if (data.kind === 'quota_check') {
                await notificationService.checkAndNotifyQuotaThreshold(data.companyId, data.quotaKind);
            }
        }, { connection, concurrency: 5 });
        QueueService.certificateWorker.on('failed', (job, err) => {
            logger.error({ jobId: job?.id, err }, 'BullMQ certificate worker job failed');
        });
        QueueService.notificationWorker.on('failed', (job, err) => {
            logger.error({ jobId: job?.id, err }, 'BullMQ notification worker job failed');
        });
        QueueService.certificateWorker.on('error', (err) => {
            logger.warn({ err: err.message }, 'BullMQ certificate worker connection warning');
        });
        QueueService.notificationWorker.on('error', (err) => {
            logger.warn({ err: err.message }, 'BullMQ notification worker connection warning');
        });
        QueueService.billingQueue = new Queue('vexora-billing-maintenance', {
            connection: producerConnection,
        });
        QueueService.billingWorker = new Worker('vexora-billing-maintenance', async () => {
            const res = await xenditService.syncExpiredSubscriptions();
            if (res.expiredCount > 0) {
                logger.info(res, 'Marked expired company subscriptions as past_due');
            }
        }, { connection, concurrency: 1 });
        QueueService.billingWorker.on('failed', (job, err) => {
            logger.error({ jobId: job?.id, err }, 'BullMQ billing maintenance job failed');
        });
        QueueService.billingWorker.on('error', (err) => {
            logger.warn({ err: err.message }, 'BullMQ billing worker connection warning');
        });
        void QueueService.billingQueue
            .upsertJobScheduler('hourly-subscription-expiry-sync', { every: 60 * 60 * 1000 }, {
            name: 'sync-expired-subscriptions',
            data: { kind: 'sync_expired' },
        })
            .catch((err) => {
            logger.warn({ err: err?.message }, 'Unable to register BullMQ billing scheduler');
        });
        QueueService.workersRunning = true;
        logger.info('BullMQ workers started for vexora-certificates, vexora-notifications, and vexora-billing-maintenance');
    }
    static async shutdown() {
        QueueService.workersRunning = false;
        await Promise.allSettled([
            QueueService.certificateWorker?.close(),
            QueueService.notificationWorker?.close(),
            QueueService.billingWorker?.close(),
            QueueService.certificateQueue?.close(),
            QueueService.notificationQueue?.close(),
            QueueService.billingQueue?.close(),
        ]);
        QueueService.certificateWorker = null;
        QueueService.notificationWorker = null;
        QueueService.billingWorker = null;
        QueueService.certificateQueue = null;
        QueueService.notificationQueue = null;
        QueueService.billingQueue = null;
    }
    async enqueueCertificateGeneration(payload) {
        if (QueueService.workersRunning) {
            try {
                const queue = this.getCertificateQueue();
                await queue.add('generate-certificate', payload, {
                    jobId: `cert:${payload.userId}:${payload.courseId}`,
                    attempts: 3,
                    backoff: { type: 'exponential', delay: 2000 },
                    removeOnComplete: 100,
                    removeOnFail: 200,
                });
                return;
            }
            catch {
            }
        }
        const certificateService = new CertificateService();
        await certificateService.issueIfEligible({
            ...payload,
            throwOnIneligible: false,
        });
    }
    async enqueueNotification(payload) {
        if (QueueService.workersRunning) {
            try {
                const queue = this.getNotificationQueue();
                await queue.add(`notif:${payload.kind}`, payload, {
                    attempts: 3,
                    backoff: { type: 'exponential', delay: 1500 },
                    removeOnComplete: 200,
                    removeOnFail: 200,
                });
                return;
            }
            catch {
            }
        }
        const notificationService = new NotificationService();
        if (payload.kind === 'user') {
            await notificationService.sendToUser(payload.input);
        }
        else if (payload.kind === 'roles') {
            await notificationService.notifyRoles(payload.companyId, payload.roles, payload.payload, payload.excludeUserId);
        }
        else if (payload.kind === 'quota_check') {
            await notificationService.checkAndNotifyQuotaThreshold(payload.companyId, payload.quotaKind);
        }
    }
}
//# sourceMappingURL=queue_service.js.map