import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Shared PostgreSQL ENUM types referenced across multiple tables.
 * Keeping shared enums in the initial migration guarantees clean
 * creation and teardown during `migration:run` and `migration:rollback`.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE preferred_language_enum AS ENUM ('en', 'id');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `)
  }

  async down() {
    this.schema.raw('DROP TYPE IF EXISTS preferred_language_enum')
  }
}
