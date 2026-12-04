import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Tipe ENUM PostgreSQL yang dipakai bersama oleh beberapa tabel.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE preferred_language_enum AS ENUM ('id', 'en');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE user_role_enum AS ENUM (
          'admin',
          'acquisition_team',
          'surveyor',
          'legal',
          'executive'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE notification_type_enum AS ENUM (
          'ews_alert',
          'issue_assigned',
          'instruction_received',
          'document_expiry',
          'system'
        );
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `)
  }

  async down() {
    this.schema.raw('DROP TYPE IF EXISTS notification_type_enum')
    this.schema.raw('DROP TYPE IF EXISTS user_role_enum')
    this.schema.raw('DROP TYPE IF EXISTS preferred_language_enum')
  }
}
