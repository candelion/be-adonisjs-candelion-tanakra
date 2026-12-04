import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    tableName = 'subscription_invoices';
    async up() {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table
                .uuid('subscription_plan_id')
                .notNullable()
                .references('id')
                .inTable('subscription_plans')
                .onDelete('RESTRICT');
            table.string('invoice_number', 64).notNullable().unique();
            table.string('currency', 3).notNullable().defaultTo('IDR');
            table.bigInteger('amount').notNullable();
            table
                .enu('status', ['pending', 'paid', 'failed', 'refunded'], {
                useNative: true,
                enumName: 'subscription_invoice_status_enum',
            })
                .notNullable()
                .defaultTo('pending');
            table.string('payment_gateway', 50).nullable();
            table.string('external_reference_id', 160).nullable().unique();
            table.string('payment_url', 512).nullable();
            table.timestamp('period_starts_at', { useTz: true }).notNullable();
            table.timestamp('period_ends_at', { useTz: true }).notNullable();
            table.timestamp('paid_at', { useTz: true }).nullable();
            table.jsonb('metadata').notNullable().defaultTo('{}');
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.index(['company_id', 'created_at'], 'idx_subscription_invoices_company_created');
            table.index(['company_id', 'status'], 'idx_subscription_invoices_company_status');
        });
        this.schema.raw(`
      ALTER TABLE ${this.tableName}
        ADD CONSTRAINT chk_subscription_invoices_valid_period
        CHECK (amount >= 0 AND period_ends_at > period_starts_at)
    `);
    }
    async down() {
        this.schema.dropTable(this.tableName);
        this.schema.raw('DROP TYPE IF EXISTS subscription_invoice_status_enum');
    }
}
//# sourceMappingURL=1760000003000_create_subscription_invoices_table.js.map