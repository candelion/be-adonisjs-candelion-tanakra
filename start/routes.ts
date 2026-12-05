/*
|--------------------------------------------------------------------------
| Tanakra REST API Routes
|--------------------------------------------------------------------------
| Semua endpoint yang dilindungi memakai sesi cookie HttpOnly (`middleware.auth()`).
| Setiap permintaan yang mengubah data wajib membawa header `Origin` dari frontend
| yang diizinkan (lihat `CsrfOriginMiddleware`).
*/

import router from '@adonisjs/core/services/router'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import { middleware } from '#start/kernel'

const AuthController = () => import('#controllers/auth_controller')
const NotificationsController = () => import('#controllers/notifications_controller')
const DocsController = () => import('#controllers/docs_controller')
const AdminUsersController = () => import('#controllers/admin/users_controller')
const AdminRolesController = () => import('#controllers/admin/roles_controller')
const AdminAuditLogsController = () => import('#controllers/admin/audit_logs_controller')
const ProjectsController = () => import('#controllers/projects_controller')
const ZonesController = () => import('#controllers/zones_controller')
const LandsController = () => import('#controllers/lands_controller')
const GeoController = () => import('#controllers/geo_controller')
const DocumentsController = () => import('#controllers/documents_controller')
const SurveysController = () => import('#controllers/surveys_controller')
const LegalitiesController = () => import('#controllers/legalities_controller')
const CompensationsController = () => import('#controllers/compensations_controller')
const FollowupsController = () => import('#controllers/followups_controller')
const ReportsController = () => import('#controllers/reports_controller')

/**
 * Pemeriksaan kesiapan layanan. Dipakai sebagai smoke test setelah deploy.
 */
router.get('/', async () => {
  let database: 'connected' | 'disconnected' = 'disconnected'
  let postgis: 'enabled' | 'missing' | 'unknown' = 'unknown'

  try {
    await db.rawQuery('SELECT 1')
    database = 'connected'

    const result = await db.rawQuery<{ rows: { postgis_version: string }[] }>(
      "SELECT default_version AS postgis_version FROM pg_available_extensions WHERE name = 'postgis'"
    )
    if (result.rows.length === 0) {
      postgis = 'missing'
    } else {
      const installed = await db.rawQuery<{ rows: { extname: string }[] }>(
        "SELECT extname FROM pg_extension WHERE extname = 'postgis'"
      )
      postgis = installed.rows.length > 0 ? 'enabled' : 'missing'
    }
  } catch {
    database = 'disconnected'
  }

  const ready = database === 'connected' && postgis === 'enabled'

  return {
    name: 'Tanakra API',
    status: ready ? 'connected' : 'degraded',
    message: ready
      ? 'Tanakra API terhubung. Database dan PostGIS aktif.'
      : 'Tanakra API berjalan, tetapi database atau PostGIS belum siap.',
    version: '0.1.0',
    database,
    postgis,
    timestamp: new Date().toISOString(),
    openapi: '/api/v1/openapi.yaml',
  }
})

router
  .group(() => {
    // Publik
    router.get('openapi.yaml', [DocsController, 'openapi'])
    router.post('auth/login', [AuthController, 'login']).use(
      middleware.rateLimit({
        keyPrefix: 'auth_login',
        // Demo perusahaan sering berpindah peran. Tetap dibatasi, tetapi lebih longgar.
        maxRequests: env.get('DEMO_SEED') === true ? 60 : 10,
        windowSeconds: 300,
      })
    )

    // Memerlukan login
    router
      .group(() => {
        router.get('auth/me', [AuthController, 'me'])
        router.get('auth/permissions', [AuthController, 'permissions'])
        router.post('auth/logout', [AuthController, 'logout'])
        router.patch('auth/profile', [AuthController, 'updateProfile'])
        router.patch('auth/password', [AuthController, 'changePassword']).use(
          middleware.rateLimit({
            keyPrefix: 'auth_password',
            maxRequests: 5,
            windowSeconds: 900,
          })
        )

        // Notifikasi
        router.get('notifications', [NotificationsController, 'index'])
        router.get('notifications/unread-count', [NotificationsController, 'unreadCount'])
        router.get('notifications/stream', [NotificationsController, 'stream'])
        router.patch('notifications/read-all', [NotificationsController, 'markAllAsRead'])
        router.patch('notifications/:id/read', [NotificationsController, 'markAsRead'])
        router.delete('notifications/:id', [NotificationsController, 'destroy'])

        // Proyek
        router
          .get('projects', [ProjectsController, 'index'])
          .use(middleware.permission({ module: 'projects', action: 'view' }))
        router
          .post('projects', [ProjectsController, 'store'])
          .use(middleware.permission({ module: 'projects', action: 'create' }))
        router
          .get('projects/:id', [ProjectsController, 'show'])
          .use(middleware.permission({ module: 'projects', action: 'view' }))
        router
          .patch('projects/:id', [ProjectsController, 'update'])
          .use(middleware.permission({ module: 'projects', action: 'update' }))
        router
          .delete('projects/:id', [ProjectsController, 'destroy'])
          .use(middleware.permission({ module: 'projects', action: 'delete' }))

        // Zona dalam proyek
        router
          .get('projects/:projectId/zones', [ZonesController, 'index'])
          .use(middleware.permission({ module: 'projects', action: 'view' }))
        router
          .post('projects/:projectId/zones', [ZonesController, 'store'])
          .use(middleware.permission({ module: 'projects', action: 'create' }))
        router
          .patch('projects/:projectId/zones/:id', [ZonesController, 'update'])
          .use(middleware.permission({ module: 'projects', action: 'update' }))
        router
          .delete('projects/:projectId/zones/:id', [ZonesController, 'destroy'])
          .use(middleware.permission({ module: 'projects', action: 'delete' }))

        // Bidang tanah
        router
          .get('lands/map', [LandsController, 'map'])
          .use(middleware.permission({ module: 'lands', action: 'view' }))
        router
          .get('lands/export', [LandsController, 'export'])
          .use(middleware.permission({ module: 'lands', action: 'view' }))
        router
          .post('lands/check-overlap', [LandsController, 'checkOverlap'])
          .use(middleware.permission({ module: 'lands', action: 'view' }))
        router
          .post('lands/import', [LandsController, 'import'])
          .use(middleware.permission({ module: 'lands', action: 'create' }))
        router
          .get('lands', [LandsController, 'index'])
          .use(middleware.permission({ module: 'lands', action: 'view' }))
        router
          .post('lands', [LandsController, 'store'])
          .use(middleware.permission({ module: 'lands', action: 'create' }))
        router
          .get('lands/:id', [LandsController, 'show'])
          .use(middleware.permission({ module: 'lands', action: 'view' }))
        router
          .patch('lands/:id', [LandsController, 'update'])
          .use(middleware.permission({ module: 'lands', action: 'update' }))
        router
          .delete('lands/:id', [LandsController, 'destroy'])
          .use(middleware.permission({ module: 'lands', action: 'delete' }))

        // Konversi koordinat TM-3
        router
          .post('geo/tm3/to-wgs84', [GeoController, 'tm3ToWgs84'])
          .use(middleware.permission({ module: 'lands', action: 'view' }))
        router
          .post('geo/wgs84/to-tm3', [GeoController, 'wgs84ToTm3'])
          .use(middleware.permission({ module: 'lands', action: 'view' }))

        // Dokumen bidang tanah (berkas terenkripsi di storage privat)
        router
          .get('documents', [DocumentsController, 'index'])
          .use(middleware.permission({ module: 'documents', action: 'view' }))
        router
          .post('documents', [DocumentsController, 'store'])
          .use(middleware.permission({ module: 'documents', action: 'create' }))
        router
          .get('documents/:id/download', [DocumentsController, 'download'])
          .use(middleware.permission({ module: 'documents', action: 'view' }))
        router
          .get('documents/:id', [DocumentsController, 'show'])
          .use(middleware.permission({ module: 'documents', action: 'view' }))
        router
          .patch('documents/:id', [DocumentsController, 'update'])
          .use(middleware.permission({ module: 'documents', action: 'update' }))
        router
          .delete('documents/:id', [DocumentsController, 'destroy'])
          .use(middleware.permission({ module: 'documents', action: 'delete' }))

        // Survei lapangan
        router
          .get('surveys/surveyors', [SurveysController, 'surveyors'])
          .use(middleware.permission({ module: 'surveys', action: 'view' }))
        router
          .get('surveys', [SurveysController, 'index'])
          .use(middleware.permission({ module: 'surveys', action: 'view' }))
        router
          .post('surveys', [SurveysController, 'store'])
          .use(middleware.permission({ module: 'surveys', action: 'create' }))
        router
          .get('surveys/:id', [SurveysController, 'show'])
          .use(middleware.permission({ module: 'surveys', action: 'view' }))
        router
          .patch('surveys/:id', [SurveysController, 'update'])
          .use(middleware.permission({ module: 'surveys', action: 'update' }))
        router
          .delete('surveys/:id', [SurveysController, 'destroy'])
          .use(middleware.permission({ module: 'surveys', action: 'delete' }))

        // Legalitas BPN
        router
          .get('legalities', [LegalitiesController, 'index'])
          .use(middleware.permission({ module: 'legal', action: 'view' }))
        router
          .get('lands/:landId/legality', [LegalitiesController, 'show'])
          .use(middleware.permission({ module: 'legal', action: 'view' }))
        router
          .put('lands/:landId/legality', [LegalitiesController, 'upsert'])
          .use(middleware.permission({ module: 'legal', action: 'update' }))

        // Penilaian
        router
          .get('valuations', [CompensationsController, 'valuationsIndex'])
          .use(middleware.permission({ module: 'valuations', action: 'view' }))
        router
          .post('valuations', [CompensationsController, 'valuationsStore'])
          .use(middleware.permission({ module: 'valuations', action: 'create' }))
        router
          .post('valuations/:id/approve', [CompensationsController, 'valuationsApprove'])
          .use(middleware.permission({ module: 'valuations', action: 'approve' }))
        router
          .post('valuations/:id/reject', [CompensationsController, 'valuationsReject'])
          .use(middleware.permission({ module: 'valuations', action: 'approve' }))
        router
          .get('valuations/:id', [CompensationsController, 'valuationsShow'])
          .use(middleware.permission({ module: 'valuations', action: 'view' }))
        router
          .patch('valuations/:id', [CompensationsController, 'valuationsUpdate'])
          .use(middleware.permission({ module: 'valuations', action: 'update' }))
        router
          .delete('valuations/:id', [CompensationsController, 'valuationsDestroy'])
          .use(middleware.permission({ module: 'valuations', action: 'delete' }))

        // Negosiasi
        router
          .get('negotiations', [CompensationsController, 'negotiationsIndex'])
          .use(middleware.permission({ module: 'negotiations', action: 'view' }))
        router
          .post('negotiations', [CompensationsController, 'negotiationsStore'])
          .use(middleware.permission({ module: 'negotiations', action: 'create' }))
        router
          .post('negotiations/:id/agree', [CompensationsController, 'negotiationsAgree'])
          .use(middleware.permission({ module: 'negotiations', action: 'approve' }))
        router
          .get('negotiations/:id', [CompensationsController, 'negotiationsShow'])
          .use(middleware.permission({ module: 'negotiations', action: 'view' }))
        router
          .patch('negotiations/:id', [CompensationsController, 'negotiationsUpdate'])
          .use(middleware.permission({ module: 'negotiations', action: 'update' }))
        router
          .delete('negotiations/:id', [CompensationsController, 'negotiationsDestroy'])
          .use(middleware.permission({ module: 'negotiations', action: 'delete' }))

        // Pembayaran
        router
          .get('payments', [CompensationsController, 'paymentsIndex'])
          .use(middleware.permission({ module: 'payments', action: 'view' }))
        router
          .post('payments', [CompensationsController, 'paymentsStore'])
          .use(middleware.permission({ module: 'payments', action: 'create' }))
        router
          .post('payments/:id/approve', [CompensationsController, 'paymentsApprove'])
          .use(middleware.permission({ module: 'payments', action: 'approve' }))
        router
          .post('payments/:id/pay', [CompensationsController, 'paymentsPay'])
          .use(middleware.permission({ module: 'payments', action: 'update' }))
        router
          .get('payments/:id', [CompensationsController, 'paymentsShow'])
          .use(middleware.permission({ module: 'payments', action: 'view' }))
        router
          .patch('payments/:id', [CompensationsController, 'paymentsUpdate'])
          .use(middleware.permission({ module: 'payments', action: 'update' }))
        router
          .delete('payments/:id', [CompensationsController, 'paymentsDestroy'])
          .use(middleware.permission({ module: 'payments', action: 'delete' }))

        // Permasalahan
        router
          .get('issues', [FollowupsController, 'issuesIndex'])
          .use(middleware.permission({ module: 'issues', action: 'view' }))
        router
          .post('issues', [FollowupsController, 'issuesStore'])
          .use(middleware.permission({ module: 'issues', action: 'create' }))
        router
          .get('issues/:id', [FollowupsController, 'issuesShow'])
          .use(middleware.permission({ module: 'issues', action: 'view' }))
        router
          .patch('issues/:id', [FollowupsController, 'issuesUpdate'])
          .use(middleware.permission({ module: 'issues', action: 'update' }))
        router
          .delete('issues/:id', [FollowupsController, 'issuesDestroy'])
          .use(middleware.permission({ module: 'issues', action: 'delete' }))

        // Instruksi pimpinan
        router
          .get('instructions', [FollowupsController, 'instructionsIndex'])
          .use(middleware.permission({ module: 'instructions', action: 'view' }))
        router
          .post('instructions', [FollowupsController, 'instructionsStore'])
          .use(middleware.permission({ module: 'instructions', action: 'create' }))
        router
          .post('instructions/:id/acknowledge', [FollowupsController, 'instructionsAcknowledge'])
          .use(middleware.permission({ module: 'instructions', action: 'update' }))
        router
          .post('instructions/:id/complete', [FollowupsController, 'instructionsComplete'])
          .use(middleware.permission({ module: 'instructions', action: 'update' }))
        router
          .get('instructions/:id', [FollowupsController, 'instructionsShow'])
          .use(middleware.permission({ module: 'instructions', action: 'view' }))
        router
          .patch('instructions/:id', [FollowupsController, 'instructionsUpdate'])
          .use(middleware.permission({ module: 'instructions', action: 'update' }))
        router
          .delete('instructions/:id', [FollowupsController, 'instructionsDestroy'])
          .use(middleware.permission({ module: 'instructions', action: 'delete' }))

        // Ringkasan pimpinan
        router
          .get('reports/summary', [ReportsController, 'summary'])
          .use(middleware.permission({ module: 'reports', action: 'view' }))

        // Administrasi: pengguna
        router
          .get('admin/users', [AdminUsersController, 'index'])
          .use(middleware.permission({ module: 'users', action: 'view' }))
        router
          .post('admin/users', [AdminUsersController, 'store'])
          .use(middleware.permission({ module: 'users', action: 'create' }))
        router
          .get('admin/users/:id', [AdminUsersController, 'show'])
          .use(middleware.permission({ module: 'users', action: 'view' }))
        router
          .patch('admin/users/:id', [AdminUsersController, 'update'])
          .use(middleware.permission({ module: 'users', action: 'update' }))
        router
          .patch('admin/users/:id/status', [AdminUsersController, 'updateStatus'])
          .use(middleware.permission({ module: 'users', action: 'update' }))
        router
          .patch('admin/users/:id/password', [AdminUsersController, 'resetPassword'])
          .use(middleware.permission({ module: 'users', action: 'update' }))
        router
          .delete('admin/users/:id', [AdminUsersController, 'destroy'])
          .use(middleware.permission({ module: 'users', action: 'delete' }))

        // Administrasi: peran dan hak akses
        router
          .get('admin/roles', [AdminRolesController, 'index'])
          .use(middleware.permission({ module: 'roles', action: 'view' }))
        router
          .get('admin/roles/:role/permissions', [AdminRolesController, 'show'])
          .use(middleware.permission({ module: 'roles', action: 'view' }))
        router
          .put('admin/roles/:role/permissions', [AdminRolesController, 'update'])
          .use(middleware.permission({ module: 'roles', action: 'update' }))

        // Administrasi: log audit
        router
          .get('admin/audit-logs', [AdminAuditLogsController, 'index'])
          .use(middleware.permission({ module: 'audit_logs', action: 'view' }))
      })
      .use([middleware.auth()])
  })
  .prefix('/api/v1')
