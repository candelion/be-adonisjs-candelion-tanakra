import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import Project from '#models/project'
import Zone from '#models/zone'
import AuditService from '#services/audit_service'
import TanakraException from '#exceptions/tanakra_exception'
import { toMoneyString } from '#services/query_utils'
import { createZoneValidator, updateZoneValidator } from '#validators/project'

/**
 * Zona di dalam proyek. Zona menjadi wadah pengelompokan bidang tanah dan
 * (pada fase WebGIS) akan memiliki batas spasial.
 */
export default class ZonesController {
  private audit = new AuditService()

  /**
   * GET /api/v1/projects/:projectId/zones
   */
  async index({ params }: HttpContext) {
    await this.findProject(params.projectId)

    const zones = await Zone.query()
      .where('project_id', params.projectId)
      .whereNull('deleted_at')
      .orderBy('code')

    return {
      success: true,
      data: zones.map((zone) => this.present(zone)),
    }
  }

  /**
   * POST /api/v1/projects/:projectId/zones
   */
  async store(ctx: HttpContext) {
    const { params, request, response, i18n, auth } = ctx
    const project = await this.findProject(params.projectId)

    const payload = await request.validateUsing(createZoneValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const duplicate = await Zone.query()
      .where('project_id', project.id)
      .where('code', payload.code)
      .whereNull('deleted_at')
      .first()
    if (duplicate) {
      throw new TanakraException('messages.zones.code_taken', {
        status: 409,
        code: 'E_ZONE_CODE_TAKEN',
      })
    }

    const zone = await Zone.create({
      projectId: project.id,
      code: payload.code,
      name: payload.name,
      description: payload.description ?? null,
      targetAreaHectares: toMoneyString(payload.targetAreaHectares ?? null),
      isActive: payload.isActive ?? true,
      deletedAt: null,
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'zone.created',
      module: 'projects',
      referenceType: 'zone',
      referenceId: zone.id,
      description: `Menambahkan zona ${zone.code} — ${zone.name} pada proyek ${project.code}.`,
      metadata: { projectId: project.id, code: zone.code },
    })

    response.status(201)
    return {
      success: true,
      message: i18n.t('messages.zones.created'),
      data: this.present(zone),
    }
  }

  /**
   * PATCH /api/v1/projects/:projectId/zones/:id
   */
  async update(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const project = await this.findProject(params.projectId)
    const zone = await this.findZone(project.id, params.id)

    const payload = await request.validateUsing(updateZoneValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    if (payload.code && payload.code !== zone.code) {
      const duplicate = await Zone.query()
        .where('project_id', project.id)
        .where('code', payload.code)
        .whereNot('id', zone.id)
        .whereNull('deleted_at')
        .first()
      if (duplicate) {
        throw new TanakraException('messages.zones.code_taken', {
          status: 409,
          code: 'E_ZONE_CODE_TAKEN',
        })
      }
      zone.code = payload.code
    }

    if (payload.name !== undefined) zone.name = payload.name
    if (payload.description !== undefined) zone.description = payload.description
    if (payload.targetAreaHectares !== undefined) {
      zone.targetAreaHectares = toMoneyString(payload.targetAreaHectares)
    }
    if (payload.isActive !== undefined) zone.isActive = payload.isActive

    await zone.save()

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'zone.updated',
      module: 'projects',
      referenceType: 'zone',
      referenceId: zone.id,
      description: `Memperbarui zona ${zone.code} pada proyek ${project.code}.`,
      metadata: { projectId: project.id, fields: Object.keys(payload) },
    })

    return {
      success: true,
      message: i18n.t('messages.zones.updated'),
      data: this.present(zone),
    }
  }

  /**
   * DELETE /api/v1/projects/:projectId/zones/:id
   */
  async destroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const project = await this.findProject(params.projectId)
    const zone = await this.findZone(project.id, params.id)

    zone.deletedAt = DateTime.utc()
    await zone.save()

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'zone.deleted',
      module: 'projects',
      referenceType: 'zone',
      referenceId: zone.id,
      description: `Menghapus zona ${zone.code} dari proyek ${project.code}.`,
      metadata: { projectId: project.id, code: zone.code },
    })

    return {
      success: true,
      message: i18n.t('messages.zones.deleted'),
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

  private async findZone(projectId: string, id: string): Promise<Zone> {
    const zone = await Zone.query()
      .where('id', id)
      .where('project_id', projectId)
      .whereNull('deleted_at')
      .first()
    if (!zone) {
      throw new TanakraException('messages.zones.not_found', {
        status: 404,
        code: 'E_ZONE_NOT_FOUND',
      })
    }
    return zone
  }

  private present(zone: Zone) {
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
