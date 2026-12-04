import { BaseEvent } from '@adonisjs/core/events';
export default class CourseCompleted extends BaseEvent {
    payload;
    constructor(payload) {
        super();
        this.payload = payload;
    }
}
//# sourceMappingURL=course_completed.js.map