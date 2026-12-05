import type { HttpContext } from '@adonisjs/core/http'
import AuditService from '#services/audit_service'
import LegalityService, {
  BPN_STATUSES,
  type BpnStatus,
  type LegalityFilters,
} from '#services/legality_service'
import TanakraException from '#exceptions/tanakra_exception'
import { optionalQuery, parsePagination } from '#services/query_utils'
import { upsertLegalityValidator } from '#validators/legality'

function dateOnly(value: { toISODate: () => string | null } | null | undefined): string | null {
  if (!value) return null
  return value.toISODate()
}

/**
 * Legalitas BPN per bidang tanah.
 */
export default class LegalitiesController {
  private legalities = new LegalityService()
  private audit = new AuditService()

  /**
   * GET /api/v1/legalities?projectId=&bpnStatus=&search=&page=&limit=
   */
  async index({ request }: HttpContext) {
    const { page, limit } = parsePagination(request, { defaultLimit: 20, maxLimit: 100 })
    const bpnStatus = optionalQuery(request, 'bpnStatus')

    if (bpnStatus && !BPN_STATUSES.includes(bpnStatus as BpnStatus)) {
      throw new TanakraException('messages.legalities.invalid_status', {
        status: 422,
        code: 'E_INVALID_BPN_STATUS',
      })
    }

    const filters: LegalityFilters = {
      projectId: optionalQuery(request, 'projectId'),
      landId: optionalQuery(request, 'landId'),
      bpnStatus: bpnStatus as BpnStatus | null,
      search: optionalQuery(request, 'search'),
    }

    const result = await this.legalities.list(filters, page, limit)
    const lastPage = Math.max(1, Math.ceil(result.total / limit))

    return {
      success: true,
      meta: {
        total: result.total,
        perPage: limit,
        currentPage: page,
        lastPage,
        firstPage: 1,
      },
      data: result.rows,
    }
  }

  /**
   * GET /api/v1/lands/:landId/legality
   */
  async show({ params }: HttpContext) {
    const legality = await this.legalities.findByLand(params.landId)
    if (!legality) {
      throw new TanakraException('messages.legalities.land_not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }

    return { success: true, data: legality }
  }

  /**
   * PUT /api/v1/lands/:landId/legality
   */
  async upsert(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(upsertLegalityValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const legality = await this.legalities.upsert(
      params.landId,
      {
        certificateType: payload.certificateType,
        certificateNumber: payload.certificateNumber,
        certificateDate: dateOnly(payload.certificateDate),
        landBookNumber: payload.landBookNumber,
        registeredAreaM2: payload.registeredAreaM2,
        certificateOwnerName: payload.certificateOwnerName,
        bpnStatus: payload.bpnStatus,
        bpnNotes: payload.bpnNotes,
      },
      auth.getUserOrFail().id
    )

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'legality.updated',
      module: 'legal',
      referenceType: 'land',
      referenceId: legality.landId,
      description: `Memperbarui legalitas BPN bidang ${legality.land.code} menjadi ${legality.bpnStatus}.`,
      metadata: {
        landId: legality.landId,
        projectId: legality.projectId,
        bpnStatus: legality.bpnStatus,
        certificateType: legality.certificateType,
        certificateNumber: legality.certificateNumber,
      },
    })

    return {
      success: true,
      message: i18n.t('messages.legalities.updated'),
      data: legality,
    }
  }
}
