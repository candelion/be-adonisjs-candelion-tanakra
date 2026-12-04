import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Waktu pencabutan sesi. Semua sesi yang dimulai sebelum waktu ini dianggap
 * tidak berlaku (dipakai saat kata sandi direset oleh Administrator atau diubah
 * pemilik akun).
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.timestamp('session_invalid_before', { useTz: true }).nullable()
    })
  }

  async down() {
    this.schema.alterTable('users', (table) => {
      table.dropColumn('session_invalid_before')
    })
  }
}
