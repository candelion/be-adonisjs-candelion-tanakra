import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Bidang tanah yang menjadi objek pembebasan lahan.
 *
 * Geometri disimpan sebagai MultiPolygon WGS84 (EPSG:4326) agar dapat dihitung
 * luasnya dan diperiksa tumpang tindihnya oleh PostGIS. Luas disimpan dalam
 * meter persegi dan selalu dihitung ulang dari geometri saat data ditulis.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE land_status_enum AS ENUM (
          'draft',
          'surveyed',
          'verified',
          'negotiating',
          'acquired',
          'rejected'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `)

    this.schema.raw(`
      CREATE TABLE lands (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
        zone_id uuid NULL REFERENCES zones (id) ON DELETE SET NULL,
        code varchar(60) NOT NULL,
        owner_name varchar(180) NULL,
        address text NULL,
        status land_status_enum NOT NULL DEFAULT 'draft',
        area_m2 numeric(14, 2) NOT NULL,
        geometry geometry(MultiPolygon, 4326) NOT NULL,
        notes text NULL,
        created_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL
      );
    `)

    // Kode bidang unik di dalam satu proyek, tetapi boleh dipakai lagi setelah
    // bidang dihapus (arsip lunak).
    this.schema.raw(`
      CREATE UNIQUE INDEX uq_lands_project_code_active
        ON lands (project_id, code)
        WHERE deleted_at IS NULL;
    `)

    this.schema.raw('CREATE INDEX idx_lands_project_active ON lands (project_id, deleted_at)')
    this.schema.raw('CREATE INDEX idx_lands_zone_active ON lands (zone_id, deleted_at)')
    this.schema.raw('CREATE INDEX idx_lands_status_active ON lands (status, deleted_at)')
    this.schema.raw('CREATE INDEX idx_lands_geometry_gist ON lands USING GIST (geometry)')
  }

  async down() {
    this.schema.raw('DROP TABLE IF EXISTS lands')
    this.schema.raw('DROP TYPE IF EXISTS land_status_enum')
  }
}
