import { randomUUID } from 'node:crypto'
import drive from '@adonisjs/drive/services/main'
import db from '@adonisjs/lucid/services/db'
import TanakraException from '#exceptions/tanakra_exception'
import { decryptDocument, encryptDocument } from '#services/document_encryption_service'

export const DOCUMENT_CATEGORIES = [
  'ownership',
  'certificate',
  'tax',
  'survey',
  'legal',
  'negotiation',
  'payment',
  'other',
] as const

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number]

export interface DocumentFilters {
  landId?: string | null
  projectId?: string | null
  category?: DocumentCategory | null
  search?: string | null
}

export interface DocumentCreateInput {
  landId: string
  category: DocumentCategory
  title: string
  documentNumber?: string | null
  issuer?: string | null
  issuedAt?: string | null
  fileName: string
  mimeType: string
  uploadedBy?: string | null
}

export interface DocumentUpdateInput {
  category?: DocumentCategory
  title?: string
  documentNumber?: string | null
  issuer?: string | null
  issuedAt?: string | null
}

export interface DocumentRecord {
  id: string
  landId: string
  projectId: string
  category: DocumentCategory
  title: string
  documentNumber: string | null
  issuer: string | null
  issuedAt: string | null
  fileName: string
  mimeType: string
  sizeBytes: number
  project: { id: string; code: string; name: string }
  land: { id: string; code: string }
  uploader: { id: string; fullName: string } | null
  createdAt: string
  updatedAt: string
}

interface DocumentRow {
  id: string
  land_id: string
  project_id: string
  category: DocumentCategory
  title: string
  document_number: string | null
  issuer: string | null
  issued_at: string | Date | null
  file_name: string
  mime_type: string
  size_bytes: string | number
  project_code: string
  project_name: string
  land_code: string
  uploader_id: string | null
  uploader_name: string | null
  created_at: Date | string
  updated_at: Date | string
}

interface DocumentInternalRow extends DocumentRow {
  checksum_sha256: string
  storage_key: string
  encryption_iv: string
  encryption_tag: string
}

const BASE_SELECT = `
  SELECT
    d.id,
    d.land_id,
    d.project_id,
    d.category,
    d.title,
    d.document_number,
    d.issuer,
    d.issued_at,
    d.file_name,
    d.mime_type,
    d.size_bytes,
    p.code AS project_code,
    p.name AS project_name,
    l.code AS land_code,
    u.id AS uploader_id,
    u.full_name AS uploader_name,
    d.created_at,
    d.updated_at
  FROM documents d
  INNER JOIN lands l ON l.id = d.land_id AND l.deleted_at IS NULL
  INNER JOIN projects p ON p.id = d.project_id AND p.deleted_at IS NULL
  LEFT JOIN users u ON u.id = d.uploaded_by
  WHERE d.deleted_at IS NULL
`

function iso(value: Date | string): string {
  return new Date(value).toISOString()
}

function dateOnly(value: Date | string): string {
  if (typeof value === 'string') return value.slice(0, 10)
  return value.toISOString().slice(0, 10)
}

/**
 * Dokumen bidang tanah: metadata, enkripsi berkas, dan unduhan teraudit.
 *
 * Berkas dienkripsi sebelum ditulis ke disk/objek storage dan hanya didekripsi
 * di backend saat pengguna berhak mengunduhnya. Kunci storage tidak pernah
 * keluar melalui API.
 */
export default class DocumentService {
  async list(filters: DocumentFilters, page: number, limit: number) {
    const { clauses, bindings } = this.filterClauses(filters)
    const where = clauses.length > 0 ? `AND ${clauses.join(' AND ')}` : ''
    const offset = (page - 1) * limit

    const countRows = await this.raw<{ total: string }>(
      `
        SELECT COUNT(*) AS total
        FROM documents d
        INNER JOIN lands l ON l.id = d.land_id AND l.deleted_at IS NULL
        INNER JOIN projects p ON p.id = d.project_id AND p.deleted_at IS NULL
        WHERE d.deleted_at IS NULL
        ${where}
      `,
      bindings
    )

    const rows = await this.raw<DocumentRow>(
      `
        ${BASE_SELECT}
        ${where}
        ORDER BY d.created_at DESC
        LIMIT ? OFFSET ?
      `,
      [...bindings, limit, offset]
    )

    return {
      rows: rows.map((row) => this.present(row)),
      total: Number(countRows[0]?.total ?? 0),
    }
  }

  async findById(id: string): Promise<DocumentRecord | null> {
    const rows = await this.raw<DocumentRow>(`${BASE_SELECT} AND d.id = ? LIMIT 1`, [id])
    return rows.length > 0 ? this.present(rows[0]) : null
  }

  async create(input: DocumentCreateInput, file: Buffer): Promise<DocumentRecord> {
    const landRows = await this.raw<{ id: string; project_id: string }>(
      'SELECT id, project_id FROM lands WHERE id = ? AND deleted_at IS NULL LIMIT 1',
      [input.landId]
    )
    if (landRows.length === 0) {
      throw new TanakraException('messages.lands.not_found', {
        status: 404,
        code: 'E_LAND_NOT_FOUND',
      })
    }

    const land = landRows[0]
    const encrypted = encryptDocument(file)
    const storageKey = `tanakra/documents/${land.id}/${randomUUID()}.enc`

    await drive.use().put(storageKey, encrypted.ciphertext)

    try {
      const inserted = await this.raw<{ id: string }>(
        `
          INSERT INTO documents (
            land_id, project_id, category, title, document_number, issuer, issued_at,
            file_name, mime_type, size_bytes, checksum_sha256, storage_key,
            encryption_iv, encryption_tag, uploaded_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          RETURNING id
        `,
        [
          land.id,
          land.project_id,
          input.category,
          input.title,
          input.documentNumber ?? null,
          input.issuer ?? null,
          input.issuedAt ?? null,
          input.fileName,
          input.mimeType,
          file.length,
          encrypted.checksumSha256,
          storageKey,
          encrypted.iv,
          encrypted.tag,
          input.uploadedBy ?? null,
        ]
      )

      const created = await this.findById(inserted[0].id)
      if (!created) {
        throw new TanakraException('messages.documents.not_found', {
          status: 500,
          code: 'E_DOCUMENT_CREATE_FAILED',
        })
      }
      return created
    } catch (error) {
      await drive
        .use()
        .delete(storageKey)
        .catch(() => {})
      throw error
    }
  }

  async update(id: string, input: DocumentUpdateInput): Promise<DocumentRecord> {
    const existing = await this.findById(id)
    if (!existing) {
      throw new TanakraException('messages.documents.not_found', {
        status: 404,
        code: 'E_DOCUMENT_NOT_FOUND',
      })
    }

    const sets: string[] = []
    const bindings: unknown[] = []

    if (input.category !== undefined) {
      sets.push('category = ?')
      bindings.push(input.category)
    }
    if (input.title !== undefined) {
      sets.push('title = ?')
      bindings.push(input.title)
    }
    if (input.documentNumber !== undefined) {
      sets.push('document_number = ?')
      bindings.push(input.documentNumber)
    }
    if (input.issuer !== undefined) {
      sets.push('issuer = ?')
      bindings.push(input.issuer)
    }
    if (input.issuedAt !== undefined) {
      sets.push('issued_at = ?')
      bindings.push(input.issuedAt)
    }

    if (sets.length === 0) return existing

    sets.push('updated_at = now()')
    bindings.push(id)

    await this.raw(
      `UPDATE documents SET ${sets.join(', ')} WHERE id = ? AND deleted_at IS NULL`,
      bindings
    )

    const updated = await this.findById(id)
    if (!updated) {
      throw new TanakraException('messages.documents.not_found', {
        status: 404,
        code: 'E_DOCUMENT_NOT_FOUND',
      })
    }
    return updated
  }

  async remove(id: string): Promise<void> {
    const result = await this.raw<{ id: string }>(
      `
        UPDATE documents
        SET deleted_at = now(), updated_at = now()
        WHERE id = ? AND deleted_at IS NULL
        RETURNING id
      `,
      [id]
    )

    if (result.length === 0) {
      throw new TanakraException('messages.documents.not_found', {
        status: 404,
        code: 'E_DOCUMENT_NOT_FOUND',
      })
    }
  }

  async download(id: string): Promise<{ document: DocumentRecord; bytes: Buffer }> {
    const rows = await this.raw<DocumentInternalRow>(
      `
        SELECT
          d.id,
          d.land_id,
          d.project_id,
          d.category,
          d.title,
          d.document_number,
          d.issuer,
          d.issued_at,
          d.file_name,
          d.mime_type,
          d.size_bytes,
          d.checksum_sha256,
          d.storage_key,
          d.encryption_iv,
          d.encryption_tag,
          p.code AS project_code,
          p.name AS project_name,
          l.code AS land_code,
          u.id AS uploader_id,
          u.full_name AS uploader_name,
          d.created_at,
          d.updated_at
        FROM documents d
        INNER JOIN lands l ON l.id = d.land_id AND l.deleted_at IS NULL
        INNER JOIN projects p ON p.id = d.project_id AND p.deleted_at IS NULL
        LEFT JOIN users u ON u.id = d.uploaded_by
        WHERE d.deleted_at IS NULL AND d.id = ?
        LIMIT 1
      `,
      [id]
    )

    const row = rows[0]
    if (!row) {
      throw new TanakraException('messages.documents.not_found', {
        status: 404,
        code: 'E_DOCUMENT_NOT_FOUND',
      })
    }

    let ciphertext: Uint8Array
    try {
      ciphertext = await drive.use().getBytes(row.storage_key)
    } catch {
      throw new TanakraException('messages.documents.file_missing', {
        status: 410,
        code: 'E_DOCUMENT_FILE_MISSING',
      })
    }

    const bytes = decryptDocument(
      Buffer.from(ciphertext),
      row.encryption_iv,
      row.encryption_tag,
      row.checksum_sha256
    )

    return { document: this.present(row), bytes }
  }

  private filterClauses(filters: DocumentFilters) {
    const clauses: string[] = []
    const bindings: unknown[] = []

    if (filters.landId) {
      clauses.push('d.land_id = ?')
      bindings.push(filters.landId)
    }
    if (filters.projectId) {
      clauses.push('d.project_id = ?')
      bindings.push(filters.projectId)
    }
    if (filters.category) {
      clauses.push('d.category = ?')
      bindings.push(filters.category)
    }
    if (filters.search) {
      const term = `%${filters.search}%`
      clauses.push(
        '(d.title ILIKE ? OR d.document_number ILIKE ? OR d.file_name ILIKE ? OR l.code ILIKE ?)'
      )
      bindings.push(term, term, term, term)
    }

    return { clauses, bindings }
  }

  private present(row: DocumentRow): DocumentRecord {
    return {
      id: row.id,
      landId: row.land_id,
      projectId: row.project_id,
      category: row.category,
      title: row.title,
      documentNumber: row.document_number,
      issuer: row.issuer,
      issuedAt: row.issued_at ? dateOnly(row.issued_at) : null,
      fileName: row.file_name,
      mimeType: row.mime_type,
      sizeBytes: Number(row.size_bytes),
      project: {
        id: row.project_id,
        code: row.project_code,
        name: row.project_name,
      },
      land: {
        id: row.land_id,
        code: row.land_code,
      },
      uploader: row.uploader_id
        ? { id: row.uploader_id, fullName: row.uploader_name ?? 'Pengguna' }
        : null,
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
    }
  }

  private async raw<T>(sql: string, bindings: unknown[] = []): Promise<T[]> {
    const result = await db.rawQuery<{ rows: T[] }>(sql, bindings)
    return result.rows
  }
}
