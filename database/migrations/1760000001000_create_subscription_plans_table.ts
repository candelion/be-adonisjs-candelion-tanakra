import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Global SaaS subscription plans managed by Platform Super Admin.
 * Example: Enterprise Plan Rp 10.000.000/month = 5,000 video minutes (300,000 sec) + 500 GB R2 storage.
 */
export default class extends BaseSchema {
  protected tableName = 'subscription_plans'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table.string('code', 64).notNullable().unique()
      table.string('name_en', 120).notNullable()
      table.string('name_id', 120).notNullable()
      table.text('description_en').nullable()
      table.text('description_id').nullable()

      // Pricing (minor/whole units stored as BIGINT to avoid floating-point drift)
      table.bigInteger('price_idr').notNullable().defaultTo(0)
      table.bigInteger('price_usd_cents').notNullable().defaultTo(0)
      table.integer('billing_cycle_days').notNullable().defaultTo(30)

      // Hard quota allowances
      // Video duration stored in seconds (e.g., 5,000 min = 300,000 sec)
      table.bigInteger('max_video_seconds').notNullable()
      // Cloudflare R2 storage stored in bytes (e.g., 500 GB = 536,870,912,000 bytes)
      table.bigInteger('max_storage_bytes').notNullable()
      // Optional seat cap (NULL = unlimited seats)
      table.integer('max_users').nullable()

      // Plan capabilities & marketing bullets (multilingual JSONB)
      table.jsonb('features').notNullable().defaultTo('{}')

      table.boolean('is_active').notNullable().defaultTo(true)
      table.boolean('is_public').notNullable().defaultTo(true)
      table.integer('sort_order').notNullable().defaultTo(0)

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['is_active', 'is_public', 'sort_order'], 'idx_subscription_plans_catalog')
    })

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
    `)
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
