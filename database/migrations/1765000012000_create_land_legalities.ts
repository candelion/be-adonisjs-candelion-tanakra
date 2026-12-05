import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Profil legalitas BPN satu bidang tanah (satu baris per bidang).
 * Dipisahkan dari tabel lands agar data sertifikat dapat diperbarui tanpa
 * menyentuh geometri dan riwayat pemetaan.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE certificate_type_enum AS ENUM (
          'shm',
          'shgb',
          'hgu',
          'hgb',
          'hak_pakai',
          'girik',
          'letter_c',
          'other'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE bpn_status_enum AS ENUM (
          'not_registered',
          'application',
          'measurement',
          'verification',
          'certificate_issued',
          'rejected'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `)

    this.schema.raw(`
      CREATE TABLE land_legalities (
        land_id uuid PRIMARY KEY REFERENCES lands (id) ON DELETE CASCADE,
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
        certificate_type certificate_type_enum NULL,
        certificate_number varchar(120) NULL,
        certificate_date date NULL,
        land_book_number varchar(120) NULL,
        registered_area_m2 numeric(14, 2) NULL CHECK (
          registered_area_m2 IS NULL OR registered_area_m2 >= 0
        ),
        certificate_owner_name varchar(180) NULL,
        bpn_status bpn_status_enum NOT NULL DEFAULT 'not_registered',
        bpn_notes text NULL,
        created_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        updated_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `)

    this.schema.raw('CREATE INDEX idx_land_legalities_project ON land_legalities (project_id)')
    this.schema.raw('CREATE INDEX idx_land_legalities_bpn_status ON land_legalities (bpn_status)')
  }

  async down() {
    this.schema.raw('DROP TABLE IF EXISTS land_legalities')
    this.schema.raw('DROP TYPE IF EXISTS bpn_status_enum')
    this.schema.raw('DROP TYPE IF EXISTS certificate_type_enum')
  }
}
