import { BaseEvent } from '@adonisjs/core/events';
export default class CourseReviewed extends BaseEvent {
    payload;
    constructor(payload) {
        super();
        this.payload = payload;
    }
}
//# sourceMappingURL=course_reviewed.js.map