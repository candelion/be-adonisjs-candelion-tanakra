import type { HttpContext } from '@adonisjs/core/http'
import AuditService from '#services/audit_service'
import LandService, {
  LAND_STATUSES,
  type LandFilters,
  type LandStatus,
} from '#services/land_service'
import TanakraException from '#exceptions/tanakra_exception'
import { optionalQuery, parsePagination } from '#services/query_utils'
import {
  checkLandOverlapValidator,
  createLandValidator,
  importLandsValidator,
  updateLandValidator,
} from '#validators/land'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readText(properties: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = properties[key]
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim()
    }
  }
  return null
}

/**
 * Bidang tanah: daftar, detail, peta, impor, dan ekspor GeoJSON.
 */
export default class LandsController {
  private lands = new LandService()
  private audit = new AuditService()

  /**
   * GET /api/v1/lands?projectId=&zoneId=&status=&search=&page=&limit=
   */
  async index({ request }: HttpContext) {
    const { page, limit } = parsePagination(request, { defaultLimit: 20, maxLimit: 100 })
    const filters = this.readFilters(request)

    const result = await this.lands.list(filters, page, limit)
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
   * GET /api/v1/lands/map?projectId=&zoneId=&status=&search=
   *
   * FeatureCollection untuk peta. Dibatasi 2.000 bidang agar muatan tetap wajar.
   */
  async map({ request }: HttpContext) {
    const filters = this.readFilters(request)
    const result = await this.lands.featureCollection(filters)

    return {
      success: true,
      meta: {
        total: result.total,
        returned: result.returned,
        truncated: result.total > result.returned,
        limit: 2_000,
      },
      data: result.collection,
    }
  }

  /**
   * GET /api/v1/lands/export?projectId=&zoneId=&status=&search=
   */
  async export(ctx: HttpContext) {
    const { request, response, auth } = ctx
    const filters = this.readFilters(request)
    const result = await this.lands.featureCollection(filters)

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'land.exported',
      module: 'lands',
      referenceType: 'project',
      referenceId: filters.projectId ?? null,
      description: `Mengekspor ${result.returned} bidang tanah ke GeoJSON.`,
      metadata: {
        projectId: filters.projectId,
        zoneId: filters.zoneId,
        status: filters.status,
        returned: result.returned,
      },
    })

    const date = new Date().toISOString().slice(0, 10)
    response.header('Content-Type', 'application/geo+json; charset=utf-8')
    response.header('Content-Disposition', `attachment; filename="tanakra-bidang-${date}.geojson"`)
    return response.send(result.collection)
  }

  /**
   * GET /api/v1/lands/:id
   */
  async show({ params }: HttpContext) {
    const land = await this.lands.findById(params.id)
    if (!land) {
      throw new TanakraException('messages.lands.not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }

    return { success: true, data: land }
  }

  /**
   * POST /api/v1/lands
   */
  async store(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createLandValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const land = await this.lands.create({
      projectId: payload.projectId,
      zoneId: payload.zoneId ?? null,
      code: payload.code ?? null,
      ownerName: payload.ownerName ?? null,
      address: payload.address ?? null,
      status: payload.status,
      notes: payload.notes ?? null,
      geometry: payload.geometry,
      createdBy: auth.getUserOrFail().id,
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'land.created',
      module: 'lands',
      referenceType: 'land',
      referenceId: land.id,
      description: `Menambahkan bidang ${land.code} (${land.areaM2.toLocaleString('id-ID')} m²) pada proyek ${land.project.code}.`,
      metadata: {
        projectId: land.projectId,
        zoneId: land.zoneId,
        code: land.code,
        areaM2: land.areaM2,
      },
    })

    response.status(201)
    return {
      success: true,
      message: i18n.t('messages.lands.created'),
      data: land,
    }
  }

  /**
   * PATCH /api/v1/lands/:id
   */
  async update(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(updateLandValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const land = await this.lands.update(params.id, {
      zoneId: payload.zoneId,
      code: payload.code,
      ownerName: payload.ownerName,
      address: payload.address,
      status: payload.status,
      notes: payload.notes,
      geometry: payload.geometry,
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'land.updated',
      module: 'lands',
      referenceType: 'land',
      referenceId: land.id,
      description: `Memperbarui bidang ${land.code} pada proyek ${land.project.code}.`,
      metadata: {
        projectId: land.projectId,
        fields: Object.keys(payload),
      },
    })

    return {
      success: true,
      message: i18n.t('messages.lands.updated'),
      data: land,
    }
  }

  /**
   * DELETE /api/v1/lands/:id
   */
  async destroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const land = await this.lands.findById(params.id)
    if (!land) {
      throw new TanakraException('messages.lands.not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }

    await this.lands.remove(land.id)

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'land.deleted',
      module: 'lands',
      referenceType: 'land',
      referenceId: land.id,
      description: `Menghapus bidang ${land.code} dari proyek ${land.project.code}.`,
      metadata: { projectId: land.projectId, code: land.code },
    })

    return {
      success: true,
      message: i18n.t('messages.lands.deleted'),
    }
  }

  /**
   * POST /api/v1/lands/check-overlap
   */
  async checkOverlap({ request, i18n }: HttpContext) {
    const payload = await request.validateUsing(checkLandOverlapValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const result = await this.lands.checkOverlap(payload.geometry, payload.excludeId ?? null)

    return {
      success: true,
      data: {
        areaM2: result.areaM2,
        overlaps: result.overlaps,
      },
    }
  }

  /**
   * POST /api/v1/lands/import
   *
   * Menerima FeatureCollection atau daftar Feature. Setiap bidang divalidasi
   * sendiri; bidang yang gagal dilewati dan dilaporkan tanpa membatalkan batch.
   */
  async import(ctx: HttpContext) {
    const { request, i18n, auth } = ctx
    const payload = await request.validateUsing(importLandsValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const errors: Array<{ index: number; code: string | null; message: string }> = []
    let imported = 0

    for (const [index, rawFeature] of payload.features.entries()) {
      const feature = isRecord(rawFeature) ? rawFeature : {}
      const properties = isRecord(feature.properties) ? feature.properties : {}
      const geometry = feature.type === 'Feature' ? feature.geometry : feature
      const code = readText(properties, ['code', 'kode'])
      const rawStatus = properties.status
      const status =
        typeof rawStatus === 'string' && LAND_STATUSES.includes(rawStatus as LandStatus)
          ? (rawStatus as LandStatus)
          : undefined

      try {
        await this.lands.create({
          projectId: payload.projectId,
          zoneId: payload.zoneId ?? null,
          code,
          ownerName: readText(properties, ['ownerName', 'owner_name', 'pemilik']),
          address: readText(properties, ['address', 'alamat']),
          status,
          notes: readText(properties, ['notes', 'keterangan']),
          geometry,
          createdBy: auth.getUserOrFail().id,
        })
        imported += 1
      } catch (error) {
        const message =
          error instanceof TanakraException
            ? i18n.t(error.translationKey, error.params)
            : 'Bidang tidak dapat diimpor.'
        errors.push({ index, code, message })
      }
    }

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'land.imported',
      module: 'lands',
      referenceType: 'project',
      referenceId: payload.projectId,
      description: `Mengimpor ${imported} bidang tanah; ${errors.length} dilewati.`,
      metadata: {
        projectId: payload.projectId,
        zoneId: payload.zoneId ?? null,
        imported,
        skipped: errors.length,
      },
    })

    return {
      success: true,
      message: i18n.t('messages.lands.imported', { imported, skipped: errors.length }),
      data: {
        imported,
        skipped: errors.length,
        errors: errors.slice(0, 50),
      },
    }
  }

  private readFilters(request: HttpContext['request']): LandFilters {
    const status = optionalQuery(request, 'status')

    if (status && !LAND_STATUSES.includes(status as LandStatus)) {
      throw new TanakraException('messages.lands.invalid_status', {
        status: 422,
        code: 'E_INVALID_LAND_STATUS',
      })
    }

    return {
      projectId: optionalQuery(request, 'projectId'),
      zoneId: optionalQuery(request, 'zoneId'),
      status: status as LandStatus | null,
      search: optionalQuery(request, 'search'),
    }
  }
}
