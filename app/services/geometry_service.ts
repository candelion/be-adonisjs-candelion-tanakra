import TanakraException from '#exceptions/tanakra_exception'

export type Position = [number, number]
export type PolygonCoordinates = Position[][]
export type MultiPolygonCoordinates = PolygonCoordinates[]

export interface NormalizedGeometry {
  type: 'MultiPolygon'
  coordinates: MultiPolygonCoordinates
}

const MAX_RING_POINTS = 5_000
const MAX_TOTAL_POINTS = 20_000
const MAX_COORDINATE_PRECISION = 7

function invalid(reason: string): never {
  throw new TanakraException('messages.lands.invalid_geometry', {
    status: 422,
    code: 'E_INVALID_GEOMETRY',
    params: { reason },
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizePosition(raw: unknown, label: string): Position {
  if (!Array.isArray(raw) || raw.length < 2) {
    invalid(`${label} harus berupa pasangan [bujur, lintang]`)
  }

  const longitude = raw[0]
  const latitude = raw[1]

  if (typeof longitude !== 'number' || !Number.isFinite(longitude)) {
    invalid(`${label} memiliki nilai bujur yang tidak valid`)
  }
  if (typeof latitude !== 'number' || !Number.isFinite(latitude)) {
    invalid(`${label} memiliki nilai lintang yang tidak valid`)
  }
  if (longitude < -180 || longitude > 180) {
    invalid(`${label} memiliki bujur di luar rentang -180 sampai 180`)
  }
  if (latitude < -90 || latitude > 90) {
    invalid(`${label} memiliki lintang di luar rentang -90 sampai 90`)
  }

  const factor = 10 ** MAX_COORDINATE_PRECISION
  return [Math.round(longitude * factor) / factor, Math.round(latitude * factor) / factor]
}

function normalizeRing(raw: unknown, label: string): Position[] {
  if (!Array.isArray(raw)) {
    invalid(`${label} harus berupa daftar koordinat`)
  }
  if (raw.length < 3) {
    invalid(`${label} harus memiliki minimal 3 titik`)
  }

  const positions = raw.map((position, index) =>
    normalizePosition(position, `${label} titik ke-${index + 1}`)
  )

  const first = positions[0]
  const last = positions[positions.length - 1]
  if (first[0] !== last[0] || first[1] !== last[1]) {
    positions.push([first[0], first[1]])
  }

  if (positions.length < 4) {
    invalid(`${label} harus menutup kembali ke titik awal`)
  }
  if (positions.length > MAX_RING_POINTS + 1) {
    invalid(`${label} melebihi batas ${MAX_RING_POINTS} titik`)
  }

  const distinct = new Set(positions.slice(0, -1).map(([lng, lat]) => `${lng},${lat}`))
  if (distinct.size < 3) {
    invalid(`${label} harus memiliki minimal 3 titik yang berbeda`)
  }

  return positions
}

function normalizePolygon(raw: unknown, label: string): PolygonCoordinates {
  if (!Array.isArray(raw) || raw.length === 0) {
    invalid(`${label} harus memiliki satu cincin luar`)
  }

  return raw.map((ring, index) =>
    normalizeRing(ring, index === 0 ? `${label} cincin luar` : `${label} lubang ke-${index}`)
  )
}

/**
 * Menerima geometri GeoJSON (Polygon/MultiPolygon atau Feature) dan
 * mengembalikannya sebagai MultiPolygon yang sudah divalidasi.
 *
 * Validasi di sini bersifat struktural. Keabsahan geometri (misalnya garis
 * yang saling memotong) diperiksa PostGIS sebelum data disimpan.
 */
export function normalizeGeometry(input: unknown): NormalizedGeometry {
  if (!isRecord(input)) {
    invalid('geometri harus berupa objek GeoJSON')
  }

  const source = input.type === 'Feature' ? input.geometry : input
  if (!isRecord(source)) {
    invalid('fitur tidak memiliki geometri')
  }

  let polygons: unknown[]

  if (source.type === 'Polygon') {
    polygons = [source.coordinates]
  } else if (source.type === 'MultiPolygon') {
    if (!Array.isArray(source.coordinates) || source.coordinates.length === 0) {
      invalid('MultiPolygon harus memiliki minimal satu poligon')
    }
    polygons = source.coordinates
  } else {
    invalid('geometri harus bertipe Polygon atau MultiPolygon')
  }

  const coordinates = polygons.map((polygon, index) =>
    normalizePolygon(polygon, `Poligon ke-${index + 1}`)
  )

  const totalPoints = coordinates.reduce(
    (total, polygon) => total + polygon.reduce((sum, ring) => sum + ring.length, 0),
    0
  )
  if (totalPoints > MAX_TOTAL_POINTS) {
    invalid(`geometri melebihi batas ${MAX_TOTAL_POINTS} titik`)
  }

  return { type: 'MultiPolygon', coordinates }
}

export function geometryJson(input: unknown): string {
  return JSON.stringify(normalizeGeometry(input))
}

/** Mengubah geometri tersimpan (hasil ST_AsGeoJSON) menjadi objek GeoJSON. */
export function parseStoredGeometry(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'string') return null
  try {
    const parsed = JSON.parse(value) as unknown
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}
