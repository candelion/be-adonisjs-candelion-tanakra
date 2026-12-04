import { BaseSeeder } from '@adonisjs/lucid/seeders'
import env from '#start/env'
import User from '#models/user'
import RbacService from '#services/rbac_service'

/**
 * Seeder awal:
 * 1. Katalog hak akses dan peta peran bawaan (aman dijalankan berulang).
 * 2. Akun admin dari `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di `.env`.
 *    Kredensial tidak pernah ditulis di kode.
 */
export default class extends BaseSeeder {
  async run() {
    const rbac = new RbacService()
    const result = await rbac.syncDefaultPermissions()
    console.log(
      `Hak akses: ${result.permissions} katalog baru, ${result.rolePermissions} peta peran baru.`
    )

    const email = env.get('ADMIN_EMAIL')
    const password = env.get('ADMIN_PASSWORD')

    if (!email || !password) {
      console.log(
        'ADMIN_EMAIL / ADMIN_PASSWORD belum diatur: akun admin tidak dibuat. Isi di .env lalu jalankan db:seed.'
      )
      return
    }

    const existing = await User.query().where('email', email.toLowerCase()).first()
    if (existing) {
      console.log(`Akun admin ${email} sudah ada, dilewati.`)
      return
    }

    await User.create({
      role: 'admin',
      fullName: 'Administrator',
      email: email.toLowerCase(),
      password,
      jobTitle: null,
      phone: null,
      preferredLanguage: 'id',
      isActive: true,
      lastLoginAt: null,
      deletedAt: null,
    })

    console.log(`Akun admin dibuat untuk ${email}.`)
  }
}
