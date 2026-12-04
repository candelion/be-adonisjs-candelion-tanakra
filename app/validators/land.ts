import vine from '@vinejs/vine'
import { LAND_STATUSES } from '#services/land_service'

const uuidSchema = vine
  .string()
  .trim()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)

const codeSchema = vine
  .string()
  .trim()
  .toUpperCase()
  .minLength(2)
  .maxLength(60)
  .regex(/^[A-Z0-9][A-Z0-9-]*$/)

const statusSchema = vine.enum(LAND_STATUSES)

const ownerSchema = vine.string().trim().maxLength(180).nullable().optional()
const addressSchema = vine.string().trim().maxLength(1000).nullable().optional()
const notesSchema = vine.string().trim().maxLength(5000).nullable().optional()

export const createLandValidator = vine.compile(
  vine.object({
    projectId: uuidSchema,
    zoneId: uuidSchema.nullable().optional(),
    code: codeSchema.nullable().optional(),
    ownerName: ownerSchema,
    address: addressSchema,
    status: statusSchema.optional(),
    notes: notesSchema,
    geometry: vine.any(),
  })
)

export const updateLandValidator = vine.compile(
  vine.object({
    zoneId: uuidSchema.nullable().optional(),
    code: codeSchema.nullable().optional(),
    ownerName: ownerSchema,
    address: addressSchema,
    status: statusSchema.optional(),
    notes: notesSchema,
    geometry: vine.any().optional(),
  })
)

export const checkLandOverlapValidator = vine.compile(
  vine.object({
    geometry: vine.any(),
    excludeId: uuidSchema.nullable().optional(),
  })
)

export const importLandsValidator = vine.compile(
  vine.object({
    projectId: uuidSchema,
    zoneId: uuidSchema.nullable().optional(),
    features: vine.array(vine.any()).minLength(1).maxLength(500),
  })
)
