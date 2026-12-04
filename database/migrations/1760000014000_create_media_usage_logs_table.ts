import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Immutable Quota & Media Accounting Ledger (`media_usage_logs`).
 * Records every Cloudflare Stream video duration deduction/refund (seconds)
 * and Cloudflare R2 object upload/deletion (bytes) per company.
 *
 * Uses `idempotency_key` (UNIQUE) so retried Cloudflare Stream Webhooks
 * never double-deduct a company's video quota.
 */
export default class extends BaseSchema {
  protected tableName = 'media_usage_logs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table.uuid('actor_user_id').nullable().references('id').inTable('users').onDelete('SET NULL')

      table
        .enu('media_provider', ['cloudflare_stream', 'cloudflare_r2'], {
          useNative: true,
          enumName: 'media_provider_enum',
        })
        .notNullable()

      table
        .enu('operation', ['consume', 'release'], {
          useNative: true,
          enumName: 'quota_operation_enum',
        })
        .notNullable()

      // Signed delta (+ for consume, - for release)
      table.bigInteger('video_seconds_delta').notNullable().defaultTo(0)
      table.bigInteger('storage_bytes_delta').notNullable().defaultTo(0)

      // External asset identifier (Cloudflare Stream UID or R2 object key)
      table.string('asset_reference', 512).notNullable()

      // Idempotency guard (e.g., `cf_stream:ready:<video_uid>`)
      table.string('idempotency_key', 255).notNullable().unique()

      table.jsonb('metadata').notNullable().defaultTo('{}')
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['company_id', 'media_provider', 'created_at'], 'idx_media_usage_logs_company')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
    this.schema.raw('DROP TYPE IF EXISTS quota_operation_enum')
    this.schema.raw('DROP TYPE IF EXISTS media_provider_enum')
  }
}
