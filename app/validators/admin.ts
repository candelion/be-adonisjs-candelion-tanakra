import vine from '@vinejs/vine'

const roleSchema = vine.enum([
  'admin',
  'acquisition_team',
  'surveyor',
  'legal',
  'executive',
] as const)

const phoneSchema = vine
  .string()
  .trim()
  .maxLength(32)
  .regex(/^[0-9+()\- ]+$/)
  .nullable()
  .optional()

const passwordSchema = vine.string().minLength(10).maxLength(128)

export const createUserValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(160),
    email: vine.string().trim().toLowerCase().email().maxLength(254),
    role: roleSchema,
    jobTitle: vine.string().trim().maxLength(120).nullable().optional(),
    phone: phoneSchema,
    preferredLanguage: vine.enum(['id', 'en'] as const).optional(),
    password: passwordSchema.confirmed({ confirmationField: 'confirmPassword' }),
  })
)

export const updateUserValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(160).optional(),
    email: vine.string().trim().toLowerCase().email().maxLength(254).optional(),
    role: roleSchema.optional(),
    jobTitle: vine.string().trim().maxLength(120).nullable().optional(),
    phone: phoneSchema,
    preferredLanguage: vine.enum(['id', 'en'] as const).optional(),
  })
)

export const updateUserStatusValidator = vine.compile(
  vine.object({
    isActive: vine.boolean(),
  })
)

export const resetUserPasswordValidator = vine.compile(
  vine.object({
    newPassword: passwordSchema.confirmed({ confirmationField: 'confirmPassword' }),
  })
)

export const updateRolePermissionsValidator = vine.compile(
  vine.object({
    permissions: vine
      .array(
        vine
          .string()
          .trim()
          .regex(/^[a-z_]+:(view|create|update|delete|approve)$/)
      )
      .maxLength(100),
  })
)
