import type { HttpContext } from '@adonisjs/core/http'
import { centralMeridian, tm3ToWgs84, wgs84ToTm3 } from '#services/tm3_service'
import { tm3ToWgs84Validator, wgs84ToTm3Validator } from '#validators/geo'

/**
 * Konversi koordinat TM-3 (dipakai BPN) ke/dari WGS84 untuk peta.
 */
export default class GeoController {
  /**
   * POST /api/v1/geo/tm3/to-wgs84
   */
  async tm3ToWgs84({ request, i18n }: HttpContext) {
    const payload = await request.validateUsing(tm3ToWgs84Validator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const points = payload.points.map((point) => tm3ToWgs84(payload.zone, point))

    return {
      success: true,
      data: {
        zone: payload.zone,
        centralMeridian: centralMeridian(payload.zone),
        points,
      },
    }
  }

  /**
   * POST /api/v1/geo/wgs84/to-tm3
   */
  async wgs84ToTm3({ request, i18n }: HttpContext) {
    const payload = await request.validateUsing(wgs84ToTm3Validator, {
      messagesProvider: i18n.createMessagesProvider(),
    })

    const points = payload.points.map((point) => wgs84ToTm3(point, payload.zone))

    return {
      success: true,
      data: {
        points,
      },
    }
  }
}
