import QueueService from '#services/queue_service';
export default class QueueWorkerProvider {
    app;
    constructor(app) {
        this.app = app;
    }
    async ready() {
        if (this.app.getEnvironment() === 'web') {
            QueueService.startWorkers();
        }
    }
    async shutdown() {
        await QueueService.shutdown();
    }
}
//# sourceMappingURL=queue_worker_provider.js.map