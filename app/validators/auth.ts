import vine from '@vinejs/vine'

export const loginValidator = vine.compile(
  vine.object({
    email: vine.string().trim().email().maxLength(254),
    password: vine.string().minLength(8).maxLength(128),
  })
)

export const updateProfileValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(160).optional(),
    jobTitle: vine.string().trim().maxLength(120).nullable().optional(),
    phone: vine
      .string()
      .trim()
      .maxLength(32)
      .regex(/^[0-9+()\- ]+$/)
      .nullable()
      .optional(),
    preferredLanguage: vine.enum(['id', 'en'] as const).optional(),
  })
)

export const changePasswordValidator = vine.compile(
  vine.object({
    currentPassword: vine.string().minLength(1).maxLength(128),
    newPassword: vine
      .string()
      .minLength(10)
      .maxLength(128)
      .confirmed({ confirmationField: 'confirmPassword' }),
  })
)
