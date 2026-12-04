import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Dynamic per-company Knowledge Taxonomy ("Jenis Ilmu / Kategori").
 * Bilingual labels (`name_en`, `name_id`) power course catalog filtering
 * and the User Behavior Matrix Radar Chart in the user's selected locale.
 */
export default class extends BaseSchema {
  protected tableName = 'knowledge_categories'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table.string('slug', 100).notNullable()
      table.string('name_en', 120).notNullable()
      table.string('name_id', 120).notNullable()
      table.text('description_en').nullable()
      table.text('description_id').nullable()

      // UI theming for badges & Recharts Radar Chart axes
      table.string('color_hex', 20).notNullable().defaultTo('#3B82F6')
      table.string('icon_name', 64).nullable()
      table.integer('sort_order').notNullable().defaultTo(0)
      table.boolean('is_active').notNullable().defaultTo(true)

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['company_id', 'slug'], {
        indexName: 'uq_knowledge_categories_company_slug',
      })
      table.index(['company_id', 'is_active', 'sort_order'], 'idx_knowledge_categories_company')
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
