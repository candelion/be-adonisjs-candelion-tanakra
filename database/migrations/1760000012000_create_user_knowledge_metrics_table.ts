import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * User Behavior Matrix Aggregation Table (`user_knowledge_metrics`).
 * Updated via AdonisJS Event Listeners whenever a user completes a lesson, quiz, or course.
 * Directly feeds the Recharts Radar Chart (Spider Web) on Public Profiles in EN/ID.
 */
export default class extends BaseSchema {
  protected tableName = 'user_knowledge_metrics'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE')

      table
        .uuid('knowledge_category_id')
        .notNullable()
        .references('id')
        .inTable('knowledge_categories')
        .onDelete('CASCADE')

      // Weighted learning affinity score for this knowledge category
      table.bigInteger('activity_points').notNullable().defaultTo(0)

      // Granular breakdown counters for tooltips & analytics drilldowns
      table.integer('lessons_completed_count').notNullable().defaultTo(0)
      table.integer('quizzes_completed_count').notNullable().defaultTo(0)
      table.integer('courses_completed_count').notNullable().defaultTo(0)

      table.timestamp('last_activity_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['company_id', 'user_id', 'knowledge_category_id'], {
        indexName: 'uq_user_knowledge_metrics_tenant_user_cat',
      })
      table.index(
        ['company_id', 'user_id', 'activity_points'],
        'idx_user_knowledge_metrics_radar_lookup'
      )
      table.index(
        ['company_id', 'knowledge_category_id', 'activity_points'],
        'idx_user_knowledge_metrics_category_top'
      )
    })

    this.schema.raw(`
      ALTER TABLE ${this.tableName}
        ADD CONSTRAINT chk_user_knowledge_metrics_non_negative
        CHECK (
          activity_points >= 0
          AND lessons_completed_count >= 0
          AND quizzes_completed_count >= 0
          AND courses_completed_count >= 0
        )
    `)
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
