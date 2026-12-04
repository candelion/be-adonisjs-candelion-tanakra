import { BaseEvent } from '@adonisjs/core/events';
export default class CoursePublished extends BaseEvent {
    payload;
    constructor(payload) {
        super();
        this.payload = payload;
    }
}
//# sourceMappingURL=course_published.js.map