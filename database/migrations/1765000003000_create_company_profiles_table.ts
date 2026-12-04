import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Profil satu-satunya perusahaan pemilik aplikasi.
 * CHECK pada `id` menjamin tabel hanya boleh berisi satu baris.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('company_profiles', (table) => {
      table.integer('id').primary().defaultTo(1)
      table.string('name', 160).notNullable()
      table.string('legal_name', 255).nullable()
      table.text('address').nullable()
      table.string('phone', 32).nullable()
      table.string('email', 254).nullable()
      table.string('website', 255).nullable()
      table.string('logo_key', 512).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
    })

    this.schema.raw(
      'ALTER TABLE company_profiles ADD CONSTRAINT chk_company_profiles_single_row CHECK (id = 1)'
    )
  }

  async down() {
    this.schema.dropTable('company_profiles')
  }
}
