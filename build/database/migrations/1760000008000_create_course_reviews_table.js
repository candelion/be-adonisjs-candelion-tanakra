import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    tableName = 'course_reviews';
    async up() {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table.uuid('course_id').notNullable().references('id').inTable('courses').onDelete('CASCADE');
            table.uuid('curator_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
            table
                .uuid('submitted_by_creator_id')
                .notNullable()
                .references('id')
                .inTable('users')
                .onDelete('RESTRICT');
            table.integer('submission_round').notNullable().defaultTo(1);
            table
                .enu('decision', ['approved', 'rejected_with_notes'], {
                useNative: true,
                enumName: 'review_decision_enum',
            })
                .notNullable();
            table.text('overall_notes').nullable();
            table.jsonb('lesson_notes').notNullable().defaultTo('[]');
            table.timestamp('reviewed_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.index(['company_id', 'course_id', 'reviewed_at'], 'idx_course_reviews_company_course');
            table.index(['company_id', 'curator_id', 'reviewed_at'], 'idx_course_reviews_company_curator');
        });
        this.schema.raw(`
      ALTER TABLE ${this.tableName}
        ADD CONSTRAINT chk_course_reviews_round_positive
        CHECK (submission_round >= 1)
    `);
    }
    async down() {
        this.schema.dropTable(this.tableName);
        this.schema.raw('DROP TYPE IF EXISTS review_decision_enum');
    }
}
//# sourceMappingURL=1760000008000_create_course_reviews_table.js.map