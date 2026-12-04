import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Social Recognition Feed & Public Profile Wall:
 * - `feed_posts`     — Auto-generated bilingual (EN & ID) achievement cards (level up, course completed,
 *                      E-Certificate earned, Quiz #1 rank, new course published).
 * - `feed_reactions` — Multi-reaction emoticons (`like`, `celebrate`, `insightful`, `fire`).
 * - `feed_comments`  — Social comments (supports optional 1-level threaded replies via `parent_comment_id`).
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('feed_posts', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table
        .uuid('actor_user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')

      table
        .enu(
          'post_type',
          [
            'level_up_learner',
            'level_up_creator',
            'course_completed',
            'certificate_earned',
            'quiz_rank_one',
            'course_published',
          ],
          {
            useNative: true,
            enumName: 'feed_post_type_enum',
          }
        )
        .notNullable()

      // Bilingual pre-rendered achievement copy so each viewer sees cards in their preferred language:
      // { "en": "Ayu reached Level 5: Master Strategist!", "id": "Ayu mencapai Level 5: Ahli Strategi!" }
      table.jsonb('title_i18n').notNullable()
      table.jsonb('body_i18n').notNullable()

      // Structured card payload for rich Web & Flutter rendering (badge URL, course thumbnail, score, etc.)
      table.jsonb('metadata').notNullable().defaultTo('{}')

      // Polymorphic entity reference (e.g., reference_type = 'course' | 'certificate' | 'quiz_attempt' | 'gamification_level')
      table.string('reference_type', 64).nullable()
      table.uuid('reference_id').nullable()

      // Denormalized counters for zero-N+1 feed pagination
      table.integer('reactions_count').notNullable().defaultTo(0)
      table.integer('comments_count').notNullable().defaultTo(0)
      table.boolean('is_pinned').notNullable().defaultTo(false)

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('deleted_at', { useTz: true }).nullable()

      // Home Feed timeline index (company-scoped, pinned first, newest first)
      table.index(['company_id', 'is_pinned', 'created_at'], 'idx_feed_posts_company_timeline')
      // Public Profile Wall index
      table.index(['company_id', 'actor_user_id', 'created_at'], 'idx_feed_posts_actor_wall')
      table.index(['company_id', 'post_type'], 'idx_feed_posts_company_type')
    })

    this.schema.raw(`
      ALTER TABLE feed_posts
        ADD CONSTRAINT chk_feed_posts_non_negative_counters
        CHECK (reactions_count >= 0 AND comments_count >= 0)
    `)

    this.schema.createTable('feed_reactions', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table
        .uuid('feed_post_id')
        .notNullable()
        .references('id')
        .inTable('feed_posts')
        .onDelete('CASCADE')

      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE')

      table
        .enu('reaction_type', ['like', 'celebrate', 'insightful', 'fire'], {
          useNative: true,
          enumName: 'feed_reaction_type_enum',
        })
        .notNullable()

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      // One active reaction per user per post (switching emoticon updates `reaction_type`)
      table.unique(['feed_post_id', 'user_id'], {
        indexName: 'uq_feed_reactions_post_user',
      })
      table.index(['company_id', 'feed_post_id', 'reaction_type'], 'idx_feed_reactions_post_type')
    })

    this.schema.createTable('feed_comments', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table
        .uuid('feed_post_id')
        .notNullable()
        .references('id')
        .inTable('feed_posts')
        .onDelete('CASCADE')

      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE')

      table
        .uuid('parent_comment_id')
        .nullable()
        .references('id')
        .inTable('feed_comments')
        .onDelete('CASCADE')

      table.text('body').notNullable()

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('deleted_at', { useTz: true }).nullable()

      table.index(['company_id', 'feed_post_id', 'created_at'], 'idx_feed_comments_post_timeline')
      table.index(['parent_comment_id'], 'idx_feed_comments_parent')
    })

    this.schema.raw(`
      ALTER TABLE feed_comments
        ADD CONSTRAINT chk_feed_comments_non_empty_body
        CHECK (length(trim(body)) > 0)
    `)
  }

  async down() {
    this.schema.dropTable('feed_comments')
    this.schema.dropTable('feed_reactions')
    this.schema.dropTable('feed_posts')
    this.schema.raw('DROP TYPE IF EXISTS feed_reaction_type_enum')
    this.schema.raw('DROP TYPE IF EXISTS feed_post_type_enum')
  }
}
