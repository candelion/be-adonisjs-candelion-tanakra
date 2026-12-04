import db from '@adonisjs/lucid/services/db'
import TanakraException from '#exceptions/tanakra_exception'
import { geometryJson } from '#services/geometry_service'

export const LAND_STATUSES = [
  'draft',
  'surveyed',
  'verified',
  'negotiating',
  'acquired',
  'rejected',
] as const

export type LandStatus = (typeof LAND_STATUSES)[number]

export interface LandFilters {
  projectId?: string | null
  zoneId?: string | null
  status?: LandStatus | null
  search?: string | null
}

export interface LandWriteInput {
  projectId: string
  zoneId?: string | null
  code?: string | null
  ownerName?: string | null
  address?: string | null
  status?: LandStatus
  notes?: string | null
  geometry: unknown
  createdBy?: string | null
}

export interface LandUpdateInput {
  zoneId?: string | null
  code?: string | null
  ownerName?: string | null
  address?: string | null
  status?: LandStatus
  notes?: string | null
  geometry?: unknown
}

export interface LandOverlap {
  id: string
  code: string
  ownerName: string | null
  projectId: string
  projectCode: string
  projectName: string
  overlapM2: number
}

export interface LandRecord {
  id: string
  projectId: string
  zoneId: string | null
  code: string
  ownerName: string | null
  address: string | null
  status: LandStatus
  areaM2: number
  notes: string | null
  project: { id: string; code: string; name: string }
  zone: { id: string; code: string; name: string } | null
  centroid: [number, number] | null
  geometry?: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export interface LandFeatureCollection {
  type: 'FeatureCollection'
  features: Array<{
    type: 'Feature'
    geometry: Record<string, unknown>
    properties: Record<string, unknown>
  }>
}

interface LandRow {
  id: string
  project_id: string
  zone_id: string | null
  code: string
  owner_name: string | null
  address: string | null
  status: LandStatus
  area_m2: string
  notes: string | null
  created_at: Date | string
  updated_at: Date | string
  project_code: string
  project_name: string
  zone_code: string | null
  zone_name: string | null
  geometry_json?: string | null
  centroid_lng?: string | number | null
  centroid_lat?: string | number | null
  total_count?: string
}

interface GeometryInspection {
  json: string
  areaM2: number
}

const BASE_SELECT = (withGeometry = false) => `
  SELECT
    l.id,
    l.project_id,
    l.zone_id,
    l.code,
    l.owner_name,
    l.address,
    l.status,
    l.area_m2,
    l.notes,
    l.created_at,
    l.updated_at,
    p.code AS project_code,
    p.name AS project_name,
    z.code AS zone_code,
    z.name AS zone_name,
    ST_X(ST_Centroid(l.geometry)) AS centroid_lng,
    ST_Y(ST_Centroid(l.geometry)) AS centroid_lat
    ${withGeometry ? ', ST_AsGeoJSON(l.geometry, 7) AS geometry_json' : ''}
  FROM lands l
  INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
  LEFT JOIN zones z ON z.id = l.zone_id AND z.deleted_at IS NULL
  WHERE l.deleted_at IS NULL
`

function iso(value: Date | string): string {
  return new Date(value).toISOString()
}

function overlapError(overlaps: LandOverlap[]): TanakraException {
  return new TanakraException('messages.lands.overlap', {
    status: 409,
    code: 'E_LAND_OVERLAP',
    details: { overlaps },
  })
}

/**
 * Operasi bidang tanah. Geometri selalu ditangani lewat PostGIS agar luas dan
 * deteksi tumpang tindih konsisten dengan data yang tersimpan.
 */
export default class LandService {
  async list(filters: LandFilters, page: number, limit: number) {
    const { clauses, bindings } = this.filterClauses(filters)
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''
    const offset = (page - 1) * limit

    const countRows = await this.raw<{ total: string }>(
      `
        SELECT COUNT(*) AS total
        FROM lands l
        INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
        WHERE l.deleted_at IS NULL
        ${where}
      `,
      bindings
    )

    const rows = await this.raw<LandRow>(
      `
        ${BASE_SELECT()}
        ${where}
        ORDER BY l.created_at DESC
        LIMIT ? OFFSET ?
      `,
      [...bindings, limit, offset]
    )

    return {
      rows: rows.map((row) => this.present(row)),
      total: Number(countRows[0]?.total ?? 0),
    }
  }

  async featureCollection(filters: LandFilters, limit = 2_000) {
    const { clauses, bindings } = this.filterClauses(filters)

    const rows = await this.raw<LandRow>(
      `
        SELECT
          l.id,
          l.project_id,
          l.zone_id,
          l.code,
          l.owner_name,
          l.address,
          l.status,
          l.area_m2,
          l.notes,
          l.created_at,
          l.updated_at,
          p.code AS project_code,
          p.name AS project_name,
          z.code AS zone_code,
          z.name AS zone_name,
          ST_AsGeoJSON(l.geometry, 7) AS geometry_json,
          COUNT(*) OVER() AS total_count
        FROM lands l
        INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
        LEFT JOIN zones z ON z.id = l.zone_id AND z.deleted_at IS NULL
        WHERE l.deleted_at IS NULL
        ${clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''}
        ORDER BY l.created_at ASC
        LIMIT ?
      `,
      [...bindings, limit]
    )

    const total = rows.length > 0 ? Number(rows[0].total_count ?? 0) : 0
    const features = rows.map((row) => ({
      type: 'Feature' as const,
      geometry: this.parseGeometry(row.geometry_json),
      properties: {
        id: row.id,
        code: row.code,
        ownerName: row.owner_name,
        address: row.address,
        status: row.status,
        areaM2: Number(row.area_m2),
        projectId: row.project_id,
        projectCode: row.project_code,
        projectName: row.project_name,
        zoneId: row.zone_id,
        zoneCode: row.zone_code,
        zoneName: row.zone_name,
        createdAt: iso(row.created_at),
        updatedAt: iso(row.updated_at),
      },
    }))

    return {
      collection: { type: 'FeatureCollection' as const, features },
      total,
      returned: features.length,
    }
  }

  async findById(id: string): Promise<LandRecord | null> {
    const rows = await this.raw<LandRow>(`${BASE_SELECT(true)} AND l.id = ? LIMIT 1`, [id])
    if (rows.length === 0) return null
    return this.present(rows[0])
  }

  async create(input: LandWriteInput): Promise<LandRecord> {
    const project = await this.findProject(input.projectId)
    const zoneId = await this.resolveZone(project.id, input.zoneId)
    const geometry = await this.inspectGeometry(input.geometry)
    const overlaps = await this.findOverlaps(geometry.json)
    if (overlaps.length > 0) throw overlapError(overlaps)

    const code =
      input.code?.trim().toUpperCase() || (await this.generateCode(project.id, project.code))
    await this.assertCodeAvailable(project.id, code, null)

    const inserted = await this.raw<{ id: string }>(
      `
        INSERT INTO lands (
          project_id, zone_id, code, owner_name, address, status,
          area_m2, geometry, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(?), 4326)), ?, ?)
        RETURNING id
      `,
      [
        project.id,
        zoneId,
        code,
        input.ownerName ?? null,
        input.address ?? null,
        input.status ?? 'draft',
        geometry.areaM2,
        geometry.json,
        input.notes ?? null,
        input.createdBy ?? null,
      ]
    )

    const created = await this.findById(inserted[0].id)
    if (!created) {
      throw new TanakraException('messages.lands.not_found', {
        status: 500,
        code: 'E_LAND_CREATE_FAILED',
      })
    }
    return created
  }

  async update(id: string, input: LandUpdateInput): Promise<LandRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.lands.not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }

    const sets: string[] = []
    const bindings: unknown[] = []

    if (input.zoneId !== undefined) {
      const zoneId = await this.resolveZone(existing.projectId, input.zoneId)
      sets.push('zone_id = ?')
      bindings.push(zoneId)
    }

    if (input.code !== undefined) {
      const code = input.code?.trim().toUpperCase()
      if (!code) {
        throw new TanakraException('messages.lands.invalid_code', {
          status: 422,
          code: 'E_INVALID_LAND_CODE',
        })
      }
      if (code !== existing.code) {
        await this.assertCodeAvailable(existing.projectId, code, id)
      }
      sets.push('code = ?')
      bindings.push(code)
    }

    if (input.ownerName !== undefined) {
      sets.push('owner_name = ?')
      bindings.push(input.ownerName)
    }
    if (input.address !== undefined) {
      sets.push('address = ?')
      bindings.push(input.address)
    }
    if (input.status !== undefined) {
      sets.push('status = ?')
      bindings.push(input.status)
    }
    if (input.notes !== undefined) {
      sets.push('notes = ?')
      bindings.push(input.notes)
    }

    if (input.geometry !== undefined) {
      const geometry = await this.inspectGeometry(input.geometry)
      const overlaps = await this.findOverlaps(geometry.json, id)
      if (overlaps.length > 0) throw overlapError(overlaps)

      sets.push('geometry = ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(?), 4326))')
      bindings.push(geometry.json)
      sets.push('area_m2 = ?')
      bindings.push(geometry.areaM2)
    }

    if (sets.length === 0) return existing

    sets.push('updated_at = now()')
    bindings.push(id)

    await this.raw(
      `UPDATE lands SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      bindings
    )

    const updated = await this.findById(id)
    if (!updated) {
      throw new TanakraException('messages.lands.not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }
    return updated
  }

  async remove(id: string): Promise<void> {
    const result = await this.raw<{ id: string }>(
      `
        UPDATE lands
        SET deleted_at = now(), updated_at = now()
        WHERE id = ? AND deleted_at IS NULL
        RETURNING id
      `,
      [id]
    )

    if (result.length === 0) {
      throw new TanakraException('messages.lands.not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }
  }

  async checkOverlap(geometryInput: unknown, excludeId: string | null = null) {
    const geometry = await this.inspectGeometry(geometryInput)
    const overlaps = await this.findOverlaps(geometry.json, excludeId)
    return { areaM2: geometry.areaM2, overlaps }
  }

  private async findOverlaps(
    geometry: string,
    excludeId: string | null = null
  ): Promise<LandOverlap[]> {
    const rows = await this.raw<{
      id: string
      code: string
      owner_name: string | null
      project_id: string
      project_code: string
      project_name: string
      overlap_m2: string
    }>(
      `
        SELECT
          l.id,
          l.code,
          l.owner_name,
          l.project_id,
          p.code AS project_code,
          p.name AS project_name,
          ROUND(ST_Area(ST_CollectionExtract(i.geom, 3)::geography)::numeric, 2) AS overlap_m2
        FROM lands l
        INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
        CROSS JOIN (
          SELECT ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(?), 4326)) AS geom
        ) candidate
        CROSS JOIN LATERAL (
          SELECT ST_Intersection(l.geometry, candidate.geom) AS geom
        ) i
        WHERE l.deleted_at IS NULL
          AND ST_Intersects(l.geometry, candidate.geom)
          AND ST_Dimension(i.geom) = 2
          AND ST_Area(ST_CollectionExtract(i.geom, 3)::geography) > 1
          ${excludeId ? 'AND l.id <> ?' : ''}
        ORDER BY overlap_m2 DESC
        LIMIT 20
      `,
      excludeId ? [geometry, excludeId] : [geometry]
    )

    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      ownerName: row.owner_name,
      projectId: row.project_id,
      projectCode: row.project_code,
      projectName: row.project_name,
      overlapM2: Number(row.overlap_m2),
    }))
  }

  private async inspectGeometry(geometry: unknown): Promise<GeometryInspection> {
    const json = geometryJson(geometry)

    const rows = await this.raw<{
      is_valid: boolean
      reason: string
      is_empty: boolean
      area_m2: string
    }>(
      `
        SELECT
          ST_IsValid(geom) AS is_valid,
          ST_IsValidReason(geom) AS reason,
          ST_IsEmpty(geom) AS is_empty,
          CASE WHEN ST_IsValid(geom) THEN ST_Area(geom::geography) ELSE 0 END AS area_m2
        FROM (
          SELECT ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(?), 4326)) AS geom
        ) candidate
      `,
      [json]
    )

    const row = rows[0]
    if (!row) {
      throw new TanakraException('messages.lands.invalid_geometry', {
        status: 422,
        code: 'E_INVALID_GEOMETRY',
        params: { reason: 'geometri tidak dapat dibaca' },
      })
    }

    if (!row.is_valid) {
      throw new TanakraException('messages.lands.invalid_geometry', {
        status: 422,
        code: 'E_INVALID_GEOMETRY',
        params: { reason: row.reason },
      })
    }

    const areaM2 = Number(row.area_m2)
    if (row.is_empty || !Number.isFinite(areaM2) || areaM2 < 0.01) {
      throw new TanakraException('messages.lands.geometry_too_small', {
        status: 422,
        code: 'E_GEOMETRY_TOO_SMALL',
      })
    }

    return { json, areaM2: Math.round(areaM2 * 100) / 100 }
  }

  private filterClauses(filters: LandFilters) {
    const clauses: string[] = []
    const bindings: unknown[] = []

    if (filters.projectId) {
      clauses.push('l.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.zoneId) {
      clauses.push('l.zone_id = ?')
      bindings.push(filters.zoneId)
    }
    if (filters.status) {
      clauses.push('l.status = ?')
      bindings.push(filters.status)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push('(l.code ILIKE ? OR l.owner_name ILIKE ? OR l.address ILIKE ?)')
      bindings.push(term, term, term)
    }

    return { clauses, bindings }
  }

  private async findProject(id: string): Promise<{ id: string; code: string; name: string }> {
    const rows = await this.raw<{ id: string; code: string; name: string }>(
      'SELECT id, code, name FROM projects WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [id]
    )
    if (rows.length === 0) {
      throw new TanakraException('messages.projects.not_found', {
        status: 404,
        code: 'E_PROJECT_NOT_FOUND',
      })
    }
    return rows[0]
  }

  private async resolveZone(projectId: string, zoneId?: string | null): Promise<string | null> {
    if (!zoneId) return null

    const rows = await this.raw<{ id: string }>(
      `
        SELECT id FROM zones
        WHERE id = ? AND project_id = ? AND deleted_at IS NULL
        LIMIT 1
      `,
      [zoneId, projectId]
    )

    if (rows.length === 0) {
      throw new TanakraException('messages.zones.not_found', {
        status: 404,
        code: 'E_ZONE_NOT_FOUND',
      })
    }

    return rows[0].id
  }

  private async assertCodeAvailable(projectId: string, code: string, excludeId: string | null) {
    const rows = await this.raw<{ id: string }>(
      `
        SELECT id FROM lands
        WHERE project_id = ? AND code = ? AND deleted_at IS NULL
        ${excludeId ? 'AND id <> ?' : ''}
        LIMIT 1
      `,
      excludeId ? [projectId, code, excludeId] : [projectId, code]
    )

    if (rows.length > 0) {
      throw new TanakraException('messages.lands.code_taken', {
        status: 409,
        code: 'E_LAND_CODE_TAKEN',
        params: { code },
      })
    }
  }

  private async generateCode(projectId: string, projectCode: string): Promise<string> {
    const prefix = `BID-${projectCode}`

    for (let sequence = 1; sequence <= 9_999; sequence += 1) {
      const code = `${prefix}-${String(sequence).padStart(3, '0')}`
      const rows = await this.raw<{ id: string }>(
        'SELECT id FROM lands WHERE project_id = ? AND code = ? AND deleted_at IS NULL LIMIT 1',
        [projectId, code]
      )
      if (rows.length === 0) return code
    }

    throw new TanakraException('messages.lands.code_exhausted', {
      status: 409,
      code: 'E_LAND_CODE_EXHAUSTED',
    })
  }

  private parseGeometry(value: string | null | undefined): Record<string, unknown> {
    if (!value) {
      throw new TanakraException('messages.lands.invalid_geometry', {
        status: 500,
        code: 'E_GEOMETRY_UNREADABLE',
        params: { reason: 'geometri tersimpan tidak dapat dibaca' },
      })
    }
    return JSON.parse(value) as Record<string, unknown>
  }

  private present(row: LandRow): LandRecord {
    return {
      id: row.id,
      projectId: row.project_id,
      zoneId: row.zone_id,
      code: row.code,
      ownerName: row.owner_name,
      address: row.address,
      status: row.status,
      areaM2: Number(row.area_m2),
      notes: row.notes,
      project: {
        id: row.project_id,
        code: row.project_code,
        name: row.project_name,
      },
      zone: row.zone_id
        ? {
            id: row.zone_id,
            code: row.zone_code ?? '',
            name: row.zone_name ?? '',
          }
        : null,
      centroid:
        row.centroid_lng !== null &&
        row.centroid_lng !== undefined &&
        row.centroid_lat !== null &&
        row.centroid_lat !== undefined
          ? [Number(row.centroid_lng), Number(row.centroid_lat)]
          : null,
      ...(row.geometry_json ? { geometry: this.parseGeometry(row.geometry_json) } : {}),
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
    }
  }

  private async raw<T>(sql: string, bindings: unknown[] = []): Promise<T[]> {
    const result = await db.rawQuery<{ rows: T[] }>(sql, bindings)
    return result.rows
  }
}
