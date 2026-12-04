import { BaseSchema } from '@adonisjs/lucid/schema';
export default class extends BaseSchema {
    tableName = 'companies';
    async up() {
        this.schema.alterTable(this.tableName, (table) => {
            table.boolean('allow_self_registration').notNullable().defaultTo(true);
        });
    }
    async down() {
        this.schema.alterTable(this.tableName, (table) => {
            table.dropColumn('allow_self_registration');
        });
    }
}
//# sourceMappingURL=1760000015000_add_allow_self_registration_to_companies.js.map