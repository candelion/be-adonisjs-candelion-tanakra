import { readFile } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import AuditService from '#services/audit_service'
import DocumentService, {
  DOCUMENT_CATEGORIES,
  type DocumentCategory,
  type DocumentFilters,
} from '#services/document_service'
import TanakraException from '#exceptions/tanakra_exception'
import { optionalQuery, parsePagination } from '#services/query_utils'
import { createDocumentValidator, updateDocumentValidator } from '#validators/document'

const MAX_FILE_SIZE = '50mb'
const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png']

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

function resolveMime(file: { extname?: string; type?: string; subtype?: string }): string | null {
  const extension = file.extname?.toLowerCase()
  const expected = extension ? MIME_BY_EXTENSION[extension] : undefined
  if (!expected) return null

  if (file.type && file.subtype) {
    const detected = `${file.type}/${file.subtype}`.toLowerCase()
    if (detected !== expected) return null
  }

  return expected
}

function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop()?.trim()
  return (base && base.length > 0 ? base : 'dokumen').slice(0, 255)
}

function contentDisposition(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_')
  let encoded: string
  try {
    encoded = encodeURIComponent(fileName)
  } catch {
    encoded = encodeURIComponent(fallback)
  }
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`
}

function dateOnly(value: { toISODate: () => string | null } | null | undefined): string | null {
  if (!value) return null
  return value.toISODate()
}

/**
 * Dokumen bidang tanah. Berkas diunggah sebagai multipart, dienkripsi di
 * backend, lalu disimpan pada disk privat (R2 di produksi).
 */
export default class DocumentsController {
  private documents = new DocumentService()
  private audit = new AuditService()

  /**
   * GET /api/v1/documents?landId=&projectId=&category=&search=&page=&limit=
   */
  async index({ request }: HttpContext) {
    const { page, limit } = parsePagination(request, { defaultLimit: 20, maxLimit: 100 })
    const category = optionalQuery(request, 'category')

    if (category && !DOCUMENT_CATEGORIES.includes(category as DocumentCategory)) {
      throw new TanakraException('messages.documents.invalid_category', {
        status: 422,
        code: 'E_INVALID_DOCUMENT_CATEGORY',
      })
    }

    const filters: DocumentFilters = {
      landId: optionalQuery(request, 'landId'),
      projectId: optionalQuery(request, 'projectId'),
      category: category as DocumentCategory | null,
      search: optionalQuery(request, 'search'),
    }

    const result = await this.documents.list(filters, page, limit)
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
   * GET /api/v1/documents/:id
   */
  async show({ params }: HttpContext) {
    const document = await this.documents.findById(params.id)
    if (!document) {
      throw new TanakraException('messages.documents.not_found', {
        status: 404,
        code: 'E_DOCUMENT_NOT_FOUND',
      })
    }

    return { success: true, data: document }
  }

  /**
   * POST /api/v1/documents (multipart/form-data)
   */
  async store(ctx: HttpContext) {
    const { request, response, i18n, auth } = ctx

    const payload = await request.validateUsing(createDocumentValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const file = request.file('file', {
      size: MAX_FILE_SIZE,
      extnames: ALLOWED_EXTENSIONS,
    })

    if (!file) {
      throw new TanakraException('messages.documents.file_required', {
        status: 422,
        code: 'E_DOCUMENT_FILE_REQUIRED',
      })
    }

    if (!file.isValid) {
      throw new TanakraException('messages.documents.invalid_file', {
        status: 422,
        code: 'E_DOCUMENT_INVALID_FILE',
        params: { reason: file.errors[0]?.message ?? 'berkas tidak lolos validasi' },
      })
    }

    const mimeType = resolveMime(file)
    if (!mimeType) {
      throw new TanakraException('messages.documents.unsupported_type', {
        status: 422,
        code: 'E_DOCUMENT_UNSUPPORTED_TYPE',
      })
    }

    if (!file.tmpPath) {
      throw new TanakraException('messages.documents.invalid_file', {
        status: 422,
        code: 'E_DOCUMENT_INVALID_FILE',
        params: { reason: 'berkas tidak dapat dibaca' },
      })
    }

    const bytes = await readFile(file.tmpPath)
    const document = await this.documents.create(
      {
        landId: payload.landId,
        category: payload.category,
        title: payload.title,
        documentNumber: payload.documentNumber ?? null,
        issuer: payload.issuer ?? null,
        issuedAt: dateOnly(payload.issuedAt),
        fileName: safeFileName(file.clientName),
        mimeType,
        uploadedBy: auth.getUserOrFail().id,
      },
      bytes
    )

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'document.created',
      module: 'documents',
      referenceType: 'document',
      referenceId: document.id,
      description: `Mengunggah dokumen ${document.title} untuk bidang ${document.land.code}.`,
      metadata: {
        landId: document.landId,
        projectId: document.projectId,
        category: document.category,
        fileName: document.fileName,
        sizeBytes: document.sizeBytes,
      },
    })

    response.status(201)
    return {
      success: true,
      message: i18n.t('messages.documents.created'),
      data: document,
    }
  }

  /**
   * PATCH /api/v1/documents/:id
   */
  async update(ctx: HttpContext) {
    const { params, request, i18n, auth } = ctx
    const payload = await request.validateUsing(updateDocumentValidator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const document = await this.documents.update(params.id, {
      category: payload.category,
      title: payload.title,
      documentNumber: payload.documentNumber,
      issuer: payload.issuer,
      issuedAt: payload.issuedAt === undefined ? undefined : dateOnly(payload.issuedAt),
    })

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'document.updated',
      module: 'documents',
      referenceType: 'document',
      referenceId: document.id,
      description: `Memperbarui dokumen ${document.title} pada bidang ${document.land.code}.`,
      metadata: {
        landId: document.landId,
        projectId: document.projectId,
        fields: Object.keys(payload),
      },
    })

    return {
      success: true,
      message: i18n.t('messages.documents.updated'),
      data: document,
    }
  }

  /**
   * GET /api/v1/documents/:id/download
   *
   * Berkas didekripsi di backend, lalu dikirim sebagai unduhan. Setiap unduhan
   * dicatat di audit log.
   */
  async download(ctx: HttpContext) {
    const { params, response, auth } = ctx
    const { document, bytes } = await this.documents.download(params.id)

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'document.downloaded',
      module: 'documents',
      referenceType: 'document',
      referenceId: document.id,
      description: `Mengunduh dokumen ${document.title} (${document.fileName}) untuk bidang ${document.land.code}.`,
      metadata: {
        landId: document.landId,
        projectId: document.projectId,
        category: document.category,
        fileName: document.fileName,
        sizeBytes: document.sizeBytes,
      },
    })

    response.header('Content-Type', document.mimeType)
    response.header('Content-Length', String(bytes.length))
    response.header('Content-Disposition', contentDisposition(document.fileName))
    response.header('Cache-Control', 'private, no-store')
    response.header('X-Content-Type-Options', 'nosniff')
    return response.send(bytes)
  }

  /**
   * DELETE /api/v1/documents/:id
   */
  async destroy(ctx: HttpContext) {
    const { params, i18n, auth } = ctx
    const document = await this.documents.findById(params.id)
    if (!document) {
      throw new TanakraException('messages.documents.not_found', {
        status: 404,
        code: 'E_DOCUMENT_NOT_FOUND',
      })
    }

    await this.documents.remove(document.id)

    await this.audit.record({
      ctx,
      actor: auth.getUserOrFail(),
      action: 'document.deleted',
      module: 'documents',
      referenceType: 'document',
      referenceId: document.id,
      description: `Menghapus dokumen ${document.title} dari bidang ${document.land.code}.`,
      metadata: {
        landId: document.landId,
        projectId: document.projectId,
        category: document.category,
        fileName: document.fileName,
      },
    })

    return {
      success: true,
      message: i18n.t('messages.documents.deleted'),
    }
  }
}
