import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Smart E-Certificates issued when:
 * 1. `course.has_certificate = true`
 * 2. Learner completes 100% of lessons (video >= 90% & PDF 100%)
 * 3. Average quiz score >= `course.passing_grade`
 *
 * Includes a globally unique `verification_code` UUID for QR-code verification
 * and the generated PDF reference stored in Cloudflare R2.
 */
export default class extends BaseSchema {
  protected tableName = 'certificates'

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

      table.uuid('course_id').notNullable().references('id').inTable('courses').onDelete('CASCADE')

      // Public QR verification identifier (UUID v4)
      table
        .uuid('verification_code')
        .notNullable()
        .unique()
        .defaultTo(this.raw('gen_random_uuid()'))

      // Human-readable serial number (e.g., VEX-2026-000142)
      table.string('certificate_number', 64).notNullable().unique()

      // Generated PDF E-Certificate stored in Cloudflare R2
      table.string('r2_pdf_key', 512).notNullable()
      table.string('pdf_url', 1024).notNullable()
      table.bigInteger('file_size_bytes').notNullable().defaultTo(0)

      table.decimal('final_quiz_average', 5, 2).notNullable().defaultTo(100)

      // Language used to render the PDF certificate (`en` or `id`)
      table
        .enu('issued_language', ['en', 'id'], {
          useNative: true,
          existingType: true,
          enumName: 'preferred_language_enum',
        })
        .notNullable()
        .defaultTo('en')

      // Immutable snapshots so historical certificates remain truthful even if names/titles change
      table.string('recipient_name_snapshot', 160).notNullable()
      table.string('course_title_snapshot', 200).notNullable()
      table.string('company_name_snapshot', 160).notNullable()
      table.jsonb('template_snapshot').notNullable().defaultTo('{}')

      table.timestamp('issued_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      // One certificate per user per course
      table.unique(['user_id', 'course_id'], {
        indexName: 'uq_certificates_user_course',
      })
      table.index(['company_id', 'user_id', 'issued_at'], 'idx_certificates_company_user')
      table.index(['company_id', 'course_id'], 'idx_certificates_company_course')
    })

    this.schema.raw(`
      ALTER TABLE ${this.tableName}
        ADD CONSTRAINT chk_certificates_valid_metrics
        CHECK (
          file_size_bytes >= 0
          AND final_quiz_average >= 0
          AND final_quiz_average <= 100
        )
    `)
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
