import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    tableName = 'notifications';
    async up() {
        this.schema.createTable(this.tableName, (table) => {
            table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'));
            table
                .uuid('company_id')
                .notNullable()
                .references('id')
                .inTable('companies')
                .onDelete('CASCADE');
            table
                .uuid('user_id')
                .notNullable()
                .references('id')
                .inTable('users')
                .onDelete('CASCADE');
            table
                .uuid('actor_user_id')
                .nullable()
                .references('id')
                .inTable('users')
                .onDelete('SET NULL');
            table
                .enu('type', [
                'course_submitted_for_review',
                'course_approved',
                'course_revision_needed',
                'certificate_issued',
                'level_up',
                'quiz_rank_one',
                'feed_reaction',
                'feed_comment',
                'quota_warning',
                'system',
            ], {
                useNative: true,
                enumName: 'notification_type_enum',
            })
                .notNullable();
            table.jsonb('title_i18n').notNullable();
            table.jsonb('body_i18n').notNullable();
            table.string('action_url', 512).nullable();
            table.string('reference_type', 64).nullable();
            table.uuid('reference_id').nullable();
            table.jsonb('metadata').notNullable().defaultTo('{}');
            table.timestamp('read_at', { useTz: true }).nullable();
            table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now());
            table.index(['company_id', 'user_id', 'created_at'], 'idx_notifications_user_inbox');
            table.index(['company_id', 'user_id', 'read_at'], 'idx_notifications_user_unread');
        });
    }
    async down() {
        this.schema.dropTable(this.tableName);
        this.schema.raw('DROP TYPE IF EXISTS notification_type_enum');
    }
}
//# sourceMappingURL=1760000017000_create_notifications_table.js.map