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
        `SELECT status, COUNT(*) AS total, COALESCE(SUM(area_m2), 0) AS area
         FROM lands WHERE deleted_at IS NULL GROUP BY status`
      ),
      rows<CountRow>('SELECT COUNT(*) AS total FROM documents WHERE deleted_at IS NULL'),
      rows<{ issued: string; not_registered: string }>(
        `SELECT
           COUNT(*) FILTER (WHERE g.bpn_status = 'certificate_issued') AS issued,
           COUNT(*) FILTER (WHERE g.bpn_status = 'not_registered') AS not_registered
         FROM land_legalities g
         INNER JOIN lands l ON l.id = g.land_id AND l.deleted_at IS NULL`
      ),
      rows<{ status: string; total: string }>(
        'SELECT status, COUNT(*) AS total FROM land_surveys WHERE deleted_at IS NULL GROUP BY status'
      ),
      rows<MoneyRow>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(approved_value), 0) AS amount
         FROM land_valuations WHERE deleted_at IS NULL AND status = 'approved'`
      ),
      rows<MoneyRow>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(agreed_amount), 0) AS amount
         FROM land_negotiations WHERE deleted_at IS NULL AND status = 'agreed'`
      ),
      rows<MoneyRow>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(amount), 0) AS amount
         FROM land_payments WHERE deleted_at IS NULL AND status = 'paid'`
      ),
      rows<MoneyRow>(
        `SELECT COUNT(*) AS total, COALESCE(SUM(amount), 0) AS amount
         FROM land_payments WHERE deleted_at IS NULL AND status IN ('planned', 'approved')`
      ),
      rows<{ open: string; in_progress: string; critical: string }>(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'open') AS open,
           COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
           COUNT(*) FILTER (WHERE status = 'open' AND severity IN ('high', 'critical')) AS critical
         FROM land_issues WHERE deleted_at IS NULL`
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
