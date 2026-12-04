import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'

/**
 * Profil satu-satunya perusahaan pemilik aplikasi. Dipakai sebagai kop surat
 * pada dokumen yang dihasilkan sistem (BA Musyawarah, SPH, Daftar Nominatif).
 * Tabel dibatasi hanya satu baris lewat CHECK constraint pada kolom `id`.
 */
export default class CompanyProfile extends BaseModel {
  static table = 'company_profiles'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare legalName: string | null

  @column()
  declare address: string | null

  @column()
  declare phone: string | null

  @column()
  declare email: string | null

  @column()
  declare website: string | null

  @column({ columnName: 'logo_key' })
  declare logoKey: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
