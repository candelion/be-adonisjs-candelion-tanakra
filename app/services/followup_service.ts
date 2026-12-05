import TanakraException from '#exceptions/tanakra_exception'
import { dateOnly, iso, rawRows } from '#services/compensation_service'
import type { UserRole } from '../types/tanakra.js'

export const ISSUE_CATEGORIES = [
  'boundary',
  'ownership',
  'legal',
  'social',
  'environment',
  'other',
] as const
export type IssueCategory = (typeof ISSUE_CATEGORIES)[number]

export const ISSUE_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const
export type IssueSeverity = (typeof ISSUE_SEVERITIES)[number]

export const ISSUE_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const
export type IssueStatus = (typeof ISSUE_STATUSES)[number]

export const INSTRUCTION_PRIORITIES = ['normal', 'high', 'urgent'] as const
export type InstructionPriority = (typeof INSTRUCTION_PRIORITIES)[number]

export const INSTRUCTION_STATUSES = ['open', 'acknowledged', 'completed'] as const
export type InstructionStatus = (typeof INSTRUCTION_STATUSES)[number]

export interface IssueFilters {
  projectId?: string | null
  landId?: string | null
  status?: IssueStatus | null
  severity?: IssueSeverity | null
  search?: string | null
}

export interface IssueInput {
  projectId: string
  landId?: string | null
  category?: IssueCategory
  severity?: IssueSeverity
  status?: IssueStatus
  title: string
  description?: string | null
  assignedTo?: string | null
}

export interface IssueUpdateInput {
  category?: IssueCategory
  severity?: IssueSeverity
  status?: IssueStatus
  title?: string
  description?: string | null
  resolution?: string | null
  assignedTo?: string | null
}

export interface IssueRecord {
  id: string
  projectId: string
  landId: string | null
  category: IssueCategory
  severity: IssueSeverity
  status: IssueStatus
  title: string
  description: string | null
  resolution: string | null
  assignedTo: { id: string; fullName: string } | null
  reportedBy: { id: string; fullName: string } | null
  resolvedAt: string | null
  land: { id: string; code: string } | null
  project: { id: string; code: string; name: string }
  createdAt: string
  updatedAt: string
}

export interface InstructionFilters {
  projectId?: string | null
  status?: InstructionStatus | null
  priority?: InstructionPriority | null
  search?: string | null
}

export interface InstructionInput {
  projectId?: string | null
  recipientRole: UserRole
  priority?: InstructionPriority
  title: string
  body?: string | null
  dueDate?: string | null
}

export interface InstructionUpdateInput {
  recipientRole?: UserRole
  priority?: InstructionPriority
  title?: string
  body?: string | null
  dueDate?: string | null
  status?: InstructionStatus
}

export interface InstructionRecord {
  id: string
  projectId: string | null
  recipientRole: UserRole
  priority: InstructionPriority
  status: InstructionStatus
  title: string
  body: string | null
  dueDate: string | null
  createdBy: { id: string; fullName: string } | null
  acknowledgedAt: string | null
  completedAt: string | null
  project: { id: string; code: string; name: string } | null
  createdAt: string
  updatedAt: string
}

interface IssueRow {
  id: string
  project_id: string
  land_id: string | null
  category: IssueCategory
  severity: IssueSeverity
  status: IssueStatus
  title: string
  description: string | null
  resolution: string | null
  assigned_to_id: string | null
  assigned_to_name: string | null
  reported_by_id: string | null
  reported_by_name: string | null
  resolved_at: Date | string | null
  land_code: string | null
  project_code: string
  project_name: string
  created_at: Date | string
  updated_at: Date | string
}

interface InstructionRow {
  id: string
  project_id: string | null
  recipient_role: UserRole
  priority: InstructionPriority
  status: InstructionStatus
  title: string
  body: string | null
  due_date: string | Date | null
  created_by_id: string | null
  created_by_name: string | null
  acknowledged_at: Date | string | null
  completed_at: Date | string | null
  project_code: string | null
  project_name: string | null
  created_at: Date | string
  updated_at: Date | string
}

const ISSUE_SELECT = `
  SELECT
    i.id, i.project_id, i.land_id, i.category, i.severity, i.status, i.title,
    i.description, i.resolution, i.resolved_at,
    i.assigned_to AS assigned_to_id, ua.full_name AS assigned_to_name,
    i.reported_by AS reported_by_id, ur.full_name AS reported_by_name,
    l.code AS land_code,
    p.code AS project_code, p.name AS project_name,
    i.created_at, i.updated_at
  FROM land_issues i
  INNER JOIN projects p ON p.id = i.project_id AND p.deleted_at IS NULL
  LEFT JOIN lands l ON l.id = i.land_id AND l.deleted_at IS NULL
  LEFT JOIN users ua ON ua.id = i.assigned_to
  LEFT JOIN users ur ON ur.id = i.reported_by
  WHERE i.deleted_at IS NULL
`

const INSTRUCTION_SELECT = `
  SELECT
    ins.id, ins.project_id, ins.recipient_role, ins.priority, ins.status, ins.title,
    ins.body, ins.due_date, ins.acknowledged_at, ins.completed_at,
    ins.created_by AS created_by_id, uc.full_name AS created_by_name,
    p.code AS project_code, p.name AS project_name,
    ins.created_at, ins.updated_at
  FROM instructions ins
  LEFT JOIN projects p ON p.id = ins.project_id AND p.deleted_at IS NULL
  LEFT JOIN users uc ON uc.id = ins.created_by
  WHERE ins.deleted_at IS NULL
`

async function resolveActiveUser(id?: string | null): Promise<string | null> {
  if (!id) return null
  const rows = await rawRows<{ id: string }>(
    'SELECT id FROM users WHERE id = ? AND is_active = true AND deleted_at IS NULL LIMIT 1',
    [id]
  )
  if (rows.length === 0) {
    throw new TanakraException('messages.followups.user_not_found', {
      status: 422,
      code: 'E_FOLLOWUP_USER_NOT_FOUND',
    })
  }
  return rows[0].id
}

async function findProject(id: string): Promise<{ id: string }> {
  const rows = await rawRows<{ id: string }>(
    'SELECT id FROM projects WHERE id = ? AND deleted_at IS NULL LIMIT 1',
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

export class IssueService {
  async list(filters: IssueFilters, page: number, limit: number) {
    const clauses: string[] = []
    const bindings: unknown[] = []
    if (filters.projectId) {
      clauses.push('i.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.landId) {
      clauses.push('i.land_id = ?')
      bindings.push(filters.landId)
    }
    if (filters.status) {
      clauses.push('i.status = ?')
      bindings.push(filters.status)
    }
    if (filters.severity) {
      clauses.push('i.severity = ?')
      bindings.push(filters.severity)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push('(i.title ILIKE ? OR i.description ILIKE ? OR l.code ILIKE ? OR p.name ILIKE ?)')
      bindings.push(term, term, term, term)
    }
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''

    const count = await rawRows<{ total: string }>(
      `SELECT COUNT(*) AS total FROM land_issues i
       INNER JOIN projects p ON p.id = i.project_id AND p.deleted_at IS NULL
       LEFT JOIN lands l ON l.id = i.land_id AND l.deleted_at IS NULL
       WHERE i.deleted_at IS NULL ${where}`,
      bindings
    )
    const rows = await rawRows<IssueRow>(
      `${ISSUE_SELECT} ${where} ORDER BY i.created_at DESC LIMIT ? OFFSET ?`,
      [...bindings, limit, (page - 1) * limit]
    )
    return { rows: rows.map((row) => this.present(row)), total: Number(count[0]?.total ?? 0) }
  }

  async findById(id: string): Promise<IssueRecord | null> {
    const rows = await rawRows<IssueRow>(`${ISSUE_SELECT} AND i.id = ? LIMIT 1`, [id])
    return rows.length > 0 ? this.present(rows[0]) : null
  }

  async create(input: IssueInput, actorId: string): Promise<IssueRecord> {
    let projectId = input.projectId
    if (input.landId) {
      const land = await rawRows<{ project_id: string }>(
        'SELECT project_id FROM lands WHERE id = ? AND deleted_at IS NULL LIMIT 1',
        [input.landId]
      )
      if (land.length === 0) {
        throw new TanakraException('messages.lands.not_found', {
          status: 404,
          code: 'E_LAND_NOT_FOUND',
        })
      }
      projectId = land[0].project_id
    }
    await findProject(projectId)
    const assignedTo = await resolveActiveUser(input.assignedTo)

    const inserted = await rawRows<{ id: string }>(
      `INSERT INTO land_issues (
        project_id, land_id, category, severity, status, title, description,
        assigned_to, reported_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        projectId,
        input.landId ?? null,
        input.category ?? 'other',
        input.severity ?? 'medium',
        input.status ?? 'open',
        input.title,
        input.description ?? null,
        assignedTo,
        actorId,
      ]
    )
    return (await this.findById(inserted[0].id))!
  }

  async update(id: string, input: IssueUpdateInput): Promise<IssueRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.issues.not_found', {
        status: 404,
        code: 'E_ISSUE_NOT_FOUND',
      })
    }
    const sets: string[] = []
    const bindings: unknown[] = []
    if (input.category !== undefined) {
      sets.push('category = ?')
      bindings.push(input.category)
    }
    if (input.severity !== undefined) {
      sets.push('severity = ?')
      bindings.push(input.severity)
    }
    if (input.status !== undefined) {
      sets.push('status = ?')
      bindings.push(input.status)
      if (input.status === 'resolved' || input.status === 'closed') {
        sets.push('resolved_at = COALESCE(resolved_at, now())')
      }
    }
    if (input.title !== undefined) {
      sets.push('title = ?')
      bindings.push(input.title)
    }
    if (input.description !== undefined) {
      sets.push('description = ?')
      bindings.push(input.description)
    }
    if (input.resolution !== undefined) {
      sets.push('resolution = ?')
      bindings.push(input.resolution)
    }
    if (input.assignedTo !== undefined) {
      sets.push('assigned_to = ?')
      bindings.push(await resolveActiveUser(input.assignedTo))
    }
    if (sets.length === 0) return existing
    sets.push('updated_at = now()')
    bindings.push(id)
    await rawRows(
      `UPDATE land_issues SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      bindings
    )
    return (await this.findById(id))!
  }

  async remove(id: string): Promise<void> {
    const deleted = await rawRows<{ id: string }>(
      'UPDATE land_issues SET deleted_at = now(), updated_at = now() WHERE id = ? AND deleted_at IS NULL RETURNING id',
      [id]
    )
    if (deleted.length === 0) {
      throw new TanakraException('messages.issues.not_found', {
        status: 404,
        code: 'E_ISSUE_NOT_FOUND',
      })
    }
  }

  private present(row: IssueRow): IssueRecord {
    return {
      id: row.id,
      projectId: row.project_id,
      landId: row.land_id,
      category: row.category,
      severity: row.severity,
      status: row.status,
      title: row.title,
      description: row.description,
      resolution: row.resolution,
      assignedTo: row.assigned_to_id
        ? { id: row.assigned_to_id, fullName: row.assigned_to_name ?? 'Pengguna' }
        : null,
      reportedBy: row.reported_by_id
        ? { id: row.reported_by_id, fullName: row.reported_by_name ?? 'Pengguna' }
        : null,
      resolvedAt: row.resolved_at ? iso(row.resolved_at) : null,
      land: row.land_id ? { id: row.land_id, code: row.land_code ?? '' } : null,
      project: { id: row.project_id, code: row.project_code, name: row.project_name },
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
    }
  }
}

export class InstructionService {
  async list(
    filters: InstructionFilters,
    viewer: { id: string; role: UserRole },
    page: number,
    limit: number
  ) {
    const clauses: string[] = []
    const bindings: unknown[] = []

    if (viewer.role !== 'admin') {
      clauses.push('(ins.recipient_role = ? OR ins.created_by = ?)')
      bindings.push(viewer.role, viewer.id)
    }
    if (filters.projectId) {
      clauses.push('ins.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.status) {
      clauses.push('ins.status = ?')
      bindings.push(filters.status)
    }
    if (filters.priority) {
      clauses.push('ins.priority = ?')
      bindings.push(filters.priority)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push('(ins.title ILIKE ? OR ins.body ILIKE ?)')
      bindings.push(term, term)
    }
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''

    const count = await rawRows<{ total: string }>(
      `SELECT COUNT(*) AS total FROM instructions ins
       LEFT JOIN projects p ON p.id = ins.project_id AND p.deleted_at IS NULL
       WHERE ins.deleted_at IS NULL ${where}`,
      bindings
    )
    const rows = await rawRows<InstructionRow>(
      `${INSTRUCTION_SELECT} ${where} ORDER BY ins.created_at DESC LIMIT ? OFFSET ?`,
      [...bindings, limit, (page - 1) * limit]
    )
    return { rows: rows.map((row) => this.present(row)), total: Number(count[0]?.total ?? 0) }
  }

  async findById(id: string): Promise<InstructionRecord | null> {
    const rows = await rawRows<InstructionRow>(`${INSTRUCTION_SELECT} AND ins.id = ? LIMIT 1`, [id])
    return rows.length > 0 ? this.present(rows[0]) : null
  }

  async create(input: InstructionInput, actorId: string): Promise<InstructionRecord> {
    if (input.projectId) await findProject(input.projectId)
    const inserted = await rawRows<{ id: string }>(
      `INSERT INTO instructions (
        project_id, recipient_role, priority, title, body, due_date, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        input.projectId ?? null,
        input.recipientRole,
        input.priority ?? 'normal',
        input.title,
        input.body ?? null,
        input.dueDate ?? null,
        actorId,
      ]
    )
    return (await this.findById(inserted[0].id))!
  }

  async update(id: string, input: InstructionUpdateInput): Promise<InstructionRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.instructions.not_found', {
        status: 404,
        code: 'E_INSTRUCTION_NOT_FOUND',
      })
    }
    const sets: string[] = []
    const bindings: unknown[] = []
    if (input.recipientRole !== undefined) {
      sets.push('recipient_role = ?')
      bindings.push(input.recipientRole)
    }
    if (input.priority !== undefined) {
      sets.push('priority = ?')
      bindings.push(input.priority)
    }
    if (input.title !== undefined) {
      sets.push('title = ?')
      bindings.push(input.title)
    }
    if (input.body !== undefined) {
      sets.push('body = ?')
      bindings.push(input.body)
    }
    if (input.dueDate !== undefined) {
      sets.push('due_date = ?')
      bindings.push(input.dueDate)
    }
    if (input.status !== undefined) {
      sets.push('status = ?')
      bindings.push(input.status)
    }
    if (sets.length === 0) return existing
    sets.push('updated_at = now()')
    bindings.push(id)
    await rawRows(
      `UPDATE instructions SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      bindings
    )
    return (await this.findById(id))!
  }

  async acknowledge(
    id: string,
    viewer: { id: string; role: UserRole }
  ): Promise<InstructionRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.instructions.not_found', {
        status: 404,
        code: 'E_INSTRUCTION_NOT_FOUND',
      })
    }
    if (viewer.role !== 'admin' && existing.recipientRole !== viewer.role) {
      throw new TanakraException('messages.instructions.forbidden', {
        status: 403,
        code: 'E_INSTRUCTION_FORBIDDEN',
      })
    }
    await rawRows(
      `UPDATE instructions
       SET status = CASE WHEN status = 'open' THEN 'acknowledged' ELSE status END,
           acknowledged_at = COALESCE(acknowledged_at, now()), updated_at = now()
       WHERE id = ? AND deleted_at IS NULL`,
      [id]
    )
    return (await this.findById(id))!
  }

  async complete(id: string, viewer: { id: string; role: UserRole }): Promise<InstructionRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.instructions.not_found', {
        status: 404,
        code: 'E_INSTRUCTION_NOT_FOUND',
      })
    }
    if (viewer.role !== 'admin' && existing.recipientRole !== viewer.role) {
      throw new TanakraException('messages.instructions.forbidden', {
        status: 403,
        code: 'E_INSTRUCTION_FORBIDDEN',
      })
    }
    await rawRows(
      `UPDATE instructions
       SET status = 'completed', completed_at = COALESCE(completed_at, now()), updated_at = now()
       WHERE id = ? AND deleted_at IS NULL`,
      [id]
    )
    return (await this.findById(id))!
  }

  async remove(id: string): Promise<void> {
    const deleted = await rawRows<{ id: string }>(
      'UPDATE instructions SET deleted_at = now(), updated_at = now() WHERE id = ? AND deleted_at IS NULL RETURNING id',
      [id]
    )
    if (deleted.length === 0) {
      throw new TanakraException('messages.instructions.not_found', {
        status: 404,
        code: 'E_INSTRUCTION_NOT_FOUND',
      })
    }
  }

  private present(row: InstructionRow): InstructionRecord {
    return {
      id: row.id,
      projectId: row.project_id,
      recipientRole: row.recipient_role,
      priority: row.priority,
      status: row.status,
      title: row.title,
      body: row.body,
      dueDate: row.due_date ? dateOnly(row.due_date) : null,
      createdBy: row.created_by_id
        ? { id: row.created_by_id, fullName: row.created_by_name ?? 'Pengguna' }
        : null,
      acknowledgedAt: row.acknowledged_at ? iso(row.acknowledged_at) : null,
      completedAt: row.completed_at ? iso(row.completed_at) : null,
      project:
        row.project_id && row.project_code
          ? { id: row.project_id, code: row.project_code, name: row.project_name ?? '' }
          : null,
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
    }
  }
}
