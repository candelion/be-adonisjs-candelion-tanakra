import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    async up() {
        this.schema.createTable('course_enrollments', (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
            table.uuid('course_id').notNullable().references('id').inTable('courses').onDelete('CASCADE');
            table.integer('completed_lessons_count').notNullable().defaultTo(0);
            table.decimal('progress_percentage', 5, 2).notNullable().defaultTo(0);
            table.decimal('average_quiz_score', 5, 2).nullable();
            table.boolean('is_completed').notNullable().defaultTo(false);
            table.boolean('completion_exp_awarded').notNullable().defaultTo(false);
            table.boolean('creator_completion_exp_awarded').notNullable().defaultTo(false);
            table.timestamp('enrolled_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('last_accessed_at', { useTz: true }).nullable();
            table.timestamp('completed_at', { useTz: true }).nullable();
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.unique(['user_id', 'course_id'], {
                indexName: 'uq_course_enrollments_user_course',
            });
            table.index(['company_id', 'user_id', 'is_completed'], 'idx_course_enrollments_company_user');
            table.index(['company_id', 'course_id', 'is_completed'], 'idx_course_enrollments_company_course');
        });
        this.schema.raw(`
      ALTER TABLE course_enrollments
        ADD CONSTRAINT chk_course_enrollments_bounds
        CHECK (
          completed_lessons_count >= 0
          AND progress_percentage >= 0
          AND progress_percentage <= 100
          AND (average_quiz_score IS NULL OR (average_quiz_score >= 0 AND average_quiz_score <= 100))
        )
    `);
        this.schema.createTable('lesson_progress', (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
            table.uuid('course_id').notNullable().references('id').inTable('courses').onDelete('CASCADE');
            table.uuid('lesson_id').notNullable().references('id').inTable('lessons').onDelete('CASCADE');
            table.integer('last_watched_second').notNullable().defaultTo(0);
            table.integer('unique_watched_seconds').notNullable().defaultTo(0);
            table.jsonb('watched_segments').notNullable().defaultTo('[]');
            table.decimal('video_watch_percentage', 5, 2).notNullable().defaultTo(0);
            table.boolean('video_completed').notNullable().defaultTo(false);
            table.timestamp('video_completed_at', { useTz: true }).nullable();
            table.jsonb('pdf_pages_read').notNullable().defaultTo('[]');
            table.integer('last_pdf_page').notNullable().defaultTo(0);
            table.decimal('pdf_read_percentage', 5, 2).notNullable().defaultTo(0);
            table.boolean('pdf_completed').notNullable().defaultTo(false);
            table.timestamp('pdf_completed_at', { useTz: true }).nullable();
            table.boolean('is_completed').notNullable().defaultTo(false);
            table.boolean('exp_awarded').notNullable().defaultTo(false);
            table.timestamp('completed_at', { useTz: true }).nullable();
            table.timestamp('last_heartbeat_at', { useTz: true }).nullable();
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.unique(['user_id', 'lesson_id'], {
                indexName: 'uq_lesson_progress_user_lesson',
            });
            table.index(['company_id', 'user_id', 'course_id', 'is_completed'], 'idx_lesson_progress_company_user_course');
            table.index(['company_id', 'lesson_id'], 'idx_lesson_progress_company_lesson');
        });
        this.schema.raw(`
      ALTER TABLE lesson_progress
        ADD CONSTRAINT chk_lesson_progress_bounds
        CHECK (
          last_watched_second >= 0
          AND unique_watched_seconds >= 0
          AND video_watch_percentage >= 0
          AND video_watch_percentage <= 100
          AND last_pdf_page >= 0
          AND pdf_read_percentage >= 0
          AND pdf_read_percentage <= 100
        )
    `);
    }
    async down() {
        this.schema.dropTable('lesson_progress');
        this.schema.dropTable('course_enrollments');
    }
}
//# sourceMappingURL=1760000009000_create_enrollments_and_lesson_progress_tables.js.map