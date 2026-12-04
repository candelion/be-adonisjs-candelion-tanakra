import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    tableName = 'companies';
    async up() {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('subscription_plan_id')
                .notNullable()
                .references('id')
                .inTable('subscription_plans')
                .onDelete('RESTRICT');
            table.string('name', 160).notNullable();
            table.string('slug', 120).notNullable().unique();
            table.string('logo_r2_key', 512).nullable();
            table.string('primary_domain', 255).nullable().unique();
            table
                .enu('default_language', ['en', 'id'], {
                useNative: true,
                existingType: true,
                enumName: 'preferred_language_enum',
            })
                .notNullable()
                .defaultTo('en');
            table.boolean('auto_publish_courses').notNullable().defaultTo(false);
            table
                .enu('billing_status', ['trial', 'active', 'past_due', 'suspended', 'cancelled'], {
                useNative: true,
                enumName: 'billing_status_enum',
            })
                .notNullable()
                .defaultTo('trial');
            table.timestamp('subscription_starts_at', { useTz: true }).nullable();
            table.timestamp('subscription_ends_at', { useTz: true }).nullable();
            table.bigInteger('max_video_seconds').notNullable();
            table.bigInteger('used_video_seconds').notNullable().defaultTo(0);
            table.bigInteger('max_storage_bytes').notNullable();
            table.bigInteger('used_storage_bytes').notNullable().defaultTo(0);
            table.jsonb('certificate_template_config').notNullable().defaultTo('{}');
            table.boolean('is_active').notNullable().defaultTo(true);
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('deleted_at', { useTz: true }).nullable();
            table.index(['billing_status', 'is_active'], 'idx_companies_billing_active');
            table.index(['subscription_plan_id'], 'idx_companies_plan_id');
        });
        this.schema.raw(`
      ALTER TABLE ${this.tableName}
        ADD CONSTRAINT chk_companies_non_negative_quotas
        CHECK (
          max_video_seconds >= 0
          AND used_video_seconds >= 0
          AND max_storage_bytes >= 0
          AND used_storage_bytes >= 0
        )
    `);
    }
    async down() {
        this.schema.dropTable(this.tableName);
        this.schema.raw('DROP TYPE IF EXISTS billing_status_enum');
    }
}
//# sourceMappingURL=1760000002000_create_companies_table.js.map