import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Kunjungan survei lapangan untuk sebuah bidang tanah.
 * Satu bidang dapat memiliki beberapa survei (perencanaan, pengukuran ulang, dan
 * seterusnya); hasil ukur disimpan terpisah dari luas geometri peta.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE survey_status_enum AS ENUM (
          'planned',
          'in_progress',
          'completed',
          'cancelled'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE survey_method_enum AS ENUM (
          'gps',
          'total_station',
          'drone',
          'manual',
          'other'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `)

    this.schema.raw(`
      CREATE TABLE land_surveys (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        land_id uuid NOT NULL REFERENCES lands (id) ON DELETE CASCADE,
        project_id uuid NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
        status survey_status_enum NOT NULL DEFAULT 'planned',
        method survey_method_enum NOT NULL DEFAULT 'gps',
        scheduled_at date NULL,
        completed_at date NULL,
        lead_surveyor_id uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        measured_area_m2 numeric(14, 2) NULL CHECK (measured_area_m2 IS NULL OR measured_area_m2 >= 0),
        findings text NULL,
        notes text NULL,
        created_by uuid NULL REFERENCES users (id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz NULL
      );
    `)

    this.schema.raw(
      'CREATE INDEX idx_land_surveys_land_active ON land_surveys (land_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_surveys_project_active ON land_surveys (project_id, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_surveys_status_active ON land_surveys (status, deleted_at)'
    )
    this.schema.raw(
      'CREATE INDEX idx_land_surveys_surveyor_active ON land_surveys (lead_surveyor_id, deleted_at)'
    )
    this.schema.raw('CREATE INDEX idx_land_surveys_scheduled ON land_surveys (scheduled_at)')
  }

  async down() {
    this.schema.raw('DROP TABLE IF EXISTS land_surveys')
    this.schema.raw('DROP TYPE IF EXISTS survey_method_enum')
    this.schema.raw('DROP TYPE IF EXISTS survey_status_enum')
  }
}
