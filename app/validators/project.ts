import vine from '@vinejs/vine'

const statusSchema = vine.enum(['planning', 'ongoing', 'completed', 'cancelled'] as const)

const codeSchema = vine
  .string()
  .trim()
  .toUpperCase()
  .minLength(2)
  .maxLength(40)
  .regex(/^[A-Z0-9][A-Z0-9-]*$/)

const optionalText = (maxLength: number) =>
  vine.string().trim().maxLength(maxLength).nullable().optional()

const dateSchema = vine
  .date({ formats: ['YYYY-MM-DD'] })
  .nullable()
  .optional()

export const createProjectValidator = vine.compile(
  vine.object({
    code: codeSchema,
    name: vine.string().trim().minLength(2).maxLength(180),
    description: vine.string().trim().maxLength(5000).nullable().optional(),
    province: optionalText(80),
    regency: optionalText(80),
    district: optionalText(80),
    village: optionalText(80),
    status: statusSchema.optional(),
    startDate: dateSchema,
    endDate: dateSchema,
    budget: vine.number().min(0).max(1_000_000_000_000_000).nullable().optional(),
  })
)

export const updateProjectValidator = vine.compile(
  vine.object({
    code: codeSchema.optional(),
    name: vine.string().trim().minLength(2).maxLength(180).optional(),
    description: vine.string().trim().maxLength(5000).nullable().optional(),
    province: optionalText(80),
    regency: optionalText(80),
    district: optionalText(80),
    village: optionalText(80),
    status: statusSchema.optional(),
    startDate: dateSchema,
    endDate: dateSchema,
    budget: vine.number().min(0).max(1_000_000_000_000_000).nullable().optional(),
  })
)

export const createZoneValidator = vine.compile(
  vine.object({
    code: codeSchema,
    name: vine.string().trim().minLength(2).maxLength(160),
    description: vine.string().trim().maxLength(5000).nullable().optional(),
    targetAreaHectares: vine.number().min(0).max(10_000_000).nullable().optional(),
    isActive: vine.boolean().optional(),
  })
)

export const updateZoneValidator = vine.compile(
  vine.object({
    code: codeSchema.optional(),
    name: vine.string().trim().minLength(2).maxLength(160).optional(),
    description: vine.string().trim().maxLength(5000).nullable().optional(),
    targetAreaHectares: vine.number().min(0).max(10_000_000).nullable().optional(),
    isActive: vine.boolean().optional(),
  })
)
