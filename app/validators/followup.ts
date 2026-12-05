import vine from '@vinejs/vine'
import {
  ISSUE_CATEGORIES,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
  INSTRUCTION_PRIORITIES,
  INSTRUCTION_STATUSES,
} from '#services/followup_service'
import { USER_ROLES } from '../types/tanakra.js'

const uuid = vine
  .string()
  .trim()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
const date = vine
  .date({ formats: ['YYYY-MM-DD'] })
  .nullable()
  .optional()

export const createIssueValidator = vine.compile(
  vine.object({
    projectId: uuid,
    landId: uuid.nullable().optional(),
    category: vine.enum(ISSUE_CATEGORIES).optional(),
    severity: vine.enum(ISSUE_SEVERITIES).optional(),
    status: vine.enum(ISSUE_STATUSES).optional(),
    title: vine.string().trim().minLength(3).maxLength(180),
    description: vine.string().trim().maxLength(10_000).nullable().optional(),
    assignedTo: uuid.nullable().optional(),
  })
)

export const updateIssueValidator = vine.compile(
  vine.object({
    category: vine.enum(ISSUE_CATEGORIES).optional(),
    severity: vine.enum(ISSUE_SEVERITIES).optional(),
    status: vine.enum(ISSUE_STATUSES).optional(),
    title: vine.string().trim().minLength(3).maxLength(180).optional(),
    description: vine.string().trim().maxLength(10_000).nullable().optional(),
    resolution: vine.string().trim().maxLength(10_000).nullable().optional(),
    assignedTo: uuid.nullable().optional(),
  })
)

export const createInstructionValidator = vine.compile(
  vine.object({
    projectId: uuid.nullable().optional(),
    recipientRole: vine.enum(USER_ROLES),
    priority: vine.enum(INSTRUCTION_PRIORITIES).optional(),
    title: vine.string().trim().minLength(3).maxLength(180),
    body: vine.string().trim().maxLength(10_000).nullable().optional(),
    dueDate: date,
  })
)

export const updateInstructionValidator = vine.compile(
  vine.object({
    recipientRole: vine.enum(USER_ROLES).optional(),
    priority: vine.enum(INSTRUCTION_PRIORITIES).optional(),
    title: vine.string().trim().minLength(3).maxLength(180).optional(),
    body: vine.string().trim().maxLength(10_000).nullable().optional(),
    dueDate: date,
    status: vine.enum(INSTRUCTION_STATUSES).optional(),
  })
)
