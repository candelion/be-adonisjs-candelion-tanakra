import db from '@adonisjs/lucid/services/db'
import TanakraException from '#exceptions/tanakra_exception'

export const SURVEY_STATUSES = ['planned', 'in_progress', 'completed', 'cancelled'] as const
export type SurveyStatus = (typeof SURVEY_STATUSES)[number]

export const SURVEY_METHODS = ['gps', 'total_station', 'drone', 'manual', 'other'] as const
export type SurveyMethod = (typeof SURVEY_METHODS)[number]

export interface SurveyFilters {
  projectId?: string | null
  landId?: string | null
  status?: SurveyStatus | null
  surveyorId?: string | null
  search?: string | null
}

export interface SurveyCreateInput {
  landId: string
  status?: SurveyStatus
  method?: SurveyMethod
  scheduledAt?: string | null
  completedAt?: string | null
  leadSurveyorId?: string | null
  measuredAreaM2?: number | null
  findings?: string | null
  notes?: string | null
  createdBy?: string | null
}

export interface SurveyUpdateInput {
  status?: SurveyStatus
  method?: SurveyMethod
  scheduledAt?: string | null
  completedAt?: string | null
  leadSurveyorId?: string | null
  measuredAreaM2?: number | null
  findings?: string | null
  notes?: string | null
}

export interface SurveyRecord {
  id: string
  landId: string
  projectId: string
  status: SurveyStatus
  method: SurveyMethod
  scheduledAt: string | null
  completedAt: string | null
  leadSurveyor: { id: string; fullName: string } | null
  measuredAreaM2: number | null
  findings: string | null
  notes: string | null
  land: { id: string; code: string; ownerName: string | null }
  project: { id: string; code: string; name: string }
  createdAt: string
  updatedAt: string
}

interface SurveyRow {
  id: string
  land_id: string
  project_id: string
  status: SurveyStatus
  method: SurveyMethod
  scheduled_at: string | Date | null
  completed_at: string | Date | null
  lead_surveyor_id: string | null
  lead_surveyor_name: string | null
  measured_area_m2: string | number | null
  findings: string | null
  notes: string | null
  land_code: string
  land_owner_name: string | null
  project_code: string
  project_name: string
  created_at: Date | string
  updated_at: Date | string
}

const BASE_SELECT = `
  SELECT
    s.id,
    s.land_id,
    s.project_id,
    s.status,
    s.method,
    s.scheduled_at,
    s.completed_at,
    s.lead_surveyor_id,
    u.full_name AS lead_surveyor_name,
    s.measured_area_m2,
    s.findings,
    s.notes,
    l.code AS land_code,
    l.owner_name AS land_owner_name,
    p.code AS project_code,
    p.name AS project_name,
    s.created_at,
    s.updated_at
  FROM land_surveys s
  INNER JOIN lands l ON l.id = s.land_id AND l.deleted_at IS NULL
  INNER JOIN projects p ON p.id = s.project_id AND p.deleted_at IS NULL
  LEFT JOIN users u ON u.id = s.lead_surveyor_id
  WHERE s.deleted_at IS NULL
`

function iso(value: Date | string): string {
  return new Date(value).toISOString()
}

function dateOnly(value: Date | string): string {
  if (typeof value === 'string') return value.slice(0, 10)
  return value.toISOString().slice(0, 10)
}

/**
 * Survei lapangan per bidang tanah.
 */
export default class SurveyService {
  async list(filters: SurveyFilters, page: number, limit: number) {
    const { clauses, bindings } = this.filterClauses(filters)
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''
    const offset = (page - 1) * limit

    const countRows = await this.raw<{ total: string }>(
      `
        SELECT COUNT(*) AS total
        FROM land_surveys s
        INNER JOIN lands l ON l.id = s.land_id AND l.deleted_at IS NULL
        INNER JOIN projects p ON p.id = s.project_id AND p.deleted_at IS NULL
        WHERE s.deleted_at IS NULL
        ${where}
      `,
      bindings
    )

    const rows = await this.raw<SurveyRow>(
      `
        ${BASE_SELECT}
        ${where}
        ORDER BY COALESCE(s.scheduled_at, s.created_at::date) DESC, s.created_at DESC
        LIMIT ? OFFSET ?
      `,
      [...bindings, limit, offset]
    )

    return {
      rows: rows.map((row) => this.present(row)),
      total: Number(countRows[0]?.total ?? 0),
    }
  }

  async findById(id: string): Promise<SurveyRecord | null> {
    const rows = await this.raw<SurveyRow>(`${BASE_SELECT} AND s.id = ? LIMIT 1`, [id])
    return rows.length > 0 ? this.present(rows[0]) : null
  }

  async create(input: SurveyCreateInput): Promise<SurveyRecord> {
    const land = await this.findLand(input.landId)
    const leadSurveyorId = await this.resolveSurveyor(input.leadSurveyorId)

    const inserted = await this.raw<{ id: string }>(
      `
        INSERT INTO land_surveys (
          land_id, project_id, status, method, scheduled_at, completed_at,
          lead_surveyor_id, measured_area_m2, findings, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING id
      `,
      [
        land.id,
        land.project_id,
        input.status ?? 'planned',
        input.method ?? 'gps',
        input.scheduledAt ?? null,
        input.completedAt ?? null,
        leadSurveyorId,
        input.measuredAreaM2 ?? null,
        input.findings ?? null,
        input.notes ?? null,
        input.createdBy ?? null,
      ]
    )

    const created = await this.findById(inserted[0].id)
    if (!created) {
      throw new TanakraException('messages.surveys.not_found', {
        status: 500,
        code: 'E_SURVEY_CREATE_FAILED',
      })
    }
    return created
  }

  async update(id: string, input: SurveyUpdateInput): Promise<SurveyRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.surveys.not_found', {
        status: 404,
        code: 'E_SURVEY_NOT_FOUND',
      })
    }

    const sets: string[] = []
    const bindings: unknown[] = []

    if (input.status !== undefined) {
      sets.push('status = ?')
      bindings.push(input.status)
    }
    if (input.method !== undefined) {
      sets.push('method = ?')
      bindings.push(input.method)
    }
    if (input.scheduledAt !== undefined) {
      sets.push('scheduled_at = ?')
      bindings.push(input.scheduledAt)
    }
    if (input.completedAt !== undefined) {
      sets.push('completed_at = ?')
      bindings.push(input.completedAt)
    }
    if (input.leadSurveyorId !== undefined) {
      const leadSurveyorId = await this.resolveSurveyor(input.leadSurveyorId)
      sets.push('lead_surveyor_id = ?')
      bindings.push(leadSurveyorId)
    }
    if (input.measuredAreaM2 !== undefined) {
      sets.push('measured_area_m2 = ?')
      bindings.push(input.measuredAreaM2)
    }
    if (input.findings !== undefined) {
      sets.push('findings = ?')
      bindings.push(input.findings)
    }
    if (input.notes !== undefined) {
      sets.push('notes = ?')
      bindings.push(input.notes)
    }

    if (sets.length === 0) return existing

    sets.push('updated_at = now()')
    bindings.push(id)

    await this.raw(
      `UPDATE land_surveys SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      bindings
    )

    const updated = await this.findById(id)
    if (!updated) {
      throw new TanakraException('messages.surveys.not_found', {
        status: 404,
        code: 'E_SURVEY_NOT_FOUND',
      })
    }
    return updated
  }

  async remove(id: string): Promise<void> {
    const result = await this.raw<{ id: string }>(
      `
        UPDATE land_surveys
        SET deleted_at = now(), updated_at = now()
        WHERE id = ? AND deleted_at IS NULL
        RETURNING id
      `,
      [id]
    )

    if (result.length === 0) {
      throw new TanakraException('messages.surveys.not_found', {
        status: 404,
        code: 'E_SURVEY_NOT_FOUND',
      })
    }
  }

  /** Daftar surveyor aktif untuk pilihan penanggung jawab survei. */
  async listSurveyors(): Promise<Array<{ id: string; fullName: string }>> {
    const rows = await this.raw<{ id: string; full_name: string }>(
      `
        SELECT id, full_name
        FROM users
        WHERE role = 'surveyor' AND is_active = true AND deleted_at IS NULL
        ORDER BY full_name
      `
    )
    return rows.map((row) => ({ id: row.id, fullName: row.full_name }))
  }

  private filterClauses(filters: SurveyFilters) {
    const clauses: string[] = []
    const bindings: unknown[] = []

    if (filters.projectId) {
      clauses.push('s.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.landId) {
      clauses.push('s.land_id = ?')
      bindings.push(filters.landId)
    }
    if (filters.status) {
      clauses.push('s.status = ?')
      bindings.push(filters.status)
    }
    if (filters.surveyorId) {
      clauses.push('s.lead_surveyor_id = ?')
      bindings.push(filters.surveyorId)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push(
        '(l.code ILIKE ? OR l.owner_name ILIKE ? OR p.name ILIKE ? OR s.findings ILIKE ?)'
      )
      bindings.push(term, term, term, term)
    }

    return { clauses, bindings }
  }

  private async findLand(id: string): Promise<{ id: string; project_id: string }> {
    const rows = await this.raw<{ id: string; project_id: string }>(
      'SELECT id, project_id FROM lands WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [id]
    )
    if (rows.length === 0) {
      throw new TanakraException('messages.lands.not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }
    return rows[0]
  }

  private async resolveSurveyor(id?: string | null): Promise<string | null> {
    if (!id) return null

    const rows = await this.raw<{ id: string }>(
      `
        SELECT id FROM users
        WHERE id = ? AND role = 'surveyor' AND is_active = true AND deleted_at IS NULL
        LIMIT 1
      `,
      [id]
    )

    if (rows.length === 0) {
      throw new TanakraException('messages.surveys.surveyor_not_found', {
        status: 422,
        code: 'E_SURVEYOR_NOT_FOUND',
      })
    }

    return rows[0].id
  }

  private present(row: SurveyRow): SurveyRecord {
    return {
      id: row.id,
      landId: row.land_id,
      projectId: row.project_id,
      status: row.status,
      method: row.method,
      scheduledAt: row.scheduled_at ? dateOnly(row.scheduled_at) : null,
      completedAt: row.completed_at ? dateOnly(row.completed_at) : null,
      leadSurveyor: row.lead_surveyor_id
        ? { id: row.lead_surveyor_id, fullName: row.lead_surveyor_name ?? 'Surveyor' }
        : null,
      measuredAreaM2:
        row.measured_area_m2 === null || row.measured_area_m2 === undefined
          ? null
          : Number(row.measured_area_m2),
      findings: row.findings,
      notes: row.notes,
      land: {
        id: row.land_id,
        code: row.land_code,
        ownerName: row.land_owner_name,
      },
      project: {
        id: row.project_id,
        code: row.project_code,
        name: row.project_name,
      },
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
    }
  }

  private async raw<T>(sql: string, bindings: unknown[] = []): Promise<T[]> {
    const result = await db.rawQuery<{ rows: T[] }>(sql, bindings)
    return result.rows
  }
}
