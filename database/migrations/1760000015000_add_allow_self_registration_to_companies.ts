import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Adds company-level `allow_self_registration` toggle so `company_admin`
 * can enable or disable public Learner self-registration at any time.
 */
export default class extends BaseSchema {
  protected tableName = 'companies'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.boolean('allow_self_registration').notNullable().defaultTo(true)
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('allow_self_registration')
    })
  }
}
