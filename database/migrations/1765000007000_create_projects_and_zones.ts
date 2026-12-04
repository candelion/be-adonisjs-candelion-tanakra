import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Master data proyek pembebasan lahan dan zona di dalamnya.
 * Batas spasial zona ditambahkan pada fase WebGIS (butuh PostGIS).
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(`
      DO $$ BEGIN
        CREATE TYPE project_status_enum AS ENUM ('planning', 'ongoing', 'completed', 'cancelled');
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;
    `)

    this.schema.createTable('projects', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table.string('code', 40).notNullable()
      table.string('name', 180).notNullable()
      table.text('description').nullable()
      table.string('province', 80).nullable()
      table.string('regency', 80).nullable()
      table.string('district', 80).nullable()
      table.string('village', 80).nullable()

      table
        .enu('status', ['planning', 'ongoing', 'completed', 'cancelled'], {
          useNative: true,
          existingType: true,
          enumName: 'project_status_enum',
        })
        .notNullable()
        .defaultTo('planning')

      table.date('start_date').nullable()
      table.date('end_date').nullable()
      table.decimal('budget', 18, 2).nullable()
      table.uuid('created_by').nullable().references('id').inTable('users').onDelete('SET NULL')

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('deleted_at', { useTz: true }).nullable()

      table.index(['status', 'deleted_at'], 'idx_projects_status_active')
      table.index(['created_by'], 'idx_projects_created_by')
    })

    // Kode hanya unik di antara proyek yang belum dihapus, sehingga kode lama
    // dapat dipakai kembali setelah proyek diarsipkan.
    this.schema.raw(
      'CREATE UNIQUE INDEX uq_projects_code_active ON projects (code) WHERE deleted_at IS NULL'
    )

    this.schema.createTable('zones', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table
        .uuid('project_id')
        .notNullable()
        .references('id')
        .inTable('projects')
        .onDelete('CASCADE')
      table.string('code', 40).notNullable()
      table.string('name', 160).notNullable()
      table.text('description').nullable()
      table.decimal('target_area_hectares', 12, 2).nullable()
      table.boolean('is_active').notNullable().defaultTo(true)

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('deleted_at', { useTz: true }).nullable()

      table.index(['project_id', 'is_active'], 'idx_zones_project_active')
    })

    this.schema.raw(
      'CREATE UNIQUE INDEX uq_zones_project_code_active ON zones (project_id, code) WHERE deleted_at IS NULL'
    )
  }

  async down() {
    this.schema.dropTable('zones')
    this.schema.dropTable('projects')
    this.schema.raw('DROP TYPE IF EXISTS project_status_enum')
  }
}
