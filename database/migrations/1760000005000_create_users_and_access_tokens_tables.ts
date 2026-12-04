import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Multi-tenant Users & AdonisJS Opaque Access Tokens tables.
 * - Supports 4 internal company roles + global `platform_super_admin`.
 * - Enforces tenant binding via PostgreSQL CHECK constraint.
 * - Tracks Dual-Track EXP & Level references (Learner + Creator).
 * - Persists user language preference (`en` | `id`).
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('users', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))

      // NULL is strictly reserved for `platform_super_admin` (enforced by CHECK below)
      table.uuid('company_id').nullable().references('id').inTable('companies').onDelete('CASCADE')

      table
        .enu('role', ['platform_super_admin', 'company_admin', 'curator', 'creator', 'learner'], {
          useNative: true,
          enumName: 'user_role_enum',
        })
        .notNullable()
        .defaultTo('learner')

      table.string('full_name', 160).notNullable()
      table.string('email', 254).notNullable().unique()
      table.string('password', 255).notNullable()

      // Public Profile metadata
      table.string('avatar_r2_key', 512).nullable()
      table.string('job_title', 120).nullable()
      table.string('department', 120).nullable()
      table.text('bio').nullable()

      // Persisted user locale synced with Next.js (`next-intl`) & Flutter (`Accept-Language`)
      table
        .enu('preferred_language', ['en', 'id'], {
          useNative: true,
          existingType: true,
          enumName: 'preferred_language_enum',
        })
        .notNullable()
        .defaultTo('en')

      // Dual-Track Gamification state
      table.bigInteger('learner_exp').notNullable().defaultTo(0)
      table
        .uuid('learner_level_id')
        .nullable()
        .references('id')
        .inTable('gamification_levels')
        .onDelete('SET NULL')

      table.bigInteger('creator_exp').notNullable().defaultTo(0)
      table
        .uuid('creator_level_id')
        .nullable()
        .references('id')
        .inTable('gamification_levels')
        .onDelete('SET NULL')

      table.boolean('is_active').notNullable().defaultTo(true)
      table.timestamp('last_login_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('deleted_at', { useTz: true }).nullable()

      // Multi-tenant & Leaderboard indexes
      table.index(['company_id', 'role', 'is_active'], 'idx_users_company_role')
      table.index(['company_id', 'learner_exp'], 'idx_users_company_learner_leaderboard')
      table.index(['company_id', 'creator_exp'], 'idx_users_company_creator_leaderboard')
      table.index(['learner_level_id'], 'idx_users_learner_level')
      table.index(['creator_level_id'], 'idx_users_creator_level')
    })

    this.schema.raw(`
      ALTER TABLE users
        ADD CONSTRAINT chk_users_tenant_role_binding
        CHECK (
          (role = 'platform_super_admin' AND company_id IS NULL)
          OR (role <> 'platform_super_admin' AND company_id IS NOT NULL)
        ),
        ADD CONSTRAINT chk_users_non_negative_exp
        CHECK (learner_exp >= 0 AND creator_exp >= 0)
    `)

    /**
     * AdonisJS 7 Opaque Access Tokens table (`@adonisjs/auth`)
     * Compatible with both Next.js Web sessions/tokens and Flutter mobile Bearer tokens.
     */
    this.schema.createTable('auth_access_tokens', (table) => {
      table.increments('id')
      table.uuid('tokenable_id').notNullable().references('id').inTable('users').onDelete('CASCADE')

      table.string('type', 64).notNullable()
      table.string('name', 120).nullable()
      table.string('hash', 255).notNullable()
      table.text('abilities').notNullable()

      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('last_used_at', { useTz: true }).nullable()
      table.timestamp('expires_at', { useTz: true }).nullable()

      table.index(['tokenable_id'], 'idx_auth_access_tokens_tokenable')
    })
  }

  async down() {
    this.schema.dropTable('auth_access_tokens')
    this.schema.dropTable('users')
    this.schema.raw('DROP TYPE IF EXISTS user_role_enum')
  }
}
