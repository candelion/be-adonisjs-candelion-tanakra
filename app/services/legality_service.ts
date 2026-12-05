import db from '@adonisjs/lucid/services/db'
import TanakraException from '#exceptions/tanakra_exception'

export const CERTIFICATE_TYPES = [
  'shm',
  'shgb',
  'hgu',
  'hgb',
  'hak_pakai',
  'girik',
  'letter_c',
  'other',
] as const
export type CertificateType = (typeof CERTIFICATE_TYPES)[number]

export const BPN_STATUSES = [
  'not_registered',
  'application',
  'measurement',
  'verification',
  'certificate_issued',
  'rejected',
] as const
export type BpnStatus = (typeof BPN_STATUSES)[number]

export interface LegalityFilters {
  projectId?: string | null
  landId?: string | null
  bpnStatus?: BpnStatus | null
  search?: string | null
}

export interface LegalityInput {
  certificateType?: CertificateType | null
  certificateNumber?: string | null
  certificateDate?: string | null
  landBookNumber?: string | null
  registeredAreaM2?: number | null
  certificateOwnerName?: string | null
  bpnStatus: BpnStatus
  bpnNotes?: string | null
}

export interface LegalityRecord {
  landId: string
  projectId: string
  hasRecord: boolean
  certificateType: CertificateType | null
  certificateNumber: string | null
  certificateDate: string | null
  landBookNumber: string | null
  registeredAreaM2: number | null
  certificateOwnerName: string | null
  bpnStatus: BpnStatus
  bpnNotes: string | null
  land: { id: string; code: string; ownerName: string | null; areaM2: number }
  project: { id: string; code: string; name: string }
  updatedBy: { id: string; fullName: string } | null
  createdAt: string | null
  updatedAt: string | null
}

interface LegalityRow {
  land_id: string
  project_id: string
  land_code: string
  land_owner_name: string | null
  land_area_m2: string
  project_code: string
  project_name: string
  legality_land_id: string | null
  certificate_type: CertificateType | null
  certificate_number: string | null
  certificate_date: string | Date | null
  land_book_number: string | null
  registered_area_m2: string | number | null
  certificate_owner_name: string | null
  bpn_status: BpnStatus | null
  bpn_notes: string | null
  updated_by_id: string | null
  updated_by_name: string | null
  legality_created_at: Date | string | null
  legality_updated_at: Date | string | null
}

const BASE_SELECT = `
  SELECT
    l.id AS land_id,
    l.project_id,
    l.code AS land_code,
    l.owner_name AS land_owner_name,
    l.area_m2 AS land_area_m2,
    p.code AS project_code,
    p.name AS project_name,
    g.land_id AS legality_land_id,
    g.certificate_type,
    g.certificate_number,
    g.certificate_date,
    g.land_book_number,
    g.registered_area_m2,
    g.certificate_owner_name,
    g.bpn_status,
    g.bpn_notes,
    u.id AS updated_by_id,
    u.full_name AS updated_by_name,
    g.created_at AS legality_created_at,
    g.updated_at AS legality_updated_at
  FROM lands l
  INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
  LEFT JOIN land_legalities g ON g.land_id = l.id
  LEFT JOIN users u ON u.id = g.updated_by
  WHERE l.deleted_at IS NULL
`

function iso(value: Date | string): string {
  return new Date(value).toISOString()
}

function dateOnly(value: Date | string): string {
  if (typeof value === 'string') return value.slice(0, 10)
  return value.toISOString().slice(0, 10)
}

/**
 * Legalitas BPN per bidang. Daftar menampilkan seluruh bidang aktif, termasuk
 * yang belum memiliki catatan legalitas (`hasRecord: false`).
 */
export default class LegalityService {
  async list(filters: LegalityFilters, page: number, limit: number) {
    const { clauses, bindings } = this.filterClauses(filters)
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''
    const offset = (page - 1) * limit

    const countRows = await this.raw<{ total: string }>(
      `
        SELECT COUNT(*) AS total
        FROM lands l
        INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
        LEFT JOIN land_legalities g ON g.land_id = l.id
        WHERE l.deleted_at IS NULL
        ${where}
      `,
      bindings
    )

    const rows = await this.raw<LegalityRow>(
      `
        ${BASE_SELECT}
        ${where}
        ORDER BY l.code
        LIMIT ? OFFSET ?
      `,
      [...bindings, limit, offset]
    )

    return {
      rows: rows.map((row) => this.present(row)),
      total: Number(countRows[0]?.total ?? 0),
    }
  }

  async findByLand(landId: string): Promise<LegalityRecord | null> {
    const rows = await this.raw<LegalityRow>(`${BASE_SELECT} AND l.id = ? LIMIT 1`, [landId])
    return rows.length > 0 ? this.present(rows[0]) : null
  }

  async upsert(landId: string, input: LegalityInput, actorId: string): Promise<LegalityRecord> {
    const land = await this.findLand(landId)

    await this.raw(
      `
        INSERT INTO land_legalities (
          land_id, project_id, certificate_type, certificate_number, certificate_date,
          land_book_number, registered_area_m2, certificate_owner_name, bpn_status,
          bpn_notes, created_by, updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (land_id) DO UPDATE SET
          certificate_type = EXCLUDED.certificate_type,
          certificate_number = EXCLUDED.certificate_number,
          certificate_date = EXCLUDED.certificate_date,
          land_book_number = EXCLUDED.land_book_number,
          registered_area_m2 = EXCLUDED.registered_area_m2,
          certificate_owner_name = EXCLUDED.certificate_owner_name,
          bpn_status = EXCLUDED.bpn_status,
          bpn_notes = EXCLUDED.bpn_notes,
          updated_by = EXCLUDED.updated_by,
          updated_at = now()
      `,
      [
        land.id,
        land.project_id,
        input.certificateType ?? null,
        input.certificateNumber ?? null,
        input.certificateDate ?? null,
        input.landBookNumber ?? null,
        input.registeredAreaM2 ?? null,
        input.certificateOwnerName ?? null,
        input.bpnStatus,
        input.bpnNotes ?? null,
        actorId,
        actorId,
      ]
    )

    const updated = await this.findByLand(landId)
    if (!updated) {
      throw new TanakraException('messages.legalities.land_not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }
    return updated
  }

  private filterClauses(filters: LegalityFilters) {
    const clauses: string[] = []
    const bindings: unknown[] = []

    if (filters.projectId) {
      clauses.push('l.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.landId) {
      clauses.push('l.id = ?')
      bindings.push(filters.landId)
    }
    if (filters.bpnStatus) {
      clauses.push("COALESCE(g.bpn_status, 'not_registered') = ?")
      bindings.push(filters.bpnStatus)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push(
        '(l.code ILIKE ? OR l.owner_name ILIKE ? OR g.certificate_number ILIKE ? OR g.certificate_owner_name ILIKE ? OR p.name ILIKE ?)'
      )
      bindings.push(term, term, term, term, term)
    }

    return { clauses, bindings }
  }

  private async findLand(id: string): Promise<{ id: string; project_id: string }> {
    const rows = await this.raw<{ id: string; project_id: string }>(
      'SELECT id, project_id FROM lands WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [id]
    )
    if (rows.length === 0) {
      throw new TanakraException('messages.legalities.land_not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }
    return rows[0]
  }

  private present(row: LegalityRow): LegalityRecord {
    return {
      landId: row.land_id,
      projectId: row.project_id,
      hasRecord: row.legality_land_id !== null,
      certificateType: row.certificate_type,
      certificateNumber: row.certificate_number,
      certificateDate: row.certificate_date ? dateOnly(row.certificate_date) : null,
      landBookNumber: row.land_book_number,
      registeredAreaM2:
        row.registered_area_m2 === null || row.registered_area_m2 === undefined
          ? null
          : Number(row.registered_area_m2),
      certificateOwnerName: row.certificate_owner_name,
      bpnStatus: row.bpn_status ?? 'not_registered',
      bpnNotes: row.bpn_notes,
      land: {
        id: row.land_id,
        code: row.land_code,
        ownerName: row.land_owner_name,
        areaM2: Number(row.land_area_m2),
      },
      project: {
        id: row.project_id,
        code: row.project_code,
        name: row.project_name,
      },
      updatedBy: row.updated_by_id
        ? { id: row.updated_by_id, fullName: row.updated_by_name ?? 'Pengguna' }
        : null,
      createdAt: row.legality_created_at ? iso(row.legality_created_at) : null,
      updatedAt: row.legality_updated_at ? iso(row.legality_updated_at) : null,
    }
  }

  private async raw<T>(sql: string, bindings: unknown[] = []): Promise<T[]> {
    const result = await db.rawQuery<{ rows: T[] }>(sql, bindings)
    return result.rows
  }
}
