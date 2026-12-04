import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Mengaktifkan ekstensi PostGIS untuk kolom geometri bidang tanah.
 *
 * Memerlukan PostGIS sudah terpasang di server PostgreSQL dan pengguna database
 * memiliki hak superuser. Di macOS (instalasi EDB) PostGIS dipasang lewat
 * "Application Stack Builder".
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw('CREATE EXTENSION IF NOT EXISTS postgis')
  }

  async down() {
    this.schema.raw('DROP EXTENSION IF EXISTS postgis')
  }
}
