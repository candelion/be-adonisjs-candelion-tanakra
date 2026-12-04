import vine from '@vinejs/vine'

const zoneSchema = vine.number().withoutDecimals().min(1).max(16)

const tm3PointSchema = vine.object({
  x: vine.number(),
  y: vine.number(),
})

const wgs84PointSchema = vine.object({
  longitude: vine.number().min(-180).max(180),
  latitude: vine.number().min(-90).max(90),
})

export const tm3ToWgs84Validator = vine.compile(
  vine.object({
    zone: zoneSchema,
    points: vine.array(tm3PointSchema).minLength(1).maxLength(5_000),
  })
)

export const wgs84ToTm3Validator = vine.compile(
  vine.object({
    zone: zoneSchema.optional(),
    points: vine.array(wgs84PointSchema).minLength(1).maxLength(5_000),
  })
)
