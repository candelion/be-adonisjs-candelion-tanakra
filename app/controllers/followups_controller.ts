import type { HttpContext } from '@adonisjs/core/http'
import AuditService from '#services/audit_service'
import {
  InstructionService,
  IssueService,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
  INSTRUCTION_PRIORITIES,
  INSTRUCTION_STATUSES,
  type IssueSeverity,
  type IssueStatus,
  type InstructionPriority,
  type InstructionStatus,
} from '#services/followup_service'
import TanakraException from '#exceptions/tanakra_exception'
import { optionalQuery, parsePagination } from '#services/query_utils'
import {
  createInstructionValidator,
  createIssueValidator,
  updateInstructionValidator,
  updateIssueValidator,
} from '#validators/followup'

function isoDate(value: { toISODate: () => string | null } | null | undefined): string | null {
  if (!value) return null
  return value.toISODate()
}

function enumQuery<T extends string>(value: string | null, allowed: readonly T[], code: string) {
  if (value && !allowed.includes(value as T)) {
    throw new TanakraException('messages.followups.invalid_filter', {
      status: 422,
      code,
    })
  }
  return value as T | null
}

/**
 * Permasalahan lapangan dan instruksi pimpinan.
 */
export default class FollowupsController {
  private issues = new IssueService()
  private instructions = new InstructionService()
  private audit = new AuditService()

  async issuesIndex({ request }: HttpContext) {
    const { page, limit } = parsePagination(request)
    const status = enumQuery(
      optionalQuery(request, 'status'),
      ISSUE_STATUSES,
      'E_INVALID_ISSUE_STATUS'
    )
    const severity = enumQuery(
      optionalQuery(request, 'severity'),
      ISSUE_SEVERITIES,
      'E_INVALID_ISSUE_SEVERITY'
    )
    const result = await this.issues.list(
      {
        projectId: optionalQuery(request, 'projectId'),
        landId: optionalQuery(request, 'landId'),
        status: status as IssueStatus | null,
        severity: severity as IssueSeverity | null,
        search: optionalQuery(request, 'search'),
      },
      page,
      limit
    )
    return this.indexResponse(result.rows, result.total, page, limit)
  }

  async issuesShow({ params }: HttpContext) {
    const record = await this.issues.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.issues.not_found', {
        status: 404,
        code: 'E_ISSUE_NOT_FOUND',
      })
    }
    return { success: true, data: record }
  }

  async issuesStore(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createIssueValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.issues.create(
      {
        projectId: payload.projectId,
        landId: payload.landId ?? null,
        category: payload.category,
        severity: payload.severity,
        status: payload.status,
        title: payload.title,
        description: payload.description ?? null,
        assignedTo: payload.assignedTo ?? null,
      },
      auth.getUserOrFail().id
    )
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'issue.created',
      module: 'issues',
      referenceType: 'issue',
      referenceId: record.id,
      description: `Mencatat permasalahan "${record.title}" pada proyek ${record.project.code}.`,
      metadata: {
        projectId: record.projectId,
        landId: record.landId,
        severity: record.severity,
      },
    })
    response.status(201)
    return { success: true, message: i18n.t('messages.issues.created'), data: record }
  }

  async issuesUpdate(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(updateIssueValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.issues.update(params.id, {
      category: payload.category,
      severity: payload.severity,
      status: payload.status,
      title: payload.title,
      description: payload.description,
      resolution: payload.resolution,
      assignedTo: payload.assignedTo,
    })
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'issue.updated',
      module: 'issues',
      referenceType: 'issue',
      referenceId: record.id,
      description: `Memperbarui permasalahan "${record.title}".`,
      metadata: {
        projectId: record.projectId,
        landId: record.landId,
        fields: Object.keys(payload),
      },
    })
    return { success: true, message: i18n.t('messages.issues.updated'), data: record }
  }

  async issuesDestroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const record = await this.issues.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.issues.not_found', {
        status: 404,
        code: 'E_ISSUE_NOT_FOUND',
      })
    }
    await this.issues.remove(record.id)
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'issue.deleted',
      module: 'issues',
      referenceType: 'issue',
      referenceId: record.id,
      description: `Menghapus permasalahan "${record.title}".`,
      metadata: { projectId: record.projectId, landId: record.landId },
    })
    return { success: true, message: i18n.t('messages.issues.deleted') }
  }

  async instructionsIndex({ request, auth }: HttpContext) {
    const { page, limit } = parsePagination(request)
    const user = auth.getUserOrFail()
    const status = enumQuery(
      optionalQuery(request, 'status'),
      INSTRUCTION_STATUSES,
      'E_INVALID_INSTRUCTION_STATUS'
    )
    const priority = enumQuery(
      optionalQuery(request, 'priority'),
      INSTRUCTION_PRIORITIES,
      'E_INVALID_INSTRUCTION_PRIORITY'
    )
    const result = await this.instructions.list(
      {
        projectId: optionalQuery(request, 'projectId'),
        status: status as InstructionStatus | null,
        priority: priority as InstructionPriority | null,
        search: optionalQuery(request, 'search'),
      },
      { id: user.id, role: user.role },
      page,
      limit
    )
    return this.indexResponse(result.rows, result.total, page, limit)
  }

  async instructionsShow({ params }: HttpContext) {
    const record = await this.instructions.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.instructions.not_found', {
        status: 404,
        code: 'E_INSTRUCTION_NOT_FOUND',
      })
    }
    return { success: true, data: record }
  }

  async instructionsStore(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx
    const payload = await request.validateUsing(createInstructionValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.instructions.create(
      {
        projectId: payload.projectId ?? null,
        recipientRole: payload.recipientRole,
        priority: payload.priority,
        title: payload.title,
        body: payload.body ?? null,
        dueDate: isoDate(payload.dueDate),
      },
      auth.getUserOrFail().id
    )
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'instruction.created',
      module: 'instructions',
      referenceType: 'instruction',
      referenceId: record.id,
      description: `Membuat instruksi "${record.title}" untuk peran ${record.recipientRole}.`,
      metadata: {
        projectId: record.projectId,
        recipientRole: record.recipientRole,
        priority: record.priority,
      },
    })
    response.status(201)
    return { success: true, message: i18n.t('messages.instructions.created'), data: record }
  }

  async instructionsUpdate(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(updateInstructionValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })
    const record = await this.instructions.update(params.id, {
      recipientRole: payload.recipientRole,
      priority: payload.priority,
      title: payload.title,
      body: payload.body,
      dueDate: payload.dueDate === undefined ? undefined : isoDate(payload.dueDate),
      status: payload.status,
    })
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'instruction.updated',
      module: 'instructions',
      referenceType: 'instruction',
      referenceId: record.id,
      description: `Memperbarui instruksi "${record.title}".`,
      metadata: { projectId: record.projectId, fields: Object.keys(payload) },
    })
    return { success: true, message: i18n.t('messages.instructions.updated'), data: record }
  }

  async instructionsAcknowledge(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const user = auth.getUserOrFail()
    const record = await this.instructions.acknowledge(params.id, { id: user.id, role: user.role })
    await this.audit.record({
      ctx,
      actor: user,
      action: 'instruction.acknowledged',
      module: 'instructions',
      referenceType: 'instruction',
      referenceId: record.id,
      description: `Menerima instruksi "${record.title}".`,
      metadata: { projectId: record.projectId, recipientRole: record.recipientRole },
    })
    return { success: true, message: i18n.t('messages.instructions.acknowledged'), data: record }
  }

  async instructionsComplete(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const user = auth.getUserOrFail()
    const record = await this.instructions.complete(params.id, { id: user.id, role: user.role })
    await this.audit.record({
      ctx,
      actor: user,
      action: 'instruction.completed',
      module: 'instructions',
      referenceType: 'instruction',
      referenceId: record.id,
      description: `Menyelesaikan instruksi "${record.title}".`,
      metadata: { projectId: record.projectId, recipientRole: record.recipientRole },
    })
    return { success: true, message: i18n.t('messages.instructions.completed'), data: record }
  }

  async instructionsDestroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const record = await this.instructions.findById(params.id)
    if (!record) {
      throw new TanakraException('messages.instructions.not_found', {
        status: 404,
        code: 'E_INSTRUCTION_NOT_FOUND',
      })
    }
    await this.instructions.remove(record.id)
    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'instruction.deleted',
      module: 'instructions',
      referenceType: 'instruction',
      referenceId: record.id,
      description: `Menghapus instruksi "${record.title}".`,
      metadata: { projectId: record.projectId },
    })
    return { success: true, message: i18n.t('messages.instructions.deleted') }
  }

  private indexResponse(rows: unknown[], total: number, page: number, limit: number) {
    return {
      success: true,
      meta: {
        total,
        perPage: limit,
        currentPage: page,
        lastPage: Math.max(1, Math.ceil(total / limit)),
        firstPage: 1,
      },
      data: rows,
    }
  }
}
