import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Notifikasi dalam aplikasi (misalnya peringatan EWS, penugasan PIC, instruksi pimpinan).
 * Disajikan langsung ke browser lewat SSE dan didukung penyimpanan Redis Pub/Sub.
 */
export default class extends BaseSchema {
  protected tableName = 'notifications'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE')

      table.uuid('actor_user_id').nullable().references('id').inTable('users').onDelete('SET NULL')

      table
        .enu(
          'type',
          ['ews_alert', 'issue_assigned', 'instruction_received', 'document_expiry', 'system'],
          {
            useNative: true,
            existingType: true,
            enumName: 'notification_type_enum',
          }
        )
        .notNullable()

      table.jsonb('title_i18n').notNullable()
      table.jsonb('body_i18n').notNullable()
      table.string('action_url', 512).nullable()
      table.string('reference_type', 64).nullable()
      table.uuid('reference_id').nullable()
      table.jsonb('metadata').notNullable().defaultTo('{}')

      table.timestamp('read_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['user_id', 'created_at'], 'idx_notifications_user_inbox')
      table.index(['user_id', 'read_at'], 'idx_notifications_user_unread')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
