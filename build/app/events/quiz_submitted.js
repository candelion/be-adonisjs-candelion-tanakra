import { BaseEvent } from '@adonisjs/core/events';
export default class QuizSubmitted extends BaseEvent {
    payload;
    constructor(payload) {
        super();
        this.payload = payload;
    }
}
//# sourceMappingURL=quiz_submitted.js.map