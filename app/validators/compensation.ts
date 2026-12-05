import vine from '@vinejs/vine'
import {
  NEGOTIATION_STATUSES,
  PAYMENT_STATUSES,
  VALUATION_METHODS,
  VALUATION_STATUSES,
} from '#services/compensation_service'

const uuid = vine
  .string()
  .trim()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
const date = vine
  .date({ formats: ['YYYY-MM-DD'] })
  .nullable()
  .optional()
const money = vine.number().min(0).max(1_000_000_000_000_000)
const notes = vine.string().trim().maxLength(10_000).nullable().optional()

export const createValuationValidator = vine.compile(
  vine.object({
    landId: uuid,
    method: vine.enum(VALUATION_METHODS).optional(),
    status: vine.enum(VALUATION_STATUSES).optional(),
    marketValue: money,
    offerValue: money,
    valuationDate: date,
    valuerName: vine.string().trim().maxLength(180).nullable().optional(),
    notes,
  })
)

export const updateValuationValidator = vine.compile(
  vine.object({
    method: vine.enum(VALUATION_METHODS).optional(),
    status: vine.enum(VALUATION_STATUSES).optional(),
    marketValue: money.optional(),
    offerValue: money.optional(),
    valuationDate: date,
    valuerName: vine.string().trim().maxLength(180).nullable().optional(),
    notes,
  })
)

export const decideValuationValidator = vine.compile(
  vine.object({
    approvedValue: money.nullable().optional(),
  })
)

export const createNegotiationValidator = vine.compile(
  vine.object({
    landId: uuid,
    status: vine.enum(NEGOTIATION_STATUSES).optional(),
    round: vine.number().withoutDecimals().min(1).max(99).optional(),
    offerAmount: money,
    counterAmount: money.nullable().optional(),
    scheduledAt: date,
    negotiatorId: uuid.nullable().optional(),
    notes,
  })
)

export const updateNegotiationValidator = vine.compile(
  vine.object({
    status: vine.enum(NEGOTIATION_STATUSES).optional(),
    round: vine.number().withoutDecimals().min(1).max(99).optional(),
    offerAmount: money.optional(),
    counterAmount: money.nullable().optional(),
    scheduledAt: date,
    closedAt: date,
    negotiatorId: uuid.nullable().optional(),
    notes,
  })
)

export const agreeNegotiationValidator = vine.compile(
  vine.object({
    agreedAmount: money,
    closedAt: date,
  })
)

export const createPaymentValidator = vine.compile(
  vine.object({
    landId: uuid,
    status: vine.enum(PAYMENT_STATUSES).optional(),
    term: vine.string().trim().minLength(1).maxLength(80),
    amount: money,
    dueDate: date,
    notes,
  })
)

export const updatePaymentValidator = vine.compile(
  vine.object({
    status: vine.enum(PAYMENT_STATUSES).optional(),
    term: vine.string().trim().minLength(1).maxLength(80).optional(),
    amount: money.optional(),
    dueDate: date,
    notes,
  })
)

export const payPaymentValidator = vine.compile(
  vine.object({
    paidAt: date,
    paymentMethod: vine.string().trim().maxLength(80).nullable().optional(),
    referenceNumber: vine.string().trim().maxLength(120).nullable().optional(),
  })
)
