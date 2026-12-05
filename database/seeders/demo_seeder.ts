import { BaseSeeder } from '@adonisjs/lucid/seeders'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import User from '#models/user'
import Project from '#models/project'
import Zone from '#models/zone'
import LandService, { type LandRecord, type LandStatus } from '#services/land_service'
import SurveyService from '#services/survey_service'
import LegalityService, { type BpnStatus } from '#services/legality_service'
import {
  NegotiationService,
  PaymentService,
  ValuationService,
} from '#services/compensation_service'
import { InstructionService, IssueService } from '#services/followup_service'
import DocumentService from '#services/document_service'
import type { UserRole } from '../../app/types/tanakra.js'

const DEMO_PASSWORD = 'DemoTanakra2026!'
const DEMO_PROJECT_CODE = 'DEMO-PRJ-01'

interface DemoAccount {
  role: UserRole
  fullName: string
  email: string
  jobTitle: string
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'admin',
    fullName: 'Rina Kusuma',
    email: 'demo.admin@tanakra.local',
    jobTitle: 'Administrator Sistem',
  },
  {
    role: 'acquisition_team',
    fullName: 'Budi Santoso',
    email: 'demo.akuisisi@tanakra.local',
    jobTitle: 'Koordinator Pembebasan Lahan',
  },
  {
    role: 'surveyor',
    fullName: 'Sari Wulandari',
    email: 'demo.surveyor@tanakra.local',
    jobTitle: 'Surveyor Lapangan',
  },
  {
    role: 'legal',
    fullName: 'Dewi Anggraini',
    email: 'demo.legal@tanakra.local',
    jobTitle: 'Staf Legal & BPN',
  },
  {
    role: 'executive',
    fullName: 'Hendra Wijaya',
    email: 'demo.pimpinan@tanakra.local',
    jobTitle: 'Direktur Operasional',
  },
]

interface DemoLand {
  key: string
  project: number
  zone: 'A' | 'B'
  code: string
  ownerName: string
  address: string
  status: LandStatus
  lng: number
  lat: number
  valuation: 'approved' | 'submitted' | 'draft' | null
  negotiation: 'agreed' | 'in_progress' | null
  legality: BpnStatus | null
  survey: 'completed' | 'planned'
  extraSurvey?: 'in_progress'
}

const LANDS: DemoLand[] = [
  {
    key: 'L1',
    project: 0,
    zone: 'A',
    code: 'DEMO-L-01',
    ownerName: 'H. Sutrisno',
    address: 'Desa Sekarkurung, Kec. Kebomas, Gresik',
    status: 'acquired',
    lng: 112.6,
    lat: -7.15,
    valuation: 'approved',
    negotiation: 'agreed',
    legality: 'certificate_issued',
    survey: 'completed',
  },
  {
    key: 'L2',
    project: 0,
    zone: 'A',
    code: 'DEMO-L-02',
    ownerName: 'Hj. Aminah',
    address: 'Desa Sekarkurung, Kec. Kebomas, Gresik',
    status: 'acquired',
    lng: 112.6016,
    lat: -7.15,
    valuation: 'approved',
    negotiation: 'agreed',
    legality: 'certificate_issued',
    survey: 'completed',
  },
  {
    key: 'L3',
    project: 0,
    zone: 'A',
    code: 'DEMO-L-03',
    ownerName: 'Bapak Suparman',
    address: 'Desa Sekarkurung, Kec. Kebomas, Gresik',
    status: 'negotiating',
    lng: 112.6032,
    lat: -7.15,
    valuation: 'approved',
    negotiation: 'in_progress',
    legality: 'verification',
    survey: 'completed',
  },
  {
    key: 'L4',
    project: 0,
    zone: 'B',
    code: 'DEMO-L-04',
    ownerName: 'Ibu Kartini',
    address: 'Desa Sekarkurung, Kec. Kebomas, Gresik',
    status: 'verified',
    lng: 112.6,
    lat: -7.1516,
    valuation: 'submitted',
    negotiation: null,
    legality: 'certificate_issued',
    survey: 'completed',
  },
  {
    key: 'L5',
    project: 0,
    zone: 'B',
    code: 'DEMO-L-05',
    ownerName: 'Bapak Slamet',
    address: 'Desa Sekarkurung, Kec. Kebomas, Gresik',
    status: 'surveyed',
    lng: 112.6016,
    lat: -7.1516,
    valuation: 'draft',
    negotiation: null,
    legality: 'application',
    survey: 'completed',
  },
  {
    key: 'L6',
    project: 1,
    zone: 'A',
    code: 'DEMO-L-06',
    ownerName: 'H. Abdul Rochim',
    address: 'Desa Tambak Kemerakan, Kec. Krian, Sidoarjo',
    status: 'acquired',
    lng: 112.7,
    lat: -7.45,
    valuation: 'approved',
    negotiation: 'agreed',
    legality: 'certificate_issued',
    survey: 'completed',
  },
  {
    key: 'L7',
    project: 1,
    zone: 'A',
    code: 'DEMO-L-07',
    ownerName: 'Ibu Nur Aisyah',
    address: 'Desa Tambak Kemerakan, Kec. Krian, Sidoarjo',
    status: 'negotiating',
    lng: 112.7016,
    lat: -7.45,
    valuation: 'approved',
    negotiation: 'in_progress',
    legality: 'measurement',
    survey: 'completed',
    extraSurvey: 'in_progress',
  },
  {
    key: 'L8',
    project: 1,
    zone: 'B',
    code: 'DEMO-L-08',
    ownerName: 'Bapak Sugeng',
    address: 'Desa Tambak Kemerakan, Kec. Krian, Sidoarjo',
    status: 'surveyed',
    lng: 112.7,
    lat: -7.4516,
    valuation: 'draft',
    negotiation: null,
    legality: 'application',
    survey: 'completed',
  },
  {
    key: 'L9',
    project: 1,
    zone: 'B',
    code: 'DEMO-L-09',
    ownerName: 'Bapak Joko Purnomo',
    address: 'Desa Tambak Kemerakan, Kec. Krian, Sidoarjo',
    status: 'draft',
    lng: 112.7016,
    lat: -7.4516,
    valuation: null,
    negotiation: null,
    legality: null,
    survey: 'planned',
  },
  {
    key: 'L10',
    project: 2,
    zone: 'A',
    code: 'DEMO-L-10',
    ownerName: 'Ibu Sri Rahayu',
    address: 'Desa Kepuh Kiriman, Kec. Waru, Sidoarjo',
    status: 'acquired',
    lng: 112.73,
    lat: -7.35,
    valuation: 'approved',
    negotiation: 'agreed',
    legality: 'certificate_issued',
    survey: 'completed',
  },
  {
    key: 'L11',
    project: 2,
    zone: 'A',
    code: 'DEMO-L-11',
    ownerName: 'Bapak Agus Salim',
    address: 'Desa Kepuh Kiriman, Kec. Waru, Sidoarjo',
    status: 'acquired',
    lng: 112.7316,
    lat: -7.35,
    valuation: 'approved',
    negotiation: 'agreed',
    legality: 'certificate_issued',
    survey: 'completed',
  },
  {
    key: 'L12',
    project: 2,
    zone: 'A',
    code: 'DEMO-L-12',
    ownerName: 'Ibu Endang Susilowati',
    address: 'Desa Kepuh Kiriman, Kec. Waru, Sidoarjo',
    status: 'acquired',
    lng: 112.73,
    lat: -7.3516,
    valuation: 'approved',
    negotiation: 'agreed',
    legality: 'certificate_issued',
    survey: 'completed',
  },
]

function money(value: number): number {
  return Math.round(value / 1_000) * 1_000
}

function ring(lng: number, lat: number): Array<[number, number]> {
  const width = 0.0012
  const height = 0.0012
  return [
    [lng, lat],
    [lng + width, lat],
    [lng + width, lat + height],
    [lng, lat + height],
    [lng, lat],
  ]
}

/** PDF satu halaman sederhana untuk dokumen demo (tanpa dependensi tambahan). */
function buildDemoPdf(lines: string[]): Buffer {
  const escape = (value: string) => value.replace(/[\\()]/g, (char) => `\\${char}`)
  const content = lines
    .map((line, index) => {
      const size = index === 0 ? 16 : 11
      return `BT /F1 ${size} Tf 50 ${780 - index * 24} Td (${escape(line)}) Tj ET`
    })
    .join('\n')

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
  ]

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'))
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })

  const xref = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`

  return Buffer.from(pdf, 'latin1')
}

/**
 * Data demo lintas modul. Hanya berjalan bila `DEMO_SEED=true`.
 * Seluruh angka di dasbor dihitung dari tabel yang sama dengan daftar modul,
 * sehingga tidak ada angka yang berbeda antar peran.
 */
export default class extends BaseSeeder {
  async run() {
    if (env.get('DEMO_SEED') !== true) {
      console.log('DEMO_SEED tidak aktif: data demo dilewati.')
      return
    }

    const users = await this.seedUsers()
    await this.seedCompanyProfile()

    const marker = await db
      .from('projects')
      .where('code', DEMO_PROJECT_CODE)
      .whereNull('deleted_at')
      .first()
    if (marker) {
      console.log('Data demo sudah ada, pembuatan dataset dilewati.')
      return
    }

    console.log('Menyiapkan data demo Tanakra…')
    const today = DateTime.now().startOf('day')
    const projects = await this.seedProjects(users.admin.id, today)
    const zones = await this.seedZones(projects)
    const lands = await this.seedLands(projects, zones, users.admin.id)

    await this.seedSurveys(lands, users.surveyor.id, today)
    await this.seedLegalities(lands, users.legal.id, today)
    const deals = await this.seedValuations(
      lands,
      users.acquisition_team.id,
      users.executive.id,
      today
    )
    await this.seedNegotiations(lands, deals, users.acquisition_team.id, today)
    await this.seedPayments(lands, deals, users.acquisition_team.id, users.executive.id, today)
    await this.seedIssues(projects, lands, users.acquisition_team.id, users.legal.id)
    await this.seedInstructions(projects, users, today)
    await this.seedDocuments(lands, users.legal.id)

    console.log('Data demo Tanakra siap digunakan.')
  }

  private async seedUsers(): Promise<Record<UserRole, User>> {
    const users = {} as Record<UserRole, User>

    for (const account of DEMO_ACCOUNTS) {
      let user = await User.findBy('email', account.email)

      if (user) {
        user.merge({
          fullName: account.fullName,
          role: account.role,
          jobTitle: account.jobTitle,
          phone: null,
          preferredLanguage: 'id',
          isActive: true,
          deletedAt: null,
        })
        user.password = DEMO_PASSWORD
        await user.save()
      } else {
        user = await User.create({
          fullName: account.fullName,
          email: account.email,
          role: account.role,
          jobTitle: account.jobTitle,
          phone: null,
          preferredLanguage: 'id',
          isActive: true,
          password: DEMO_PASSWORD,
          lastLoginAt: null,
          deletedAt: null,
        })
      }

      users[account.role] = user
    }

    return users
  }

  private async seedCompanyProfile() {
    const existing = await db.from('company_profiles').where('id', 1).first()
    if (existing) return

    await db.table('company_profiles').insert({
      id: 1,
      name: 'PT Tanakra Nusantara',
      legal_name: 'PT Tanakra Nusantara',
      address: 'Jl. Raya Darmo No. 123, Surabaya, Jawa Timur',
      phone: '031-5550100',
      email: 'halo@tanakra.co.id',
      website: 'https://tanakra.candelion.co.id',
    })
  }

  private async seedProjects(createdBy: string, today: DateTime): Promise<Project[]> {
    const data = [
      {
        code: 'DEMO-PRJ-01',
        name: 'Jalan Akses Kawasan Industri Gresik',
        description: 'Pembebasan lahan untuk jalan akses kawasan industri dan drainase sisi utara.',
        province: 'Jawa Timur',
        regency: 'Gresik',
        district: 'Kebomas',
        village: 'Sekarkurung',
        status: 'ongoing' as const,
        budget: '125000000000.00',
      },
      {
        code: 'DEMO-PRJ-02',
        name: 'Normalisasi Saluran Sekunder Krian',
        description: 'Pelebaran saluran sekunder dan pembangunan tanggul pengaman banjir.',
        province: 'Jawa Timur',
        regency: 'Sidoarjo',
        district: 'Krian',
        village: 'Tambak Kemerakan',
        status: 'ongoing' as const,
        budget: '48000000000.00',
      },
      {
        code: 'DEMO-PRJ-03',
        name: 'Perluasan Gardu Induk Waru',
        description: 'Pembebasan lahan untuk perluasan gardu induk dan jalur kabel transmisi.',
        province: 'Jawa Timur',
        regency: 'Sidoarjo',
        district: 'Waru',
        village: 'Kepuh Kiriman',
        status: 'completed' as const,
        budget: '32000000000.00',
      },
    ]

    const projects: Project[] = []
    for (const item of data) {
      const completed = item.status === 'completed'
      projects.push(
        await Project.create({
          ...item,
          startDate: completed ? today.minus({ months: 12 }) : today.minus({ months: 8 }),
          endDate: completed ? today.minus({ months: 1 }) : today.plus({ months: 4 }),
          createdBy,
          deletedAt: null,
        })
      )
    }
    return projects
  }

  private async seedZones(projects: Project[]): Promise<Map<string, Zone>> {
    const zones = new Map<string, Zone>()
    const data = [
      { project: 0, code: 'ZON-A', name: 'Segmen Barat', area: '5.00' },
      { project: 0, code: 'ZON-B', name: 'Segmen Timur', area: '4.00' },
      { project: 1, code: 'ZON-A', name: 'Segmen Hulu', area: '3.50' },
      { project: 1, code: 'ZON-B', name: 'Segmen Hilir', area: '3.00' },
      { project: 2, code: 'ZON-A', name: 'Area Gardu Induk', area: '4.50' },
    ]

    for (const item of data) {
      const zone = await Zone.create({
        projectId: projects[item.project].id,
        code: item.code,
        name: item.name,
        description: null,
        targetAreaHectares: item.area,
        isActive: true,
        deletedAt: null,
      })
      zones.set(`${item.project}:${item.code}`, zone)
    }

    return zones
  }

  private async seedLands(
    projects: Project[],
    zones: Map<string, Zone>,
    createdBy: string
  ): Promise<Map<string, LandRecord>> {
    const service = new LandService()
    const lands = new Map<string, LandRecord>()

    for (const item of LANDS) {
      const project = projects[item.project]
      const zone = zones.get(`${item.project}:ZON-${item.zone}`)!
      const land = await service.create({
        projectId: project.id,
        zoneId: zone.id,
        code: item.code,
        ownerName: item.ownerName,
        address: item.address,
        status: item.status,
        notes: `Data demo untuk ${project.code}.`,
        geometry: { type: 'Polygon', coordinates: [ring(item.lng, item.lat)] },
        createdBy,
      })
      lands.set(item.key, land)
    }

    return lands
  }

  private async seedSurveys(lands: Map<string, LandRecord>, surveyorId: string, today: DateTime) {
    const service = new SurveyService()

    for (const [index, item] of LANDS.entries()) {
      const land = lands.get(item.key)!

      if (item.survey === 'planned') {
        await service.create({
          landId: land.id,
          status: 'planned',
          method: 'gps',
          scheduledAt: today.plus({ days: 7 }).toISODate(),
          leadSurveyorId: surveyorId,
          findings: null,
          notes: 'Survei awal dijadwalkan untuk bidang yang baru dipetakan.',
          createdBy: surveyorId,
        })
        continue
      }

      await service.create({
        landId: land.id,
        status: 'completed',
        method: index % 3 === 0 ? 'drone' : index % 3 === 1 ? 'gps' : 'total_station',
        scheduledAt: today.minus({ days: 45 - index }).toISODate(),
        completedAt: today.minus({ days: 43 - index }).toISODate(),
        leadSurveyorId: surveyorId,
        measuredAreaM2: Math.round(land.areaM2 * 100) / 100,
        findings:
          'Batas bidang sesuai dengan patok pemilik. Tidak ditemukan sengketa pada saat pengukuran.',
        notes: 'Hasil survei demo.',
        createdBy: surveyorId,
      })

      if (item.extraSurvey === 'in_progress') {
        await service.create({
          landId: land.id,
          status: 'in_progress',
          method: 'total_station',
          scheduledAt: today.minus({ days: 3 }).toISODate(),
          leadSurveyorId: surveyorId,
          findings: 'Pengukuran ulang untuk memastikan batas sisi timur.',
          notes: 'Survei lanjutan demo.',
          createdBy: surveyorId,
        })
      }
    }
  }

  private async seedLegalities(
    lands: Map<string, LandRecord>,
    legalUserId: string,
    today: DateTime
  ) {
    const service = new LegalityService()

    for (const [index, item] of LANDS.entries()) {
      if (!item.legality) continue
      const land = lands.get(item.key)!
      const issued = item.legality === 'certificate_issued'

      await service.upsert(
        land.id,
        {
          certificateType: 'shm',
          certificateNumber: issued ? `SHM-DEMO-${String(index + 1).padStart(2, '0')}` : null,
          certificateDate: issued ? today.minus({ years: 1, months: index }).toISODate() : null,
          landBookNumber: issued ? `BT-DEMO-${String(index + 1).padStart(2, '0')}` : null,
          registeredAreaM2: Math.round(land.areaM2 * 100) / 100,
          certificateOwnerName: item.ownerName,
          bpnStatus: item.legality,
          bpnNotes: issued
            ? 'Sertifikat sudah diterbitkan dan luasnya sesuai dengan bidang.'
            : 'Berkas sedang diproses di BPN.',
        },
        legalUserId
      )
    }
  }

  private async seedValuations(
    lands: Map<string, LandRecord>,
    acquisitionId: string,
    executiveId: string,
    today: DateTime
  ): Promise<Map<string, number>> {
    const service = new ValuationService()
    const deals = new Map<string, number>()

    for (const [index, item] of LANDS.entries()) {
      if (!item.valuation) continue
      const land = lands.get(item.key)!
      const market = money(land.areaM2 * 12_000)
      const offer = money(land.areaM2 * 9_500)
      const approved = money((market + offer) / 2)
      deals.set(item.key, approved)

      const record = await service.create(
        {
          landId: land.id,
          method: 'market_comparison',
          status: 'draft',
          marketValue: market,
          offerValue: offer,
          valuationDate: today.minus({ days: 25 - index }).toISODate(),
          valuerName: 'KJPP Mitra Appraisal',
          notes: 'Penilaian demo berdasarkan perbandingan harga pasar sekitar.',
        },
        acquisitionId
      )

      if (item.valuation === 'approved') {
        await service.decide(record.id, 'approved', approved, executiveId)
      } else if (item.valuation === 'submitted') {
        await service.update(record.id, { status: 'submitted' })
      }
    }

    return deals
  }

  private async seedNegotiations(
    lands: Map<string, LandRecord>,
    deals: Map<string, number>,
    acquisitionId: string,
    today: DateTime
  ) {
    const service = new NegotiationService()

    for (const [index, item] of LANDS.entries()) {
      if (!item.negotiation) continue
      const land = lands.get(item.key)!
      const target = deals.get(item.key) ?? money(land.areaM2 * 10_500)
      const offer = money(target * 0.9)
      const counter = money(target * 1.12)

      const record = await service.create(
        {
          landId: land.id,
          status: 'in_progress',
          round: 1,
          offerAmount: offer,
          counterAmount: counter,
          scheduledAt: today.minus({ days: 15 - index }).toISODate(),
          negotiatorId: acquisitionId,
          notes: 'Negosiasi demo bersama pemilik dan pendamping.',
        },
        acquisitionId
      )

      if (item.negotiation === 'agreed') {
        await service.agree(record.id, target, today.minus({ days: 5 - index }).toISODate())
      }
    }
  }

  private async seedPayments(
    lands: Map<string, LandRecord>,
    deals: Map<string, number>,
    acquisitionId: string,
    executiveId: string,
    today: DateTime
  ) {
    const service = new PaymentService()

    for (const [index, item] of LANDS.entries()) {
      if (item.negotiation === 'agreed') {
        const land = lands.get(item.key)!
        const total = deals.get(item.key) ?? money(land.areaM2 * 10_500)
        const first = money(total * 0.5)
        const second = total - first

        for (const [term, amount] of [
          ['Termin 1 (Uang Muka)', first],
          ['Termin 2 (Pelunasan)', second],
        ] as const) {
          const payment = await service.create(
            {
              landId: land.id,
              status: 'planned',
              term,
              amount,
              dueDate: today.minus({ days: term.includes('1') ? 12 : 2 }).toISODate(),
              notes: 'Pembayaran kompensasi demo.',
            },
            acquisitionId
          )
          await service.approve(payment.id, executiveId)
          await service.pay(payment.id, {
            paidAt: today
              .minus({ days: term.includes('1') ? 10 : 9 })
              .toISO({ suppressMilliseconds: true }),
            paymentMethod: 'Transfer Bank',
            referenceNumber: `TRX-DEMO-${item.code}-${term.includes('1') ? '1' : '2'}`,
          })
        }
      } else if (item.negotiation === 'in_progress') {
        const land = lands.get(item.key)!
        const total = deals.get(item.key) ?? money(land.areaM2 * 10_500)
        const payment = await service.create(
          {
            landId: land.id,
            status: 'planned',
            term: 'Termin 1 (DP)',
            amount: money(total * 0.3),
            dueDate: today.plus({ days: index + 10 }).toISODate(),
            notes: 'Menunggu kesepakatan akhir negosiasi.',
          },
          acquisitionId
        )
        if (item.key === 'L3') {
          await service.approve(payment.id, executiveId)
        }
      }
    }
  }

  private async seedIssues(
    projects: Project[],
    lands: Map<string, LandRecord>,
    acquisitionId: string,
    legalId: string
  ) {
    const service = new IssueService()

    await service.create(
      {
        projectId: projects[0].id,
        landId: lands.get('L3')!.id,
        category: 'boundary',
        severity: 'high',
        status: 'in_progress',
        title: 'Patok batas sisi timur bergeser',
        description:
          'Patok batas bergeser sekitar dua meter dan perlu diukur ulang bersama pemilik.',
        assignedTo: acquisitionId,
      },
      acquisitionId
    )

    await service.create(
      {
        projectId: projects[1].id,
        landId: lands.get('L7')!.id,
        category: 'ownership',
        severity: 'critical',
        status: 'open',
        title: 'Dua ahli waris mengklaim bidang yang sama',
        description:
          'Bidang diklaim oleh dua ahli waris. Diperlukan verifikasi dokumen kepemilikan.',
        assignedTo: legalId,
      },
      legalId
    )

    const resolved = await service.create(
      {
        projectId: projects[0].id,
        landId: lands.get('L5')!.id,
        category: 'social',
        severity: 'medium',
        status: 'in_progress',
        title: 'Permintaan ganti rugi tanaman',
        description: 'Pemilik meminta ganti rugi tanaman produktif di atas bidang.',
        assignedTo: acquisitionId,
      },
      acquisitionId
    )
    await service.update(resolved.id, {
      status: 'resolved',
      resolution: 'Kesepakatan ganti rugi tanaman dicapai dan dibayarkan bersama termin pertama.',
    })

    await service.create(
      {
        projectId: projects[1].id,
        landId: null,
        category: 'environment',
        severity: 'low',
        status: 'open',
        title: 'Debu proyek mengganggu permukiman',
        description: 'Perlu penyiraman jalan akses dan pembatasan jam pengangkutan material.',
        assignedTo: acquisitionId,
      },
      acquisitionId
    )
  }

  private async seedInstructions(
    projects: Project[],
    users: Record<UserRole, User>,
    today: DateTime
  ) {
    const service = new InstructionService()

    const acquisitionInstruction = await service.create(
      {
        projectId: projects[0].id,
        recipientRole: 'acquisition_team',
        priority: 'high',
        title: 'Percepat negosiasi bidang DEMO-L-03',
        body: 'Selesaikan negosiasi sebelum akhir bulan dan laporkan hasilnya di rapat mingguan.',
        dueDate: today.plus({ days: 7 }).toISODate(),
      },
      users.executive.id
    )
    await service.acknowledge(acquisitionInstruction.id, {
      id: users.acquisition_team.id,
      role: 'acquisition_team',
    })

    await service.create(
      {
        projectId: projects[1].id,
        recipientRole: 'surveyor',
        priority: 'normal',
        title: 'Lengkapi survei bidang DEMO-L-09',
        body: 'Bidang baru perlu diukur agar dapat masuk proses penilaian.',
        dueDate: today.plus({ days: 10 }).toISODate(),
      },
      users.executive.id
    )

    const legalInstruction = await service.create(
      {
        projectId: projects[0].id,
        recipientRole: 'legal',
        priority: 'high',
        title: 'Verifikasi sertifikat bidang DEMO-L-04',
        body: 'Cocokkan luas sertifikat dengan hasil pengukuran sebelum penilaian disetujui.',
        dueDate: today.plus({ days: 3 }).toISODate(),
      },
      users.executive.id
    )
    await service.complete(legalInstruction.id, {
      id: users.legal.id,
      role: 'legal',
    })
  }

  private async seedDocuments(lands: Map<string, LandRecord>, legalUserId: string) {
    const service = new DocumentService()
    const targets = [
      {
        key: 'L1',
        number: 'SHM-DEMO-01',
        issuedAt: '2025-06-15',
        issuer: 'Kantor Pertanahan Gresik',
      },
      {
        key: 'L2',
        number: 'SHM-DEMO-02',
        issuedAt: '2025-07-10',
        issuer: 'Kantor Pertanahan Gresik',
      },
      {
        key: 'L6',
        number: 'SHM-DEMO-06',
        issuedAt: '2025-08-20',
        issuer: 'Kantor Pertanahan Sidoarjo',
      },
    ]

    for (const target of targets) {
      const land = lands.get(target.key)!
      try {
        const pdf = buildDemoPdf([
          'SERTIFIKAT HAK MILIK',
          `Nomor: ${target.number}`,
          `Bidang: ${land.code}`,
          `Pemilik: ${land.ownerName ?? 'Pemilik'}`,
          `Luas: ${Math.round(land.areaM2)} m2`,
          `Penerbit: ${target.issuer}`,
          'Dokumen contoh untuk demo aplikasi Tanakra.',
        ])

        await service.create(
          {
            landId: land.id,
            category: 'certificate',
            title: `Sertifikat Hak Milik ${land.code}`,
            documentNumber: target.number,
            issuer: target.issuer,
            issuedAt: target.issuedAt,
            fileName: `sertifikat-${land.code.toLowerCase()}.pdf`,
            mimeType: 'application/pdf',
            uploadedBy: legalUserId,
          },
          pdf
        )
      } catch (error) {
        console.log(
          `Dokumen demo ${target.number} dilewati: ${
            error instanceof Error ? error.message : 'penyimpanan tidak tersedia'
          }`
        )
      }
    }
  }
}
