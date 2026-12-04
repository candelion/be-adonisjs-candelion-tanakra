import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    async up() {
        this.schema.createTable('courses', (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table.uuid('creator_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
            table.string('title', 200).notNullable();
            table.string('slug', 220).notNullable();
            table.text('description').nullable();
            table.string('thumbnail_r2_key', 512).nullable();
            table.bigInteger('thumbnail_size_bytes').notNullable().defaultTo(0);
            table.boolean('has_certificate').notNullable().defaultTo(false);
            table.smallint('passing_grade').notNullable().defaultTo(70);
            table
                .enu('status', ['draft', 'pending_review', 'revision_needed', 'published'], {
                useNative: true,
                enumName: 'course_status_enum',
            })
                .notNullable()
                .defaultTo('draft');
            table.integer('total_lessons_count').notNullable().defaultTo(0);
            table.integer('total_duration_seconds').notNullable().defaultTo(0);
            table.integer('enrolled_count').notNullable().defaultTo(0);
            table.integer('completed_count').notNullable().defaultTo(0);
            table.boolean('publish_exp_awarded').notNullable().defaultTo(false);
            table.timestamp('submitted_for_review_at', { useTz: true }).nullable();
            table.timestamp('published_at', { useTz: true }).nullable();
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('deleted_at', { useTz: true }).nullable();
            table.unique(['company_id', 'slug'], {
                indexName: 'uq_courses_company_slug',
            });
            table.index(['company_id', 'status', 'published_at'], 'idx_courses_company_status_published');
            table.index(['company_id', 'creator_id'], 'idx_courses_company_creator');
        });
        this.schema.raw(`
      ALTER TABLE courses
        ADD CONSTRAINT chk_courses_passing_grade_range
        CHECK (passing_grade >= 0 AND passing_grade <= 100),
        ADD CONSTRAINT chk_courses_non_negative_counters
        CHECK (
          thumbnail_size_bytes >= 0
          AND total_lessons_count >= 0
          AND total_duration_seconds >= 0
          AND enrolled_count >= 0
          AND completed_count >= 0
        )
    `);
        this.schema.createTable('course_knowledge_categories', (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table.uuid('course_id').notNullable().references('id').inTable('courses').onDelete('CASCADE');
            table
                .uuid('knowledge_category_id')
                .notNullable()
                .references('id')
                .inTable('knowledge_categories')
                .onDelete('CASCADE');
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.unique(['course_id', 'knowledge_category_id'], {
                indexName: 'uq_course_knowledge_categories_pair',
            });
            table.index(['company_id', 'knowledge_category_id', 'course_id'], 'idx_course_knowledge_categories_lookup');
        });
        this.schema.createTable('chapters', (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table.uuid('course_id').notNullable().references('id').inTable('courses').onDelete('CASCADE');
            table.string('title', 200).notNullable();
            table.text('description').nullable();
            table.integer('order_index').notNullable().defaultTo(0);
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.index(['company_id', 'course_id', 'order_index'], 'idx_chapters_company_course_order');
        });
        this.schema.raw(`
      ALTER TABLE chapters
        ADD CONSTRAINT chk_chapters_order_non_negative
        CHECK (order_index >= 0)
    `);
        this.schema.createTable('lessons', (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table.uuid('course_id').notNullable().references('id').inTable('courses').onDelete('CASCADE');
            table
                .uuid('chapter_id')
                .notNullable()
                .references('id')
                .inTable('chapters')
                .onDelete('CASCADE');
            table.string('title', 200).notNullable();
            table.text('description').nullable();
            table.integer('order_index').notNullable().defaultTo(0);
            table
                .enu('content_type', ['video', 'pdf', 'video_and_pdf'], {
                useNative: true,
                enumName: 'lesson_content_type_enum',
            })
                .notNullable()
                .defaultTo('video');
            table.string('stream_video_uid', 128).nullable().unique();
            table
                .enu('stream_video_status', ['pending_upload', 'processing', 'ready', 'error'], {
                useNative: true,
                enumName: 'stream_video_status_enum',
            })
                .nullable();
            table.integer('video_duration_seconds').notNullable().defaultTo(0);
            table.boolean('video_quota_deducted').notNullable().defaultTo(false);
            table.string('r2_pdf_key', 512).nullable();
            table.string('pdf_original_filename', 255).nullable();
            table.integer('pdf_total_pages').notNullable().defaultTo(0);
            table.bigInteger('file_size_bytes').notNullable().defaultTo(0);
            table.boolean('has_quiz').notNullable().defaultTo(false);
            table.boolean('is_preview').notNullable().defaultTo(false);
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.index(['company_id', 'chapter_id', 'order_index'], 'idx_lessons_company_chapter_order');
            table.index(['company_id', 'course_id'], 'idx_lessons_company_course');
            table.index(['stream_video_uid'], 'idx_lessons_stream_video_uid');
        });
        this.schema.raw(`
      ALTER TABLE lessons
        ADD CONSTRAINT chk_lessons_non_negative_media
        CHECK (
          order_index >= 0
          AND video_duration_seconds >= 0
          AND pdf_total_pages >= 0
          AND file_size_bytes >= 0
        )
    `);
    }
    async down() {
        this.schema.dropTable('lessons');
        this.schema.dropTable('chapters');
        this.schema.dropTable('course_knowledge_categories');
        this.schema.dropTable('courses');
        this.schema.raw('DROP TYPE IF EXISTS stream_video_status_enum');
        this.schema.raw('DROP TYPE IF EXISTS lesson_content_type_enum');
        this.schema.raw('DROP TYPE IF EXISTS course_status_enum');
    }
}
//# sourceMappingURL=1760000007000_create_courses_chapters_lessons_tables.js.map