import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    async up() {
        this.schema.createTable('gamification_rules', (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table
                .enu('track', ['learner', 'creator'], {
                useNative: true,
                enumName: 'gamification_track_enum',
            })
                .notNullable();
            table
                .enu('action_type', [
                'lesson_video_completed',
                'lesson_pdf_completed',
                'quiz_passed',
                'quiz_top_rank',
                'course_completed',
                'certificate_earned',
                'creator_course_published',
                'creator_lesson_added',
                'creator_course_completed_by_learner',
            ], {
                useNative: true,
                enumName: 'gamification_action_enum',
            })
                .notNullable();
            table.integer('exp_amount').notNullable().defaultTo(0);
            table.string('label_en', 140).notNullable();
            table.string('label_id', 140).notNullable();
            table.boolean('is_active').notNullable().defaultTo(true);
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.unique(['company_id', 'action_type'], {
                indexName: 'uq_gamification_rules_company_action',
            });
            table.index(['company_id', 'track', 'is_active'], 'idx_gamification_rules_company_track');
        });
        this.schema.raw(`
      ALTER TABLE gamification_rules
        ADD CONSTRAINT chk_gamification_rules_exp_non_negative
        CHECK (exp_amount >= 0)
    `);
        this.schema.createTable('gamification_levels', (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table
                .enu('track', ['learner', 'creator'], {
                useNative: true,
                existingType: true,
                enumName: 'gamification_track_enum',
            })
                .notNullable();
            table.integer('level_number').notNullable();
            table.string('name_en', 120).notNullable();
            table.string('name_id', 120).notNullable();
            table.text('description_en').nullable();
            table.text('description_id').nullable();
            table.bigInteger('min_exp').notNullable().defaultTo(0);
            table.string('badge_r2_key', 512).nullable();
            table.string('badge_color', 20).notNullable().defaultTo('#6366F1');
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.unique(['company_id', 'track', 'level_number'], {
                indexName: 'uq_gamification_levels_company_track_num',
            });
            table.unique(['company_id', 'track', 'min_exp'], {
                indexName: 'uq_gamification_levels_company_track_min_exp',
            });
            table.index(['company_id', 'track', 'min_exp'], 'idx_gamification_levels_threshold_lookup');
        });
        this.schema.raw(`
      ALTER TABLE gamification_levels
        ADD CONSTRAINT chk_gamification_levels_valid_bounds
        CHECK (level_number >= 1 AND min_exp >= 0)
    `);
    }
    async down() {
        this.schema.dropTable('gamification_levels');
        this.schema.dropTable('gamification_rules');
        this.schema.raw('DROP TYPE IF EXISTS gamification_action_enum');
        this.schema.raw('DROP TYPE IF EXISTS gamification_track_enum');
    }
}
//# sourceMappingURL=1760000004000_create_gamification_tables.js.map