import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Strict One-Attempt Quiz & Instant Explanation Engine:
 * - `quizzes`        — One quiz bound to a lesson (Sub-bab).
 * - `quiz_questions` — Multiple-choice questions with MANDATORY `explanation` & `exp_reward`.
 * - `quiz_attempts`  — Lifetime single-attempt lock (`UNIQUE(quiz_id, user_id)`), status lock,
 *                      and Quiz Leaderboard composite index (score/EXP DESC, duration_seconds ASC).
 * - `quiz_answers`   — Immutable per-question user responses for instant explanation review.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('quizzes', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table.uuid('course_id').notNullable().references('id').inTable('courses').onDelete('CASCADE')

      // One quiz per lesson (Sub-bab)
      table
        .uuid('lesson_id')
        .notNullable()
        .unique()
        .references('id')
        .inTable('lessons')
        .onDelete('CASCADE')

      table.string('title', 200).notNullable()
      table.text('description').nullable()
      table.smallint('passing_score').notNullable().defaultTo(70)
      // Optional countdown timer in seconds (NULL = untimed, duration still measured for leaderboard tie-breaker)
      table.integer('time_limit_seconds').nullable()

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['company_id', 'course_id'], 'idx_quizzes_company_course')
    })

    this.schema.raw(`
      ALTER TABLE quizzes
        ADD CONSTRAINT chk_quizzes_valid_config
        CHECK (
          passing_score >= 0
          AND passing_score <= 100
          AND (time_limit_seconds IS NULL OR time_limit_seconds > 0)
        )
    `)

    this.schema.createTable('quiz_questions', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table.uuid('quiz_id').notNullable().references('id').inTable('quizzes').onDelete('CASCADE')

      table.integer('order_index').notNullable().defaultTo(0)
      table.text('question_text').notNullable()

      // Structured multiple-choice options:
      // [{ "key": "A", "text": "..." }, { "key": "B", "text": "..." }, ...]
      table.jsonb('options').notNullable()
      table.string('correct_option_key', 16).notNullable()

      // Mandatory explanation displayed immediately after quiz submission
      table.text('explanation').notNullable()

      // Per-question EXP weight awarded when answered correctly
      table.integer('exp_reward').notNullable().defaultTo(10)

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['company_id', 'quiz_id', 'order_index'], 'idx_quiz_questions_company_quiz_order')
    })

    this.schema.raw(`
      ALTER TABLE quiz_questions
        ADD CONSTRAINT chk_quiz_questions_valid_fields
        CHECK (
          order_index >= 0
          AND exp_reward >= 0
          AND length(trim(explanation)) > 0
        )
    `)

    this.schema.createTable('quiz_attempts', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table.uuid('quiz_id').notNullable().references('id').inTable('quizzes').onDelete('CASCADE')

      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE')

      table
        .enu('status', ['in_progress', 'submitted'], {
          useNative: true,
          enumName: 'quiz_attempt_status_enum',
        })
        .notNullable()
        .defaultTo('in_progress')

      table.timestamp('started_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('submitted_at', { useTz: true }).nullable()

      // Elapsed time in seconds used as Quiz Leaderboard tie-breaker (ASC)
      table.integer('duration_seconds').nullable()

      table.decimal('score_percentage', 5, 2).notNullable().defaultTo(0)
      table.integer('correct_count').notNullable().defaultTo(0)
      table.integer('total_questions').notNullable().defaultTo(0)
      table.integer('earned_exp').notNullable().defaultTo(0)
      table.boolean('is_passed').notNullable().defaultTo(false)

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      // HARD DATABASE-LEVEL SINGLE-ATTEMPT LOCK (1x per user per quiz lifetime)
      table.unique(['quiz_id', 'user_id'], {
        indexName: 'uq_quiz_attempts_single_lifetime_attempt',
      })
      table.index(['company_id', 'user_id'], 'idx_quiz_attempts_company_user')
    })

    // Quiz-Specific Leaderboard covering index:
    // Ordered by earned_exp DESC, score_percentage DESC, duration_seconds ASC (fastest tie-breaker)
    this.schema.raw(`
      CREATE INDEX idx_quiz_attempts_leaderboard
      ON quiz_attempts (company_id, quiz_id, earned_exp DESC, score_percentage DESC, duration_seconds ASC)
      WHERE status = 'submitted'
    `)

    this.schema.raw(`
      ALTER TABLE quiz_attempts
        ADD CONSTRAINT chk_quiz_attempts_valid_metrics
        CHECK (
          score_percentage >= 0
          AND score_percentage <= 100
          AND correct_count >= 0
          AND total_questions >= 0
          AND correct_count <= total_questions
          AND earned_exp >= 0
          AND (duration_seconds IS NULL OR duration_seconds >= 0)
        )
    `)

    this.schema.createTable('quiz_answers', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      table
        .uuid('company_id')
        .notNullable()
        .references('id')
        .inTable('companies')
        .onDelete('CASCADE')

      table
        .uuid('quiz_attempt_id')
        .notNullable()
        .references('id')
        .inTable('quiz_attempts')
        .onDelete('CASCADE')

      table
        .uuid('quiz_question_id')
        .notNullable()
        .references('id')
        .inTable('quiz_questions')
        .onDelete('CASCADE')

      table.string('selected_option_key', 16).nullable()
      table.boolean('is_correct').notNullable().defaultTo(false)
      table.integer('earned_exp').notNullable().defaultTo(0)

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['quiz_attempt_id', 'quiz_question_id'], {
        indexName: 'uq_quiz_answers_attempt_question',
      })
      table.index(['company_id', 'quiz_attempt_id'], 'idx_quiz_answers_company_attempt')
    })

    this.schema.raw(`
      ALTER TABLE quiz_answers
        ADD CONSTRAINT chk_quiz_answers_exp_non_negative
        CHECK (earned_exp >= 0)
    `)
  }

  async down() {
    this.schema.dropTable('quiz_answers')
    this.schema.dropTable('quiz_attempts')
    this.schema.dropTable('quiz_questions')
    this.schema.dropTable('quizzes')
    this.schema.raw('DROP TYPE IF EXISTS quiz_attempt_status_enum')
  }
}
