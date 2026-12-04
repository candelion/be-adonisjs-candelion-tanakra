import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    async up() {
        this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE preferred_language_enum AS ENUM ('en', 'id');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `);
    }
    async down() {
        this.schema.raw('DROP TYPE IF EXISTS preferred_language_enum');
    }
}
//# sourceMappingURL=1760000000000_create_core_enums.js.map