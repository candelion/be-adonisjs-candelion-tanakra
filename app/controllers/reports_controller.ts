import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'

interface CountRow {
  total: string
}

interface StatusAreaRow {
  status: string
  total: string
  area: string
}

interface MoneyRow {
  total: string
  amount: string | null
}

async function rows<T>(sql: string): Promise<T[]> {
  const result = await db.rawQuery<{ rows: T[] }>(sql)
  return result.rows
}

/**
 * Ringkasan lintas modul untuk dasbor pimpinan.
 */
export default class ReportsController {
  async summary(_ctx: HttpContext) {
    const [
      projectRows,
      landRows,
      documentRows,
      legalityRows,
      surveyRows,
      valuationRows,
      negotiationRows,
      paidRows,
      outstandingRows,
      issueRows,
    ] = await Promise.all([
      rows<{ status: string; total: string }>(
        'SELECT status, COUNT(*) AS total FROM projects WHERE deleted_at IS NULL GROUP BY status'
      ),
      rows<StatusAreaRow>(
        `SELECT l.status, COUNT(*) AS total, COALESCE(SUM(l.area_m2), 0) AS area
         FROM lands l
         INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
         WHERE l.deleted_at IS NULL
         GROUP BY l.status`
      ),
      rows<CountRow>(
        `SELECT COUNT(*) AS total
         FROM documents d
         INNER JOIN lands l ON l.id = d.land_id AND l.deleted_at IS NULL
         INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
         WHERE d.deleted_at IS NULL`
      ),
      rows<{ issued: string; in_progress: string; not_registered: string }>(
        `SELECT
           COUNT(*) FILTER (WHERE g.bpn_status = 'certificate_issued') AS issued,
           COUNT(*) FILTER (WHERE g.bpn_status IN ('application', 'measurement', 'verification')) AS in_progress,
           COUNT(*) FILTER (WHERE g.land_id IS NULL OR g.bpn_status = 'not_registered') AS not_registered
         FROM lands l
         INNER JOIN projects p ON p.id = l.project_id AND p.deleted_at IS NULL
         LEFT JOIN land_legalities g ON g.land_id = l.id
         WHERE l.deleted_at IS NULL`
      ),
      rows<{ status: string; total: string }>(
        `SELECT s.status, COUNT(*) AS total
         FROM land_surveys s
         INNER JOIN lands l ON l.id = s.land_id AND l.deleted_at IS NULL
         INNER JOIN projects p ON p.id = s.project_id AND p.deleted_at IS NULL
         WHERE s.deleted_at IS NULL
         GROUP BY s.status`
      ),
      rows<MoneyRow>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(v.approved_value), 0) AS amount
         FROM land_valuations v
         INNER JOIN lands l ON l.id = v.land_id AND l.deleted_at IS NULL
         INNER JOIN projects p ON p.id = v.project_id AND p.deleted_at IS NULL
         WHERE v.deleted_at IS NULL AND v.status = 'approved'`
      ),
      rows<MoneyRow>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(n.agreed_amount), 0) AS amount
         FROM land_negotiations n
         INNER JOIN lands l ON l.id = n.land_id AND l.deleted_at IS NULL
         INNER JOIN projects p ON p.id = n.project_id AND p.deleted_at IS NULL
         WHERE n.deleted_at IS NULL AND n.status = 'agreed'`
      ),
      rows<MoneyRow>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(pay.amount), 0) AS amount
         FROM land_payments pay
         INNER JOIN lands l ON l.id = pay.land_id AND l.deleted_at IS NULL
         INNER JOIN projects p ON p.id = pay.project_id AND p.deleted_at IS NULL
         WHERE pay.deleted_at IS NULL AND pay.status = 'paid'`
      ),
      rows<MoneyRow>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(pay.amount), 0) AS amount
         FROM land_payments pay
         INNER JOIN lands l ON l.id = pay.land_id AND l.deleted_at IS NULL
         INNER JOIN projects p ON p.id = pay.project_id AND p.deleted_at IS NULL
         WHERE pay.deleted_at IS NULL AND pay.status IN ('planned', 'approved')`
      ),
      rows<{ open: string; in_progress: string; critical: string }>(
        `SELECT
           COUNT(*) FILTER (WHERE i.status = 'open') AS open,
           COUNT(*) FILTER (WHERE i.status = 'in_progress') AS in_progress,
           COUNT(*) FILTER (WHERE i.status = 'open' AND i.severity IN ('high', 'critical')) AS critical
         FROM land_issues i
         INNER JOIN projects p ON p.id = i.project_id AND p.deleted_at IS NULL
         WHERE i.deleted_at IS NULL`
      ),
    ])

    const projectTotal = projectRows.reduce((sum, row) => sum + Number(row.total), 0)
    const landTotal = landRows.reduce((sum, row) => sum + Number(row.total), 0)
    const landArea = landRows.reduce((sum, row) => sum + Number(row.area), 0)
    const acquired = landRows.find((row) => row.status === 'acquired')
    const surveyByStatus = new Map(surveyRows.map((row) => [row.status, Number(row.total)]))

    return {
      success: true,
      data: {
        projects: {
          total: projectTotal,
          ongoing: Number(projectRows.find((row) => row.status === 'ongoing')?.total ?? 0),
          completed: Number(projectRows.find((row) => row.status === 'completed')?.total ?? 0),
        },
        lands: {
          total: landTotal,
          totalAreaM2: Math.round(landArea * 100) / 100,
          acquired: Number(acquired?.total ?? 0),
          acquiredAreaM2: Math.round(Number(acquired?.area ?? 0) * 100) / 100,
          byStatus: landRows
            .map((row) => ({
              status: row.status,
              total: Number(row.total),
              areaM2: Math.round(Number(row.area) * 100) / 100,
            }))
            .sort((a, b) => b.total - a.total),
        },
        documents: { total: Number(documentRows[0]?.total ?? 0) },
        legalities: {
          certificateIssued: Number(legalityRows[0]?.issued ?? 0),
          inProgress: Number(legalityRows[0]?.in_progress ?? 0),
          notRegistered: Number(legalityRows[0]?.not_registered ?? 0),
        },
        surveys: {
          planned: surveyByStatus.get('planned') ?? 0,
          inProgress: surveyByStatus.get('in_progress') ?? 0,
          completed: surveyByStatus.get('completed') ?? 0,
        },
        valuations: {
          approved: Number(valuationRows[0]?.total ?? 0),
          approvedValue: Number(valuationRows[0]?.amount ?? 0).toFixed(2),
        },
        negotiations: {
          agreed: Number(negotiationRows[0]?.total ?? 0),
          agreedValue: Number(negotiationRows[0]?.amount ?? 0).toFixed(2),
        },
        payments: {
          paid: Number(paidRows[0]?.total ?? 0),
          paidValue: Number(paidRows[0]?.amount ?? 0).toFixed(2),
          outstanding: Number(outstandingRows[0]?.total ?? 0),
          outstandingValue: Number(outstandingRows[0]?.amount ?? 0).toFixed(2),
        },
        issues: {
          open: Number(issueRows[0]?.open ?? 0),
          inProgress: Number(issueRows[0]?.in_progress ?? 0),
          critical: Number(issueRows[0]?.critical ?? 0),
        },
      },
    }
  }
}
