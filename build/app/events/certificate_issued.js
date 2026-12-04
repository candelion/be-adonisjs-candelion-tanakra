import { BaseEvent } from '@adonisjs/core/events';
export default class CertificateIssued extends BaseEvent {
    payload;
    constructor(payload) {
        super();
        this.payload = payload;
    }
}
//# sourceMappingURL=certificate_issued.js.map