import { BaseEvent } from '@adonisjs/core/events';
export default class LessonCompleted extends BaseEvent {
    payload;
    constructor(payload) {
        super();
        this.payload = payload;
    }
}
//# sourceMappingURL=lesson_completed.js.map