import vine from '@vinejs/vine'
import { BPN_STATUSES, CERTIFICATE_TYPES } from '#services/legality_service'

const text = (maxLength: number) => vine.string().trim().maxLength(maxLength).nullable().optional()

export const upsertLegalityValidator = vine.compile(
  vine.object({
    certificateType: vine.enum(CERTIFICATE_TYPES).nullable().optional(),
    certificateNumber: text(120),
    certificateDate: vine
      .date({ formats: ['YYYY-MM-DD'] })
      .nullable()
      .optional(),
    landBookNumber: text(120),
    registeredAreaM2: vine.number().min(0).max(1_000_000_000).nullable().optional(),
    certificateOwnerName: text(180),
    bpnStatus: vine.enum(BPN_STATUSES),
    bpnNotes: text(5_000),
  })
)
