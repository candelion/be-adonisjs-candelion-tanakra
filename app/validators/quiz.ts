import vine from '@vinejs/vine'

export const upsertQuizValidator = vine.compile(
  vine.object({
    title: vine.string().trim().minLength(2).maxLength(200),
    description: vine.string().trim().maxLength(2000).nullable().optional(),
    passingScore: vine.number().min(0).max(100).optional(),
    timeLimitSeconds: vine.number().min(30).max(10800).nullable().optional(),
    questions: vine
      .array(
        vine.object({
          orderIndex: vine.number().min(0).optional(),
          questionText: vine.string().trim().minLength(5).maxLength(2000),
          options: vine
            .array(
              vine.object({
                key: vine.string().trim().minLength(1).maxLength(16),
                text: vine.string().trim().minLength(1).maxLength(1000),
              })
            )
            .minLength(2)
            .maxLength(6),
          correctOptionKey: vine.string().trim().minLength(1).maxLength(16),
          // Strictly mandatory Creator explanation
          explanation: vine.string().trim().minLength(5).maxLength(3000),
          expReward: vine.number().min(1).max(10000),
        })
      )
      .minLength(1),
  })
)

export const submitQuizValidator = vine.compile(
  vine.object({
    answers: vine.array(
      vine.object({
        questionId: vine.string().uuid(),
        selectedOptionKey: vine.string().trim().maxLength(16).nullable(),
      })
    ),
  })
)
