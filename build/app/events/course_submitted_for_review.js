import { BaseEvent } from '@adonisjs/core/events';
export default class CourseSubmittedForReview extends BaseEvent {
    payload;
    constructor(payload) {
        super();
        this.payload = payload;
    }
}
//# sourceMappingURL=course_submitted_for_review.js.map