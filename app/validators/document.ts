import vine from '@vinejs/vine'
import { DOCUMENT_CATEGORIES } from '#services/document_service'

const uuidSchema = vine
  .string()
  .trim()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)

const categorySchema = vine.enum(DOCUMENT_CATEGORIES)
const titleSchema = vine.string().trim().minLength(2).maxLength(180)
const documentNumberSchema = vine.string().trim().maxLength(120).nullable().optional()
const issuerSchema = vine.string().trim().maxLength(180).nullable().optional()
const issuedAtSchema = vine
  .date({ formats: ['YYYY-MM-DD'] })
  .nullable()
  .optional()

export const createDocumentValidator = vine.compile(
  vine.object({
    landId: uuidSchema,
    category: categorySchema,
    title: titleSchema,
    documentNumber: documentNumberSchema,
    issuer: issuerSchema,
    issuedAt: issuedAtSchema,
  })
)

export const updateDocumentValidator = vine.compile(
  vine.object({
    category: categorySchema.optional(),
    title: titleSchema.optional(),
    documentNumber: documentNumberSchema,
    issuer: issuerSchema,
    issuedAt: issuedAtSchema,
  })
)
