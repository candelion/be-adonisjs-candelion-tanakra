import vine from '@vinejs/vine'

export const createCourseValidator = vine.compile(
  vine.object({
    title: vine.string().trim().minLength(3).maxLength(200),
    description: vine.string().trim().maxLength(5000).nullable().optional(),
    hasCertificate: vine.boolean().optional(),
    passingGrade: vine.number().min(0).max(100).optional(),
    knowledgeCategoryIds: vine.array(vine.string().uuid()).minLength(1),
  })
)

export const updateCourseValidator = vine.compile(
  vine.object({
    title: vine.string().trim().minLength(3).maxLength(200).optional(),
    description: vine.string().trim().maxLength(5000).nullable().optional(),
    hasCertificate: vine.boolean().optional(),
    passingGrade: vine.number().min(0).max(100).optional(),
    knowledgeCategoryIds: vine.array(vine.string().uuid()).minLength(1).optional(),
  })
)

export const createChapterValidator = vine.compile(
  vine.object({
    title: vine.string().trim().minLength(2).maxLength(200),
    description: vine.string().trim().maxLength(2000).nullable().optional(),
    orderIndex: vine.number().min(0).optional(),
  })
)

export const createLessonValidator = vine.compile(
  vine.object({
    title: vine.string().trim().minLength(2).maxLength(200),
    description: vine.string().trim().maxLength(2000).nullable().optional(),
    orderIndex: vine.number().min(0).optional(),
    contentType: vine.enum(['video', 'pdf', 'video_and_pdf'] as const),
    isPreview: vine.boolean().optional(),
  })
)

export const directUploadVideoValidator = vine.compile(
  vine.object({
    videoFormat: vine.enum(['standard', 'reel'] as const).optional(),
    maxDurationSeconds: vine.number().min(10).max(14400).optional(),
    estimatedDurationSeconds: vine.number().min(1).max(14400).optional(),
    videoWidth: vine.number().min(100).max(7680).optional(),
    videoHeight: vine.number().min(100).max(7680).optional(),
  })
)

export const completeVideoUploadValidator = vine.compile(
  vine.object({
    durationSeconds: vine.number().min(1).max(14400),
    videoWidth: vine.number().min(100).max(7680).optional(),
    videoHeight: vine.number().min(100).max(7680).optional(),
  })
)

export const attachYoutubeVideoValidator = vine.compile(
  vine.object({
    youtubeUrl: vine.string().trim().url().maxLength(512),
    videoFormat: vine.enum(['standard', 'reel'] as const).optional(),
    durationSeconds: vine.number().min(0).max(43200).optional(),
  })
)

export const curatorReviewValidator = vine.compile(
  vine.object({
    decision: vine.enum(['approved', 'rejected_with_notes'] as const),
    overallNotes: vine.string().trim().maxLength(5000).nullable().optional(),
    lessonNotes: vine
      .array(
        vine.object({
          chapterId: vine.string().uuid(),
          lessonId: vine.string().uuid(),
          note: vine.string().trim().minLength(2).maxLength(2000),
        })
      )
      .optional(),
  })
)

export const videoHeartbeatValidator = vine.compile(
  vine.object({
    currentSecond: vine.number().min(0),
    segmentStartSecond: vine.number().min(0),
    segmentEndSecond: vine.number().min(0),
  })
)

export const pdfPageProgressValidator = vine.compile(
  vine.object({
    pageNumber: vine.number().min(1),
  })
)
