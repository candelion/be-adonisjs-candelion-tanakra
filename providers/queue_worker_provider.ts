import type { ApplicationService } from '@adonisjs/core/types'
import QueueService from '#services/queue_service'

/**
 * Boots BullMQ Workers only in the HTTP web server process (`web` environment),
 * avoiding dangling Redis connections during CLI commands (`migration:run`, `build`, etc.).
 */
export default class QueueWorkerProvider {
  constructor(protected app: ApplicationService) {}

  async ready() {
    if (this.app.getEnvironment() === 'web') {
      await QueueService.startWorkers()
    }
  }

  async shutdown() {
    await QueueService.shutdown()
  }
}
