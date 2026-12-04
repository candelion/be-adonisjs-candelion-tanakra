import vine from '@vinejs/vine';
export const reactFeedPostValidator = vine.compile(vine.object({
    reactionType: vine.enum(['like', 'celebrate', 'insightful', 'fire']),
}));
export const createCommentValidator = vine.compile(vine.object({
    body: vine.string().trim().minLength(1).maxLength(2000),
    parentCommentId: vine.string().uuid().nullable().optional(),
}));
//# sourceMappingURL=feed.js.map