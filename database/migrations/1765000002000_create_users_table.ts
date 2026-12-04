import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Pengguna Tanakra. Satu pengguna memiliki tepat satu peran (`role`).
 * Otentikasi memakai sesi berbasis cookie, sehingga tabel access token tidak diperlukan.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('users', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .enu('role', ['admin', 'acquisition_team', 'surveyor', 'legal', 'executive'], {
          useNative: true,
          existingType: true,
          enumName: 'user_role_enum',
        })
        .notNullable()

      table.string('full_name', 160).notNullable()
      table.string('email', 254).notNullable().unique()
      table.string('password', 255).notNullable()
      table.string('job_title', 120).nullable()
      table.string('phone', 32).nullable()

      table
        .enu('preferred_language', ['id', 'en'], {
          useNative: true,
          existingType: true,
          enumName: 'preferred_language_enum',
        })
        .notNullable()
        .defaultTo('id')

      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('last_login_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('deleted_at', { useTz: true }).nullable()

      table.index(['role', 'is_active'], 'idx_users_role_active')
    })
  }

  async down() {
    this.schema.dropTable('users')
  }
}
