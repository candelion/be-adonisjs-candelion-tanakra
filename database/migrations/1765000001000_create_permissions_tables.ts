import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Katalog hak akses (`permissions`) dan peta peran ke hak akses (`role_permissions`).
 * Satu baris `permissions` = satu pasangan (module, action).
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('permissions', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table.string('module', 64).notNullable()
      table.string('action', 32).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['module', 'action'], 'uq_permissions_module_action')
    })

    this.schema.createTable('role_permissions', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table
        .enu('role', ['admin', 'acquisition_team', 'surveyor', 'legal', 'executive'], {
          useNative: true,
          existingType: true,
          enumName: 'user_role_enum',
        })
        .notNullable()
      table
        .uuid('permission_id')
        .notNullable()
        .references('id')
        .inTable('permissions')
        .onDelete('CASCADE')
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['role', 'permission_id'], 'uq_role_permissions_role_permission')
    })
  }

  async down() {
    this.schema.dropTable('role_permissions')
    this.schema.dropTable('permissions')
  }
}
