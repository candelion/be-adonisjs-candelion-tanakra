import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import Project from '#models/project'
import Zone from '#models/zone'
import AuditService from '#services/audit_service'
import TanakraException from '#exceptions/tanakra_exception'
import { optionalQuery, parsePagination, toMoneyString } from '#services/query_utils'
import { createProjectValidator, updateProjectValidator } from '#validators/project'
import { PROJECT_STATUSES, type ProjectStatus } from '#models/project'

/**
 * Master data proyek pembebasan lahan.
 */
export default class ProjectsController {
  private audit = new AuditService()

  /**
   * GET /api/v1/projects?search=&status=&page=&limit=
   */
  async index({ request }: HttpContext) {
    const { page, limit } = parsePagination(request)
    const search = optionalQuery(request, 'search')
    const status = optionalQuery(request, 'status')

    const query = Project.query().whereNull('deleted_at').orderBy('created_at', 'desc')

    if (search) {
      query.where((builder) => {
        builder
          .whereILike('name', `%${search}%`)
          .orWhereILike('code', `%${search}%`)
          .orWhereILike('province', `%${search}%`)
          .orWhereILike('regency', `%${search}%`)
      })
    }

    if (status && PROJECT_STATUSES.includes(status as ProjectStatus)) {
      query.where('status', status)
    }

    const paginator = await query.paginate(page, limit)
    const projects = paginator.all()

    const zoneCounts = new Map<string, number>()
    if (projects.length > 0) {
      const rows = await db
        .from('zones')
        .whereIn(
          'project_id',
          projects.map((project) => project.id)
        )
        .whereNull('deleted_at')
        .select('project_id')
        .count('* as total')
        .groupBy('project_id')

      for (const row of rows) {
        zoneCounts.set(String(row.project_id), Number(row.total))
      }
    }

    return {
      success: true,
      meta: paginator.getMeta(),
      data: projects.map((project) => ({
        ...this.present(project),
        zoneCount: zoneCounts.get(project.id) ?? 0,
      })),
    }
  }

  /**
   * GET /api/v1/projects/:id
   */
  async show({ params }: HttpContext) {
    const project = await this.findProject(params.id)
    const zones = await Zone.query()
      .where('project_id', project.id)
      .whereNull('deleted_at')
      .orderBy('code')

    return {
      success: true,
      data: {
        ...this.present(project),
        zones: zones.map((zone) => this.presentZone(zone)),
      },
    }
  }

  /**
   * POST /api/v1/projects
   */
  async store(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createProjectValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const duplicate = await Project.query()
      .where('code', payload.code)
      .whereNull('deleted_at')
      .first()
    if (duplicate) {
      throw new TanakraException('messages.projects.code_taken', {
        status: 409,
        code: 'E_PROJECT_CODE_TAKEN',
      })
    }

    const startDate = this.toDate(payload.startDate)
    const endDate = this.toDate(payload.endDate)
    this.assertDateRange(startDate, endDate)

    const project = await Project.create({
      code: payload.code,
      name: payload.name,
      description: payload.description ?? null,
      province: payload.province ?? null,
      regency: payload.regency ?? null,
      district: payload.district ?? null,
      village: payload.village ?? null,
      status: payload.status ?? 'planning',
      startDate,
      endDate,
      budget: toMoneyString(payload.budget ?? null),
      createdBy: auth.getUserOrFail().id,
      deletedAt: null,
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'project.created',
      module: 'projects',
      referenceType: 'project',
      referenceId: project.id,
      description: `Membuat proyek ${project.code} — ${project.name}.`,
      metadata: { code: project.code, status: project.status },
    })

    response.status(201)
    return {
      success: true,
      message: i18n.t('messages.projects.created'),
      data: this.present(project),
    }
  }

  /**
   * PATCH /api/v1/projects/:id
   */
  async update(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const project = await this.findProject(params.id)

    const payload = await request.validateUsing(updateProjectValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    if (payload.code && payload.code !== project.code) {
      const duplicate = await Project.query()
        .where('code', payload.code)
        .whereNot('id', project.id)
        .whereNull('deleted_at')
        .first()
      if (duplicate) {
        throw new TanakraException('messages.projects.code_taken', {
          status: 409,
          code: 'E_PROJECT_CODE_TAKEN',
        })
      }
      project.code = payload.code
    }

    if (payload.name !== undefined) project.name = payload.name
    if (payload.description !== undefined) project.description = payload.description
    if (payload.province !== undefined) project.province = payload.province
    if (payload.regency !== undefined) project.regency = payload.regency
    if (payload.district !== undefined) project.district = payload.district
    if (payload.village !== undefined) project.village = payload.village
    if (payload.status !== undefined) project.status = payload.status
    if (payload.budget !== undefined) project.budget = toMoneyString(payload.budget)

    const nextStart =
      payload.startDate === undefined ? project.startDate : this.toDate(payload.startDate)
    const nextEnd = payload.endDate === undefined ? project.endDate : this.toDate(payload.endDate)
    this.assertDateRange(nextStart, nextEnd)

    project.startDate = nextStart
    project.endDate = nextEnd

    await project.save()

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'project.updated',
      module: 'projects',
      referenceType: 'project',
      referenceId: project.id,
      description: `Memperbarui proyek ${project.code} — ${project.name}.`,
      metadata: {
        status: project.status,
        fields: Object.keys(payload),
      },
    })

    return {
      success: true,
      message: i18n.t('messages.projects.updated'),
      data: this.present(project),
    }
  }

  /**
   * DELETE /api/v1/projects/:id
   * Proyek dan zona di dalamnya diarsipkan (penghapusan lunak).
   */
  async destroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const project = await this.findProject(params.id)

    const zoneRow = await db
      .from('zones')
      .where('project_id', project.id)
      .whereNull('deleted_at')
      .count('* as total')
      .first()
    const zoneCount = Number((zoneRow as { total?: string } | undefined)?.total ?? 0)

    const now = DateTime.utc().toJSDate()
    await db.transaction(async (trx) => {
      await trx
        .from('zones')
        .where('project_id', project.id)
        .whereNull('deleted_at')
        .update({ deleted_at: now, updated_at: now })

      await trx
        .from('projects')
        .where('id', project.id)
        .update({ deleted_at: now, updated_at: now })
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'project.deleted',
      module: 'projects',
      referenceType: 'project',
      referenceId: project.id,
      description: `Mengarsipkan proyek ${project.code} — ${project.name}.`,
      metadata: { code: project.code, archivedZones: zoneCount },
    })

    return {
      success: true,
      message: i18n.t('messages.projects.deleted'),
    }
  }

  private async findProject(id: string): Promise<Project> {
    const project = await Project.query().where('id', id).whereNull('deleted_at').first()
    if (!project) {
      throw new TanakraException('messages.projects.not_found', {
        status: 404,
        code: 'E_PROJECT_NOT_FOUND',
      })
    }
    return project
  }

  private toDate(value: Date | DateTime | null | undefined): DateTime | null {
    if (!value) return null
    if (DateTime.isDateTime(value)) {
      return value.startOf('day')
    }
    return DateTime.fromJSDate(value, { zone: 'utc' }).startOf('day')
  }

  private assertDateRange(startDate: DateTime | null, endDate: DateTime | null) {
    if (startDate && endDate && endDate.toMillis() < startDate.toMillis()) {
      throw new TanakraException('messages.projects.invalid_date_range', {
        status: 422,
        code: 'E_INVALID_DATE_RANGE',
      })
    }
  }

  private present(project: Project) {
    return {
      id: project.id,
      code: project.code,
      name: project.name,
      description: project.description,
      province: project.province,
      regency: project.regency,
      district: project.district,
      village: project.village,
      status: project.status,
      startDate: project.startDate?.toISODate() ?? null,
      endDate: project.endDate?.toISODate() ?? null,
      budget: project.budget,
      createdBy: project.createdBy,
      createdAt: project.createdAt.toISO(),
      updatedAt: project.updatedAt.toISO(),
    }
  }

  private presentZone(zone: Zone) {
    return {
      id: zone.id,
      projectId: zone.projectId,
      code: zone.code,
      name: zone.name,
      description: zone.description,
      targetAreaHectares: zone.targetAreaHectares,
      isActive: zone.isActive,
      createdAt: zone.createdAt.toISO(),
      updatedAt: zone.updatedAt.toISO(),
    }
  }
}
