import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import User from '#models/user'
import RbacService from '#services/rbac_service'

const FRONTEND_ORIGIN = 'http://localhost:3000'

function sessionCookie(response: { headers: Record<string, unknown> }): string | null {
  const setCookie = response.headers['set-cookie']
  if (Array.isArray(setCookie) && setCookie.length > 0) {
    return String(setCookie[0]).split(';')[0]
  }
  return null
}

test.group('Autentikasi Tanakra', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('menolak login tanpa header Origin (perlindungan CSRF)', async ({ client }) => {
    const res = await client.post('/api/v1/auth/login').json({
      email: 'siapapun@tanakra.test',
      password: 'Password123!',
    })

    res.assertStatus(403)
    res.assertBodyContains({
      success: false,
      error: { code: 'E_CSRF_ORIGIN_REJECTED' },
    })
  })

  test('menolak kredensial yang salah', async ({ client }) => {
    const res = await client
      .post('/api/v1/auth/login')
      .header('Origin', FRONTEND_ORIGIN)
      .json({ email: 'tidak-ada@tanakra.test', password: 'Password123!' })

    res.assertStatus(401)
    res.assertBodyContains({ success: false, error: { code: 'E_INVALID_CREDENTIALS' } })
  })

  test('login berhasil lalu /auth/me dan /auth/permissions memakai cookie sesi', async ({
    client,
  }) => {
    const email = `surveyor-${Math.random().toString(36).slice(2, 10)}@tanakra.test`
    await User.create({
      role: 'surveyor',
      fullName: 'Surveyor Uji',
      email,
      password: 'Password123!',
      jobTitle: null,
      phone: null,
      preferredLanguage: 'id',
      isActive: true,
      lastLoginAt: null,
      deletedAt: null,
    })

    const login = await client
      .post('/api/v1/auth/login')
      .header('Origin', FRONTEND_ORIGIN)
      .json({ email, password: 'Password123!' })

    login.assertStatus(200)

    const cookie = sessionCookie(login.response as { headers: Record<string, unknown> })
    if (!cookie) {
      throw new Error('Login tidak mengeluarkan cookie sesi')
    }

    const me = await client.get('/api/v1/auth/me').header('Cookie', cookie)
    me.assertStatus(200)
    me.assertBodyContains({
      success: true,
      data: { role: 'surveyor', email, fullName: 'Surveyor Uji' },
    })

    const permissions = await client.get('/api/v1/auth/permissions').header('Cookie', cookie)
    permissions.assertStatus(200)
    const granted = permissions.body().data.permissions as string[]
    if (!granted.includes('lands:view') || !granted.includes('surveys:create')) {
      throw new Error(`Hak akses surveyor tidak sesuai: ${granted.join(', ')}`)
    }
  })

  test('logout menghapus sesi sehingga /auth/me ditolak', async ({ client }) => {
    const email = `legal-${Math.random().toString(36).slice(2, 10)}@tanakra.test`
    await User.create({
      role: 'legal',
      fullName: 'Legal Uji',
      email,
      password: 'Password123!',
      jobTitle: null,
      phone: null,
      preferredLanguage: 'id',
      isActive: true,
      lastLoginAt: null,
      deletedAt: null,
    })

    const login = await client
      .post('/api/v1/auth/login')
      .header('Origin', FRONTEND_ORIGIN)
      .json({ email, password: 'Password123!' })
    login.assertStatus(200)

    const cookie = sessionCookie(login.response as { headers: Record<string, unknown> })!

    const logout = await client
      .post('/api/v1/auth/logout')
      .header('Origin', FRONTEND_ORIGIN)
      .header('Cookie', cookie)
    logout.assertStatus(200)

    const me = await client.get('/api/v1/auth/me').header('Cookie', cookie)
    me.assertStatus(401)
  })

  test('katalog hak akses admin mencakup semua modul', async () => {
    const rbac = new RbacService()
    await rbac.syncDefaultPermissions()

    const adminPermissions = await rbac.listPermissionsForRole('admin')
    const legalPermissions = await rbac.listPermissionsForRole('legal')

    if (!adminPermissions.includes('users:create')) {
      throw new Error('Admin seharusnya memiliki users:create')
    }
    if (
      !legalPermissions.includes('documents:create') ||
      !legalPermissions.includes('legal:view')
    ) {
      throw new Error(`Hak akses legal tidak sesuai: ${legalPermissions.join(', ')}`)
    }
    if (legalPermissions.includes('users:create')) {
      throw new Error('Legal tidak seharusnya memiliki users:create')
    }
  })
})
