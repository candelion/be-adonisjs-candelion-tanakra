import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Dokumen pendukung bidang tanah.
 *
 * Berkas asli tidak pernah disimpan di database. Isinya dienkripsi AES-256-GCM
 * sebelum diunggah ke penyimpanan objek privat; database hanya menyimpan
 * metadata, kunci penyimpanan, IV, tag autentikasi, dan checksum.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE document_category_enum AS ENUM (
          'ownership',
          'certificate',
          'tax',
          'survey',
          'legal',
          'negotiation',
          'payment',
          'other'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `)

    this.schema.raw(`
      CREATE TABLE documents (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        land_id uuid NOT NULL REFERENCES lands (id) ON DELETE CASCADE,
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
        category document_category_enum NOT NULL,
        title varchar(180) NOT NULL,
        document_number varchar(120) NULL,
        issuer varchar(180) NULL,
        issued_at date NULL,
        file_name varchar(255) NOT NULL,
        mime_type varchar(100) NOT NULL,
        size_bytes bigint NOT NULL CHECK (size_bytes > 0),
        checksum_sha256 char(64) NOT NULL,
        storage_key varchar(255) NOT NULL,
        encryption_iv varchar(32) NOT NULL,
        encryption_tag varchar(32) NOT NULL,
        uploaded_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL
      );
    `)

    this.schema.raw('CREATE UNIQUE INDEX uq_documents_storage_key ON documents (storage_key)')
    this.schema.raw('CREATE INDEX idx_documents_land_active ON documents (land_id, deleted_at)')
    this.schema.raw(
      'CREATE INDEX idx_documents_project_active ON documents (project_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_documents_category_active ON documents (category, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_documents_created_at ON documents (created_at DESC) WHERE deleted_at IS NULL'
    )
  }

  async down() {
    this.schema.raw('DROP TABLE IF EXISTS documents')
    this.schema.raw('DROP TYPE IF EXISTS document_category_enum')
  }
}
