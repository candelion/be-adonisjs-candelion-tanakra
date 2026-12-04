import { BaseEvent } from '@adonisjs/core/events';
export default class FeedInteracted extends BaseEvent {
    payload;
    constructor(payload) {
        super();
        this.payload = payload;
    }
}
//# sourceMappingURL=feed_interacted.js.map