import type { HttpContext } from '@adonisjs/core/http'
import AuditService from '#services/audit_service'
import SurveyService, {
  SURVEY_STATUSES,
  type SurveyFilters,
  type SurveyStatus,
} from '#services/survey_service'
import TanakraException from '#exceptions/tanakra_exception'
import { optionalQuery, parsePagination } from '#services/query_utils'
import { createSurveyValidator, updateSurveyValidator } from '#validators/survey'

function dateOnly(value: { toISODate: () => string | null } | null | undefined): string | null {
  if (!value) return null
  return value.toISODate()
}

/**
 * Survei lapangan per bidang tanah.
 */
export default class SurveysController {
  private surveys = new SurveyService()
  private audit = new AuditService()

  /**
   * GET /api/v1/surveys?projectId=&landId=&status=&surveyorId=&search=&page=&limit=
   */
  async index({ request }: HttpContext) {
    const { page, limit } = parsePagination(request, { defaultLimit: 20, maxLimit: 100 })
    const status = optionalQuery(request, 'status')

    if (status && !SURVEY_STATUSES.includes(status as SurveyStatus)) {
      throw new TanakraException('messages.surveys.invalid_status', {
        status: 422,
        code: 'E_INVALID_SURVEY_STATUS',
      })
    }

    const filters: SurveyFilters = {
      projectId: optionalQuery(request, 'projectId'),
      landId: optionalQuery(request, 'landId'),
      status: status as SurveyStatus | null,
      surveyorId: optionalQuery(request, 'surveyorId'),
      search: optionalQuery(request, 'search'),
    }

    const result = await this.surveys.list(filters, page, limit)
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
   * GET /api/v1/surveys/surveyors
   */
  async surveyors() {
    return {
      success: true,
      data: await this.surveys.listSurveyors(),
    }
  }

  /**
   * GET /api/v1/surveys/:id
   */
  async show({ params }: HttpContext) {
    const survey = await this.surveys.findById(params.id)
    if (!survey) {
      throw new TanakraException('messages.surveys.not_found', {
        status: 404,
        code: 'E_SURVEY_NOT_FOUND',
      })
    }

    return { success: true, data: survey }
  }

  /**
   * POST /api/v1/surveys
   */
  async store(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createSurveyValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const survey = await this.surveys.create({
      landId: payload.landId,
      status: payload.status,
      method: payload.method,
      scheduledAt: dateOnly(payload.scheduledAt),
      completedAt: dateOnly(payload.completedAt),
      leadSurveyorId: payload.leadSurveyorId ?? null,
      measuredAreaM2: payload.measuredAreaM2 ?? null,
      findings: payload.findings ?? null,
      notes: payload.notes ?? null,
      createdBy: auth.getUserOrFail().id,
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'survey.created',
      module: 'surveys',
      referenceType: 'survey',
      referenceId: survey.id,
      description: `Membuat survei ${survey.status} untuk bidang ${survey.land.code}.`,
      metadata: {
        landId: survey.landId,
        projectId: survey.projectId,
        status: survey.status,
        method: survey.method,
        scheduledAt: survey.scheduledAt,
      },
    })

    response.status(201)
    return {
      success: true,
      message: i18n.t('messages.surveys.created'),
      data: survey,
    }
  }

  /**
   * PATCH /api/v1/surveys/:id
   */
  async update(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(updateSurveyValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const survey = await this.surveys.update(params.id, {
      status: payload.status,
      method: payload.method,
      scheduledAt: payload.scheduledAt === undefined ? undefined : dateOnly(payload.scheduledAt),
      completedAt: payload.completedAt === undefined ? undefined : dateOnly(payload.completedAt),
      leadSurveyorId: payload.leadSurveyorId,
      measuredAreaM2: payload.measuredAreaM2,
      findings: payload.findings,
      notes: payload.notes,
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'survey.updated',
      module: 'surveys',
      referenceType: 'survey',
      referenceId: survey.id,
      description: `Memperbarui survei bidang ${survey.land.code}.`,
      metadata: {
        landId: survey.landId,
        projectId: survey.projectId,
        status: survey.status,
        fields: Object.keys(payload),
      },
    })

    return {
      success: true,
      message: i18n.t('messages.surveys.updated'),
      data: survey,
    }
  }

  /**
   * DELETE /api/v1/surveys/:id
   */
  async destroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const survey = await this.surveys.findById(params.id)
    if (!survey) {
      throw new TanakraException('messages.surveys.not_found', {
        status: 404,
        code: 'E_SURVEY_NOT_FOUND',
      })
    }

    await this.surveys.remove(survey.id)

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'survey.deleted',
      module: 'surveys',
      referenceType: 'survey',
      referenceId: survey.id,
      description: `Menghapus survei bidang ${survey.land.code}.`,
      metadata: {
        landId: survey.landId,
        projectId: survey.projectId,
        status: survey.status,
      },
    })

    return {
      success: true,
      message: i18n.t('messages.surveys.deleted'),
    }
  }
}
