import vine from '@vinejs/vine'
import { SURVEY_METHODS, SURVEY_STATUSES } from '#services/survey_service'

const uuidSchema = vine
  .string()
  .trim()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)

const statusSchema = vine.enum(SURVEY_STATUSES)
const methodSchema = vine.enum(SURVEY_METHODS)
const dateSchema = vine
  .date({ formats: ['YYYY-MM-DD'] })
  .nullable()
  .optional()
const areaSchema = vine.number().min(0).max(1_000_000_000).nullable().optional()
const findingsSchema = vine.string().trim().maxLength(10_000).nullable().optional()
const notesSchema = vine.string().trim().maxLength(5_000).nullable().optional()

export const createSurveyValidator = vine.compile(
  vine.object({
    landId: uuidSchema,
    status: statusSchema.optional(),
    method: methodSchema.optional(),
    scheduledAt: dateSchema,
    completedAt: dateSchema,
    leadSurveyorId: uuidSchema.nullable().optional(),
    measuredAreaM2: areaSchema,
    findings: findingsSchema,
    notes: notesSchema,
  })
)

export const updateSurveyValidator = vine.compile(
  vine.object({
    status: statusSchema.optional(),
    method: methodSchema.optional(),
    scheduledAt: dateSchema,
    completedAt: dateSchema,
    leadSurveyorId: uuidSchema.nullable().optional(),
    measuredAreaM2: areaSchema,
    findings: findingsSchema,
    notes: notesSchema,
  })
)
