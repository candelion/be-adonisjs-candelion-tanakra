import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Jejak audit tindakan penting. Baris tidak diubah atau dihapus lewat aplikasi;
 * hanya ditambah oleh `AuditService` dan dibaca Administrator.
 */
export default class extends BaseSchema {
  protected tableName = 'audit_logs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table.uuid('actor_user_id').nullable().references('id').inTable('users').onDelete('SET NULL')
      table.string('actor_role', 32).nullable()
      table.string('action', 64).notNullable()
      table.string('module', 64).notNullable()
      table.string('reference_type', 64).nullable()
      table.uuid('reference_id').nullable()
      table.text('description').nullable()
      table.jsonb('metadata').notNullable().defaultTo('{}')
      table.specificType('ip_address', 'inet').nullable()
      table.text('user_agent').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['created_at'], 'idx_audit_logs_created_at')
      table.index(['actor_user_id', 'created_at'], 'idx_audit_logs_actor')
      table.index(['module', 'action', 'created_at'], 'idx_audit_logs_module_action')
      table.index(['reference_type', 'reference_id'], 'idx_audit_logs_reference')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
