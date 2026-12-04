import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    tableName = 'subscription_plans';
    async up() {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table.string('code', 64).notNullable().unique();
            table.string('name_en', 120).notNullable();
            table.string('name_id', 120).notNullable();
            table.text('description_en').nullable();
            table.text('description_id').nullable();
            table.bigInteger('price_idr').notNullable().defaultTo(0);
            table.bigInteger('price_usd_cents').notNullable().defaultTo(0);
            table.integer('billing_cycle_days').notNullable().defaultTo(30);
            table.bigInteger('max_video_seconds').notNullable();
            table.bigInteger('max_storage_bytes').notNullable();
            table.integer('max_users').nullable();
            table.jsonb('features').notNullable().defaultTo('{}');
            table.boolean('is_active').notNullable().defaultTo(true);
            table.boolean('is_public').notNullable().defaultTo(true);
            table.integer('sort_order').notNullable().defaultTo(0);
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.index(['is_active', 'is_public', 'sort_order'], 'idx_subscription_plans_catalog');
        });
        this.schema.raw(`
      ALTER TABLE ${this.tableName}
        ADD CONSTRAINT chk_subscription_plans_positive_quotas
        CHECK (
          price_idr >= 0
          AND price_usd_cents >= 0
          AND billing_cycle_days > 0
          AND max_video_seconds > 0
          AND max_storage_bytes > 0
          AND (max_users IS NULL OR max_users > 0)
        )
    `);
    }
    async down() {
        this.schema.dropTable(this.tableName);
    }
}
//# sourceMappingURL=1760000001000_create_subscription_plans_table.js.map