import db from '@adonisjs/lucid/services/db'
import TanakraException from '#exceptions/tanakra_exception'

export const VALUATION_STATUSES = ['draft', 'submitted', 'approved', 'rejected'] as const
export type ValuationStatus = (typeof VALUATION_STATUSES)[number]
export const VALUATION_METHODS = ['market_comparison', 'income', 'cost', 'other'] as const
export type ValuationMethod = (typeof VALUATION_METHODS)[number]

export const NEGOTIATION_STATUSES = [
  'preparing',
  'in_progress',
  'agreed',
  'failed',
  'cancelled',
] as const
export type NegotiationStatus = (typeof NEGOTIATION_STATUSES)[number]

export const PAYMENT_STATUSES = ['planned', 'approved', 'paid', 'cancelled'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

interface LandRef {
  id: string
  project_id: string
  code: string
  owner_name: string | null
}

export interface ValuationFilters {
  projectId?: string | null
  landId?: string | null
  status?: ValuationStatus | null
  search?: string | null
}

export interface ValuationInput {
  landId: string
  method?: ValuationMethod
  status?: ValuationStatus
  marketValue: number
  offerValue: number
  valuationDate?: string | null
  valuerName?: string | null
  notes?: string | null
}

export interface ValuationUpdateInput {
  method?: ValuationMethod
  status?: ValuationStatus
  marketValue?: number
  offerValue?: number
  valuationDate?: string | null
  valuerName?: string | null
  notes?: string | null
}

export interface NegotiationFilters {
  projectId?: string | null
  landId?: string | null
  status?: NegotiationStatus | null
  search?: string | null
}

export interface NegotiationInput {
  landId: string
  status?: NegotiationStatus
  round?: number
  offerAmount: number
  counterAmount?: number | null
  scheduledAt?: string | null
  negotiatorId?: string | null
  notes?: string | null
}

export interface NegotiationUpdateInput {
  status?: NegotiationStatus
  round?: number
  offerAmount?: number
  counterAmount?: number | null
  scheduledAt?: string | null
  closedAt?: string | null
  negotiatorId?: string | null
  notes?: string | null
}

export interface PaymentFilters {
  projectId?: string | null
  landId?: string | null
  status?: PaymentStatus | null
  search?: string | null
}

export interface PaymentInput {
  landId: string
  status?: PaymentStatus
  term: string
  amount: number
  dueDate?: string | null
  notes?: string | null
}

export interface PaymentUpdateInput {
  status?: PaymentStatus
  term?: string
  amount?: number
  dueDate?: string | null
  notes?: string | null
}

export interface MoneyRecordBase {
  id: string
  landId: string
  projectId: string
  land: { id: string; code: string; ownerName: string | null }
  project: { id: string; code: string; name: string }
  createdAt: string
  updatedAt: string
}

export interface ValuationRecord extends MoneyRecordBase {
  status: ValuationStatus
  method: ValuationMethod
  marketValue: string
  offerValue: string
  approvedValue: string | null
  valuationDate: string | null
  valuerName: string | null
  notes: string | null
  createdBy: { id: string; fullName: string } | null
  approvedBy: { id: string; fullName: string } | null
  approvedAt: string | null
}

export interface NegotiationRecord extends MoneyRecordBase {
  status: NegotiationStatus
  round: number
  offerAmount: string
  counterAmount: string | null
  agreedAmount: string | null
  scheduledAt: string | null
  closedAt: string | null
  negotiator: { id: string; fullName: string } | null
  notes: string | null
  createdBy: { id: string; fullName: string } | null
}

export interface PaymentRecord extends MoneyRecordBase {
  status: PaymentStatus
  term: string
  amount: string
  dueDate: string | null
  paidAt: string | null
  paymentMethod: string | null
  referenceNumber: string | null
  notes: string | null
  createdBy: { id: string; fullName: string } | null
  approvedBy: { id: string; fullName: string } | null
  approvedAt: string | null
}

interface ValuationRow {
  id: string
  land_id: string
  project_id: string
  status: ValuationStatus
  method: ValuationMethod
  market_value: string
  offer_value: string
  approved_value: string | null
  valuation_date: string | Date | null
  valuer_name: string | null
  notes: string | null
  created_by_id: string | null
  created_by_name: string | null
  approved_by_id: string | null
  approved_by_name: string | null
  approved_at: Date | string | null
  land_code: string
  land_owner_name: string | null
  project_code: string
  project_name: string
  created_at: Date | string
  updated_at: Date | string
}

interface NegotiationRow {
  id: string
  land_id: string
  project_id: string
  status: NegotiationStatus
  round: number
  offer_amount: string
  counter_amount: string | null
  agreed_amount: string | null
  scheduled_at: string | Date | null
  closed_at: string | Date | null
  negotiator_id: string | null
  negotiator_name: string | null
  notes: string | null
  created_by_id: string | null
  created_by_name: string | null
  land_code: string
  land_owner_name: string | null
  project_code: string
  project_name: string
  created_at: Date | string
  updated_at: Date | string
}

interface PaymentRow {
  id: string
  land_id: string
  project_id: string
  status: PaymentStatus
  term: string
  amount: string
  due_date: string | Date | null
  paid_at: Date | string | null
  payment_method: string | null
  reference_number: string | null
  notes: string | null
  created_by_id: string | null
  created_by_name: string | null
  approved_by_id: string | null
  approved_by_name: string | null
  approved_at: Date | string | null
  land_code: string
  land_owner_name: string | null
  project_code: string
  project_name: string
  created_at: Date | string
  updated_at: Date | string
}

export function iso(value: Date | string): string {
  return new Date(value).toISOString()
}

export function dateOnly(value: Date | string): string {
  if (typeof value === 'string') return value.slice(0, 10)
  return value.toISOString().slice(0, 10)
}

export function money(value: string | number): string {
  return Number(value).toFixed(2)
}

export async function rawRows<T>(sql: string, bindings: unknown[] = []): Promise<T[]> {
  const result = await db.rawQuery<{ rows: T[] }>(sql, bindings)
  return result.rows
}

export async function findLandRef(id: string): Promise<LandRef> {
  const rows = await rawRows<LandRef>(
    'SELECT id, project_id, code, owner_name FROM lands WHERE id = ? AND deleted_at IS NULL LIMIT 1',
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

async function resolveActiveUser(id?: string | null): Promise<string | null> {
  if (!id) return null
  const rows = await rawRows<{ id: string }>(
    'SELECT id FROM users WHERE id = ? AND is_active = true AND deleted_at IS NULL LIMIT 1',
    [id]
  )
  if (rows.length === 0) {
    throw new TanakraException('messages.compensation.user_not_found', {
      status: 422,
      code: 'E_COMPENSATION_USER_NOT_FOUND',
    })
  }
  return rows[0].id
}

function landProjectColumns() {
  return `
    l.code AS land_code,
    l.owner_name AS land_owner_name,
    p.code AS project_code,
    p.name AS project_name
  `
}

function landProjectPresent(row: {
  land_id: string
  project_id: string
  land_code: string
  land_owner_name: string | null
  project_code: string
  project_name: string
}) {
  return {
    land: { id: row.land_id, code: row.land_code, ownerName: row.land_owner_name },
    project: { id: row.project_id, code: row.project_code, name: row.project_name },
  }
}

const VALUATION_SELECT = `
  SELECT
    v.id, v.land_id, v.project_id, v.status, v.method, v.market_value, v.offer_value,
    v.approved_value, v.valuation_date, v.valuer_name, v.notes, v.approved_at,
    v.created_by AS created_by_id, uc.full_name AS created_by_name,
    v.approved_by AS approved_by_id, ua.full_name AS approved_by_name,
    ${landProjectColumns()},
    v.created_at, v.updated_at
  FROM land_valuations v
  INNER JOIN lands l ON l.id = v.land_id AND l.deleted_at IS NULL
  INNER JOIN projects p ON p.id = v.project_id AND p.deleted_at IS NULL
  LEFT JOIN users uc ON uc.id = v.created_by
  LEFT JOIN users ua ON ua.id = v.approved_by
  WHERE v.deleted_at IS NULL
`

const NEGOTIATION_SELECT = `
  SELECT
    n.id, n.land_id, n.project_id, n.status, n.round, n.offer_amount, n.counter_amount,
    n.agreed_amount, n.scheduled_at, n.closed_at, n.notes,
    n.negotiator_id, un.full_name AS negotiator_name,
    n.created_by AS created_by_id, uc.full_name AS created_by_name,
    ${landProjectColumns()},
    n.created_at, n.updated_at
  FROM land_negotiations n
  INNER JOIN lands l ON l.id = n.land_id AND l.deleted_at IS NULL
  INNER JOIN projects p ON p.id = n.project_id AND p.deleted_at IS NULL
  LEFT JOIN users un ON un.id = n.negotiator_id
  LEFT JOIN users uc ON uc.id = n.created_by
  WHERE n.deleted_at IS NULL
`

const PAYMENT_SELECT = `
  SELECT
    pay.id, pay.land_id, pay.project_id, pay.status, pay.term, pay.amount, pay.due_date,
    pay.paid_at, pay.payment_method, pay.reference_number, pay.notes, pay.approved_at,
    pay.created_by AS created_by_id, uc.full_name AS created_by_name,
    pay.approved_by AS approved_by_id, ua.full_name AS approved_by_name,
    ${landProjectColumns()},
    pay.created_at, pay.updated_at
  FROM land_payments pay
  INNER JOIN lands l ON l.id = pay.land_id AND l.deleted_at IS NULL
  INNER JOIN projects p ON p.id = pay.project_id AND p.deleted_at IS NULL
  LEFT JOIN users uc ON uc.id = pay.created_by
  LEFT JOIN users ua ON ua.id = pay.approved_by
  WHERE pay.deleted_at IS NULL
`

function paginationResult<T>(rows: T[], total: number) {
  return { rows, total }
}

export class ValuationService {
  async list(filters: ValuationFilters, page: number, limit: number) {
    const { clauses, bindings } = this.filterClauses(filters)
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''
    const count = await rawRows<{ total: string }>(
      `SELECT COUNT(*) AS total FROM land_valuations v
       INNER JOIN lands l ON l.id = v.land_id AND l.deleted_at IS NULL
       INNER JOIN projects p ON p.id = v.project_id AND p.deleted_at IS NULL
       WHERE v.deleted_at IS NULL ${where}`,
      bindings
    )
    const rows = await rawRows<ValuationRow>(
      `${VALUATION_SELECT} ${where} ORDER BY v.created_at DESC LIMIT ? OFFSET ?`,
      [...bindings, limit, (page - 1) * limit]
    )
    return paginationResult(
      rows.map((row) => this.present(row)),
      Number(count[0]?.total ?? 0)
    )
  }

  async findById(id: string): Promise<ValuationRecord | null> {
    const rows = await rawRows<ValuationRow>(`${VALUATION_SELECT} AND v.id = ? LIMIT 1`, [id])
    return rows.length > 0 ? this.present(rows[0]) : null
  }

  async create(input: ValuationInput, actorId: string): Promise<ValuationRecord> {
    const land = await findLandRef(input.landId)
    const inserted = await rawRows<{ id: string }>(
      `INSERT INTO land_valuations (
        land_id, project_id, status, method, market_value, offer_value,
        valuation_date, valuer_name, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        land.id,
        land.project_id,
        input.status ?? 'draft',
        input.method ?? 'market_comparison',
        input.marketValue,
        input.offerValue,
        input.valuationDate ?? null,
        input.valuerName ?? null,
        input.notes ?? null,
        actorId,
      ]
    )
    return (await this.findById(inserted[0].id))!
  }

  async update(id: string, input: ValuationUpdateInput): Promise<ValuationRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.valuations.not_found', {
        status: 404,
        code: 'E_VALUATION_NOT_FOUND',
      })
    }
    const sets: string[] = []
    const bindings: unknown[] = []
    if (input.method !== undefined) {
      sets.push('method = ?')
      bindings.push(input.method)
    }
    if (input.status !== undefined) {
      sets.push('status = ?')
      bindings.push(input.status)
    }
    if (input.marketValue !== undefined) {
      sets.push('market_value = ?')
      bindings.push(input.marketValue)
    }
    if (input.offerValue !== undefined) {
      sets.push('offer_value = ?')
      bindings.push(input.offerValue)
    }
    if (input.valuationDate !== undefined) {
      sets.push('valuation_date = ?')
      bindings.push(input.valuationDate)
    }
    if (input.valuerName !== undefined) {
      sets.push('valuer_name = ?')
      bindings.push(input.valuerName)
    }
    if (input.notes !== undefined) {
      sets.push('notes = ?')
      bindings.push(input.notes)
    }
    if (sets.length === 0) return existing
    sets.push('updated_at = now()')
    bindings.push(id)
    await rawRows(
      `UPDATE land_valuations SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      bindings
    )
    return (await this.findById(id))!
  }

  async decide(
    id: string,
    decision: 'approved' | 'rejected',
    approvedValue: number | null,
    actorId: string
  ): Promise<ValuationRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.valuations.not_found', {
        status: 404,
        code: 'E_VALUATION_NOT_FOUND',
      })
    }
    const finalValue =
      decision === 'approved' ? (approvedValue ?? Number(existing.offerValue)) : null
    await rawRows(
      `UPDATE land_valuations
       SET status = ?, approved_value = ?, approved_by = ?, approved_at = now(), updated_at = now()
       WHERE id = ? AND deleted_at IS NULL`,
      [decision, finalValue, actorId, id]
    )
    return (await this.findById(id))!
  }

  async remove(id: string): Promise<void> {
    const deleted = await rawRows<{ id: string }>(
      'UPDATE land_valuations SET deleted_at = now(), updated_at = now() WHERE id = ? AND deleted_at IS NULL RETURNING id',
      [id]
    )
    if (deleted.length === 0) {
      throw new TanakraException('messages.valuations.not_found', {
        status: 404,
        code: 'E_VALUATION_NOT_FOUND',
      })
    }
  }

  private filterClauses(filters: ValuationFilters) {
    const clauses: string[] = []
    const bindings: unknown[] = []
    if (filters.projectId) {
      clauses.push('v.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.landId) {
      clauses.push('v.land_id = ?')
      bindings.push(filters.landId)
    }
    if (filters.status) {
      clauses.push('v.status = ?')
      bindings.push(filters.status)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push(
        '(l.code ILIKE ? OR l.owner_name ILIKE ? OR p.name ILIKE ? OR v.valuer_name ILIKE ?)'
      )
      bindings.push(term, term, term, term)
    }
    return { clauses, bindings }
  }

  private present(row: ValuationRow): ValuationRecord {
    return {
      id: row.id,
      landId: row.land_id,
      projectId: row.project_id,
      status: row.status,
      method: row.method,
      marketValue: money(row.market_value),
      offerValue: money(row.offer_value),
      approvedValue: row.approved_value === null ? null : money(row.approved_value),
      valuationDate: row.valuation_date ? dateOnly(row.valuation_date) : null,
      valuerName: row.valuer_name,
      notes: row.notes,
      createdBy: row.created_by_id
        ? { id: row.created_by_id, fullName: row.created_by_name ?? 'Pengguna' }
        : null,
      approvedBy: row.approved_by_id
        ? { id: row.approved_by_id, fullName: row.approved_by_name ?? 'Pengguna' }
        : null,
      approvedAt: row.approved_at ? iso(row.approved_at) : null,
      ...landProjectPresent(row),
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
    }
  }
}

export class NegotiationService {
  async list(filters: NegotiationFilters, page: number, limit: number) {
    const { clauses, bindings } = this.filterClauses(filters)
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''
    const count = await rawRows<{ total: string }>(
      `SELECT COUNT(*) AS total FROM land_negotiations n
       INNER JOIN lands l ON l.id = n.land_id AND l.deleted_at IS NULL
       INNER JOIN projects p ON p.id = n.project_id AND p.deleted_at IS NULL
       WHERE n.deleted_at IS NULL ${where}`,
      bindings
    )
    const rows = await rawRows<NegotiationRow>(
      `${NEGOTIATION_SELECT} ${where} ORDER BY n.created_at DESC LIMIT ? OFFSET ?`,
      [...bindings, limit, (page - 1) * limit]
    )
    return paginationResult(
      rows.map((row) => this.present(row)),
      Number(count[0]?.total ?? 0)
    )
  }

  async findById(id: string): Promise<NegotiationRecord | null> {
    const rows = await rawRows<NegotiationRow>(`${NEGOTIATION_SELECT} AND n.id = ? LIMIT 1`, [id])
    return rows.length > 0 ? this.present(rows[0]) : null
  }

  async create(input: NegotiationInput, actorId: string): Promise<NegotiationRecord> {
    const land = await findLandRef(input.landId)
    const negotiatorId = await resolveActiveUser(input.negotiatorId)
    const inserted = await rawRows<{ id: string }>(
      `INSERT INTO land_negotiations (
        land_id, project_id, status, round, offer_amount, counter_amount,
        scheduled_at, negotiator_id, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        land.id,
        land.project_id,
        input.status ?? 'preparing',
        input.round ?? 1,
        input.offerAmount,
        input.counterAmount ?? null,
        input.scheduledAt ?? null,
        negotiatorId,
        input.notes ?? null,
        actorId,
      ]
    )
    return (await this.findById(inserted[0].id))!
  }

  async update(id: string, input: NegotiationUpdateInput): Promise<NegotiationRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.negotiations.not_found', {
        status: 404,
        code: 'E_NEGOTIATION_NOT_FOUND',
      })
    }
    const sets: string[] = []
    const bindings: unknown[] = []
    if (input.status !== undefined) {
      sets.push('status = ?')
      bindings.push(input.status)
    }
    if (input.round !== undefined) {
      sets.push('round = ?')
      bindings.push(input.round)
    }
    if (input.offerAmount !== undefined) {
      sets.push('offer_amount = ?')
      bindings.push(input.offerAmount)
    }
    if (input.counterAmount !== undefined) {
      sets.push('counter_amount = ?')
      bindings.push(input.counterAmount)
    }
    if (input.scheduledAt !== undefined) {
      sets.push('scheduled_at = ?')
      bindings.push(input.scheduledAt)
    }
    if (input.closedAt !== undefined) {
      sets.push('closed_at = ?')
      bindings.push(input.closedAt)
    }
    if (input.negotiatorId !== undefined) {
      sets.push('negotiator_id = ?')
      bindings.push(await resolveActiveUser(input.negotiatorId))
    }
    if (input.notes !== undefined) {
      sets.push('notes = ?')
      bindings.push(input.notes)
    }
    if (sets.length === 0) return existing
    sets.push('updated_at = now()')
    bindings.push(id)
    await rawRows(
      `UPDATE land_negotiations SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      bindings
    )
    return (await this.findById(id))!
  }

  async agree(
    id: string,
    agreedAmount: number,
    closedAt: string | null
  ): Promise<NegotiationRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.negotiations.not_found', {
        status: 404,
        code: 'E_NEGOTIATION_NOT_FOUND',
      })
    }
    await rawRows(
      `UPDATE land_negotiations
       SET status = 'agreed', agreed_amount = ?, closed_at = ?, updated_at = now()
       WHERE id = ? AND deleted_at IS NULL`,
      [agreedAmount, closedAt, id]
    )
    return (await this.findById(id))!
  }

  async remove(id: string): Promise<void> {
    const deleted = await rawRows<{ id: string }>(
      'UPDATE land_negotiations SET deleted_at = now(), updated_at = now() WHERE id = ? AND deleted_at IS NULL RETURNING id',
      [id]
    )
    if (deleted.length === 0) {
      throw new TanakraException('messages.negotiations.not_found', {
        status: 404,
        code: 'E_NEGOTIATION_NOT_FOUND',
      })
    }
  }

  private filterClauses(filters: NegotiationFilters) {
    const clauses: string[] = []
    const bindings: unknown[] = []
    if (filters.projectId) {
      clauses.push('n.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.landId) {
      clauses.push('n.land_id = ?')
      bindings.push(filters.landId)
    }
    if (filters.status) {
      clauses.push('n.status = ?')
      bindings.push(filters.status)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push('(l.code ILIKE ? OR l.owner_name ILIKE ? OR p.name ILIKE ? OR n.notes ILIKE ?)')
      bindings.push(term, term, term, term)
    }
    return { clauses, bindings }
  }

  private present(row: NegotiationRow): NegotiationRecord {
    return {
      id: row.id,
      landId: row.land_id,
      projectId: row.project_id,
      status: row.status,
      round: row.round,
      offerAmount: money(row.offer_amount),
      counterAmount: row.counter_amount === null ? null : money(row.counter_amount),
      agreedAmount: row.agreed_amount === null ? null : money(row.agreed_amount),
      scheduledAt: row.scheduled_at ? dateOnly(row.scheduled_at) : null,
      closedAt: row.closed_at ? dateOnly(row.closed_at) : null,
      negotiator: row.negotiator_id
        ? { id: row.negotiator_id, fullName: row.negotiator_name ?? 'Pengguna' }
        : null,
      notes: row.notes,
      createdBy: row.created_by_id
        ? { id: row.created_by_id, fullName: row.created_by_name ?? 'Pengguna' }
        : null,
      ...landProjectPresent(row),
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
    }
  }
}

export class PaymentService {
  async list(filters: PaymentFilters, page: number, limit: number) {
    const { clauses, bindings } = this.filterClauses(filters)
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''
    const count = await rawRows<{ total: string }>(
      `SELECT COUNT(*) AS total FROM land_payments pay
       INNER JOIN lands l ON l.id = pay.land_id AND l.deleted_at IS NULL
       INNER JOIN projects p ON p.id = pay.project_id AND p.deleted_at IS NULL
       WHERE pay.deleted_at IS NULL ${where}`,
      bindings
    )
    const rows = await rawRows<PaymentRow>(
      `${PAYMENT_SELECT} ${where} ORDER BY pay.created_at DESC LIMIT ? OFFSET ?`,
      [...bindings, limit, (page - 1) * limit]
    )
    return paginationResult(
      rows.map((row) => this.present(row)),
      Number(count[0]?.total ?? 0)
    )
  }

  async findById(id: string): Promise<PaymentRecord | null> {
    const rows = await rawRows<PaymentRow>(`${PAYMENT_SELECT} AND pay.id = ? LIMIT 1`, [id])
    return rows.length > 0 ? this.present(rows[0]) : null
  }

  async create(input: PaymentInput, actorId: string): Promise<PaymentRecord> {
    const land = await findLandRef(input.landId)
    const inserted = await rawRows<{ id: string }>(
      `INSERT INTO land_payments (
        land_id, project_id, status, term, amount, due_date, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        land.id,
        land.project_id,
        input.status ?? 'planned',
        input.term,
        input.amount,
        input.dueDate ?? null,
        input.notes ?? null,
        actorId,
      ]
    )
    return (await this.findById(inserted[0].id))!
  }

  async update(id: string, input: PaymentUpdateInput): Promise<PaymentRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.payments.not_found', {
        status: 404,
        code: 'E_PAYMENT_NOT_FOUND',
      })
    }
    const sets: string[] = []
    const bindings: unknown[] = []
    if (input.status !== undefined) {
      sets.push('status = ?')
      bindings.push(input.status)
    }
    if (input.term !== undefined) {
      sets.push('term = ?')
      bindings.push(input.term)
    }
    if (input.amount !== undefined) {
      sets.push('amount = ?')
      bindings.push(input.amount)
    }
    if (input.dueDate !== undefined) {
      sets.push('due_date = ?')
      bindings.push(input.dueDate)
    }
    if (input.notes !== undefined) {
      sets.push('notes = ?')
      bindings.push(input.notes)
    }
    if (sets.length === 0) return existing
    sets.push('updated_at = now()')
    bindings.push(id)
    await rawRows(
      `UPDATE land_payments SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      bindings
    )
    return (await this.findById(id))!
  }

  async approve(id: string, actorId: string): Promise<PaymentRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.payments.not_found', {
        status: 404,
        code: 'E_PAYMENT_NOT_FOUND',
      })
    }
    await rawRows(
      `UPDATE land_payments
       SET status = 'approved', approved_by = ?, approved_at = now(), updated_at = now()
       WHERE id = ? AND deleted_at IS NULL`,
      [actorId, id]
    )
    return (await this.findById(id))!
  }

  async pay(
    id: string,
    input: {
      paidAt?: string | null
      paymentMethod?: string | null
      referenceNumber?: string | null
    }
  ): Promise<PaymentRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.payments.not_found', {
        status: 404,
        code: 'E_PAYMENT_NOT_FOUND',
      })
    }
    await rawRows(
      `UPDATE land_payments
       SET status = 'paid', paid_at = COALESCE(?, now()), payment_method = ?, reference_number = ?, updated_at = now()
       WHERE id = ? AND deleted_at IS NULL`,
      [input.paidAt ?? null, input.paymentMethod ?? null, input.referenceNumber ?? null, id]
    )
    return (await this.findById(id))!
  }

  async remove(id: string): Promise<void> {
    const deleted = await rawRows<{ id: string }>(
      'UPDATE land_payments SET deleted_at = now(), updated_at = now() WHERE id = ? AND deleted_at IS NULL RETURNING id',
      [id]
    )
    if (deleted.length === 0) {
      throw new TanakraException('messages.payments.not_found', {
        status: 404,
        code: 'E_PAYMENT_NOT_FOUND',
      })
    }
  }

  private filterClauses(filters: PaymentFilters) {
    const clauses: string[] = []
    const bindings: unknown[] = []
    if (filters.projectId) {
      clauses.push('pay.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.landId) {
      clauses.push('pay.land_id = ?')
      bindings.push(filters.landId)
    }
    if (filters.status) {
      clauses.push('pay.status = ?')
      bindings.push(filters.status)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push(
        '(l.code ILIKE ? OR l.owner_name ILIKE ? OR p.name ILIKE ? OR pay.term ILIKE ? OR pay.reference_number ILIKE ?)'
      )
      bindings.push(term, term, term, term, term)
    }
    return { clauses, bindings }
  }

  private present(row: PaymentRow): PaymentRecord {
    return {
      id: row.id,
      landId: row.land_id,
      projectId: row.project_id,
      status: row.status,
      term: row.term,
      amount: money(row.amount),
      dueDate: row.due_date ? dateOnly(row.due_date) : null,
      paidAt: row.paid_at ? iso(row.paid_at) : null,
      paymentMethod: row.payment_method,
      referenceNumber: row.reference_number,
      notes: row.notes,
      createdBy: row.created_by_id
        ? { id: row.created_by_id, fullName: row.created_by_name ?? 'Pengguna' }
        : null,
      approvedBy: row.approved_by_id
        ? { id: row.approved_by_id, fullName: row.approved_by_name ?? 'Pengguna' }
        : null,
      approvedAt: row.approved_at ? iso(row.approved_at) : null,
      ...landProjectPresent(row),
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
    }
  }
}
