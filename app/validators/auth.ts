import vine from '@vinejs/vine'

export const loginValidator = vine.compile(
  vine.object({
    email: vine.string().trim().email(),
    password: vine.string().minLength(6),
    deviceName: vine.string().trim().maxLength(100).optional(),
  })
)

export const registerLearnerValidator = vine.compile(
  vine.object({
    companySlug: vine.string().trim().minLength(2).maxLength(120),
    fullName: vine.string().trim().minLength(2).maxLength(160),
    email: vine.string().trim().email(),
    password: vine.string().minLength(8).maxLength(128),
    jobTitle: vine.string().trim().maxLength(120).nullable().optional(),
    department: vine.string().trim().maxLength(120).nullable().optional(),
    preferredLanguage: vine.enum(['en', 'id'] as const).optional(),
    deviceName: vine.string().trim().maxLength(100).optional(),
  })
)

export const updateLanguageValidator = vine.compile(
  vine.object({
    preferredLanguage: vine.enum(['en', 'id'] as const),
  })
)

export const updateProfileValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(160).optional(),
    jobTitle: vine.string().trim().maxLength(120).nullable().optional(),
    department: vine.string().trim().maxLength(120).nullable().optional(),
    bio: vine.string().trim().maxLength(1000).nullable().optional(),
    preferredLanguage: vine.enum(['en', 'id'] as const).optional(),
  })
)
