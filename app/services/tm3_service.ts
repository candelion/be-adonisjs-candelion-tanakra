import proj4 from 'proj4'
import TanakraException from '#exceptions/tanakra_exception'

/**
 * Proyeksi TM-3 (Transverse Mercator 3°) yang dipakai BPN.
 *
 * Zona 1 berpusat di 94,5° BT dan setiap zona berikutnya bergeser 3°.
 * Faktor skala 0,9999, false easting 200.000 m, false northing 1.500.000 m.
 */
export const TM3_MIN_ZONE = 1
export const TM3_MAX_ZONE = 16
export const TM3_BASE_LONGITUDE = 94.5
export const TM3_ZONE_WIDTH = 3

const TM3_SCALE_FACTOR = 0.9999
const TM3_FALSE_EASTING = 200_000
const TM3_FALSE_NORTHING = 1_500_000

export interface Wgs84Point {
  longitude: number
  latitude: number
}

export interface Tm3Point {
  x: number
  y: number
}

function assertZone(zone: number): number {
  if (!Number.isInteger(zone) || zone < TM3_MIN_ZONE || zone > TM3_MAX_ZONE) {
    throw new TanakraException('messages.geo.invalid_zone', {
      status: 422,
      code: 'E_INVALID_TM3_ZONE',
      params: { min: TM3_MIN_ZONE, max: TM3_MAX_ZONE },
    })
  }
  return zone
}

export function centralMeridian(zone: number): number {
  return TM3_BASE_LONGITUDE + (assertZone(zone) - 1) * TM3_ZONE_WIDTH
}

/** Zona TM-3 yang paling dekat dengan sebuah bujur. */
export function zoneForLongitude(longitude: number): number {
  const zone = Math.floor((longitude - (TM3_BASE_LONGITUDE - 1.5)) / TM3_ZONE_WIDTH) + 1
  return Math.min(TM3_MAX_ZONE, Math.max(TM3_MIN_ZONE, zone))
}

function definition(zone: number): string {
  return [
    '+proj=tmerc',
    '+lat_0=0',
    `+lon_0=${centralMeridian(zone)}`,
    `+k=${TM3_SCALE_FACTOR}`,
    `+x_0=${TM3_FALSE_EASTING}`,
    `+y_0=${TM3_FALSE_NORTHING}`,
    '+ellps=WGS84',
    '+datum=WGS84',
    '+units=m',
    '+no_defs',
  ].join(' ')
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

/**
 * TM-3 (x = easting, y = northing) → WGS84.
 */
export function tm3ToWgs84(zone: number, point: Tm3Point): Wgs84Point {
  assertZone(zone)

  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new TanakraException('messages.geo.invalid_coordinate', {
      status: 422,
      code: 'E_INVALID_COORDINATE',
    })
  }

  try {
    const [longitude, latitude] = proj4(definition(zone), 'EPSG:4326', [point.x, point.y])
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
      throw new Error('Hasil konversi tidak terbatas')
    }
    return {
      longitude: round(longitude, 7),
      latitude: round(latitude, 7),
    }
  } catch {
    throw new TanakraException('messages.geo.conversion_failed', {
      status: 422,
      code: 'E_TM3_CONVERSION_FAILED',
    })
  }
}

/**
 * WGS84 → TM-3. Jika zona tidak diberikan, zona dipilih dari bujur titik.
 */
export function wgs84ToTm3(point: Wgs84Point, zone?: number): Tm3Point & { zone: number } {
  if (!Number.isFinite(point.longitude) || !Number.isFinite(point.latitude)) {
    throw new TanakraException('messages.geo.invalid_coordinate', {
      status: 422,
      code: 'E_INVALID_COORDINATE',
    })
  }

  const targetZone = zone === undefined ? zoneForLongitude(point.longitude) : assertZone(zone)

  try {
    const [x, y] = proj4('EPSG:4326', definition(targetZone), [point.longitude, point.latitude])
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Hasil konversi tidak terbatas')
    }
    return {
      zone: targetZone,
      x: round(x, 3),
      y: round(y, 3),
    }
  } catch {
    throw new TanakraException('messages.geo.conversion_failed', {
      status: 422,
      code: 'E_TM3_CONVERSION_FAILED',
    })
  }
}
