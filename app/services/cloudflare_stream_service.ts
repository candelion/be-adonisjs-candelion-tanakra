import crypto from 'node:crypto'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import Company from '#models/company'
import Lesson from '#models/lesson'
import MediaUsageLog from '#models/media_usage_log'
import VexoraException from '#exceptions/vexora_exception'
import { parseYoutubeUrl } from '#services/youtube_service'
import QueueService from '#services/queue_service'
import { REEL_MAX_DURATION_SECONDS, type VideoFormat } from '../types/vexora.js'

export interface CloudflareDirectUploadResult {
  uploadUrl: string
  streamVideoUid: string
  videoFormat: VideoFormat
  maxDurationSeconds: number
  remainingVideoSeconds: number
}

export interface CloudflareDeleteResult {
  deletedFromCloudflare: boolean
  videoSource: 'cloudflare_stream' | 'youtube'
  streamVideoUid: string | null
  youtubeVideoId: string | null
  releasedVideoSeconds: number
  releasedVideoCount: number
  releasedReelCount: number
}

export interface CloudflareWebhookPayload {
  uid: string
  readyToStream: boolean
  status?: {
    state?: string
    errorReasonCode?: string
    errorReasonText?: string
  }
  duration?: number
  input?: {
    width?: number
    height?: number
  }
  meta?: {
    companyId?: string
    lessonId?: string
    actorUserId?: string
    videoFormat?: VideoFormat
  }
}

export default class CloudflareStreamService {
  private getCredentials() {
    const accountId = env.get('CLOUDFLARE_ACCOUNT_ID')
    const apiToken = env.get('CLOUDFLARE_STREAM_API_TOKEN')
    const subdomain =
      env.get('CLOUDFLARE_CUSTOMER_SUBDOMAIN') ??
      env.get('CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN') ??
      'customer-pn80qzvhc003bpmk.cloudflarestream.com'

    return { accountId, apiToken, subdomain }
  }

  /**
   * Hard Video Quota Check: rejects new uploads when company video duration is exhausted
   * or when the incoming video duration would exceed remaining company quota.
   */
  assertVideoQuotaAvailable(company: Company, incomingSeconds = 1) {
    const used = Number(company.usedVideoSeconds)
    const max = Number(company.maxVideoSeconds)
    const needed = Math.max(1, Math.ceil(incomingSeconds))

    if (used >= max || used + needed > max) {
      throw new VexoraException('messages.quota.video_exceeded', {
        status: 402,
        code: 'E_VIDEO_QUOTA_EXCEEDED',
        params: {
          usedMinutes: Number((used / 60).toFixed(1)),
          maxMinutes: Number((max / 60).toFixed(1)),
        },
      })
    }
  }

  /**
   * Enforces the strict 2-minute (120 seconds) ceiling for Portrait Short Reels.
   */
  assertReelDurationLimit(videoFormat: VideoFormat, durationSeconds?: number) {
    if (
      videoFormat === 'reel' &&
      durationSeconds !== undefined &&
      durationSeconds > REEL_MAX_DURATION_SECONDS
    ) {
      throw new VexoraException('messages.media.reel_duration_exceeded', {
        status: 422,
        code: 'E_REEL_DURATION_EXCEEDED',
        params: {
          maxSeconds: REEL_MAX_DURATION_SECONDS,
          maxMinutes: REEL_MAX_DURATION_SECONDS / 60,
        },
      })
    }
  }

  /**
   * Permanently deletes a video object from Cloudflare Stream storage via REST API:
   * `DELETE /client/v4/accounts/{account_id}/stream/{stream_video_uid}`
   */
  async deleteVideoFromCloudflare(streamVideoUid: string): Promise<boolean> {
    const { accountId, apiToken } = this.getCredentials()

    // Skip remote call for local dev/seeded placeholder UIDs
    if (
      !accountId ||
      !apiToken ||
      streamVideoUid.startsWith('dev_') ||
      streamVideoUid.startsWith('demo_')
    ) {
      return false
    }

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/${encodeURIComponent(streamVideoUid)}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${apiToken}`,
        },
      }
    )

    // 200/204 = deleted; 404 = already deleted on Cloudflare storage
    if (response.ok || response.status === 204 || response.status === 404) {
      return true
    }

    throw new VexoraException('messages.media.cloudflare_delete_failed', {
      status: 502,
      code: 'E_CLOUDFLARE_STREAM_DELETE_FAILED',
    })
  }

  /**
   * Deletes the video attached to a lesson (either Cloudflare Stream upload OR YouTube link).
   * For Cloudflare Stream uploads, deletes remote media, refunds `companies.used_video_seconds`,
   * decrements `companies.uploaded_videos_count` & `uploaded_reels_count`, updates `courses.total_duration_seconds`,
   * and logs a `release` entry in `media_usage_logs`.
   */
  async deleteLessonVideo(
    lesson: Lesson,
    actorUserId: string | null
  ): Promise<CloudflareDeleteResult> {
    if (!lesson.streamVideoUid && !lesson.youtubeVideoId) {
      throw new VexoraException('messages.media.no_video_attached', {
        status: 404,
        code: 'E_NO_VIDEO_ATTACHED',
      })
    }

    const isYoutubeOnly = !lesson.streamVideoUid && Boolean(lesson.youtubeVideoId)
    const uidToDelete = lesson.streamVideoUid
    const youtubeIdToDelete = lesson.youtubeVideoId
    const deletedFromCloudflare = uidToDelete
      ? await this.deleteVideoFromCloudflare(uidToDelete)
      : false

    let releasedSeconds = 0
    let releasedVideoCount = 0
    let releasedReelCount = 0

    await db.transaction(async (trx) => {
      const lockedLesson = await Lesson.query({ client: trx })
        .where('id', lesson.id)
        .forUpdate()
        .firstOrFail()

      const previousDuration = Number(lockedLesson.videoDurationSeconds || 0)
      const wasDeducted = Boolean(lockedLesson.videoQuotaDeducted)
      const wasReel = lockedLesson.videoFormat === 'reel'

      releasedSeconds = wasDeducted ? previousDuration : 0
      releasedVideoCount = wasDeducted ? 1 : 0
      releasedReelCount = wasDeducted && wasReel ? 1 : 0

      lockedLesson.videoSource = null
      lockedLesson.videoFormat = 'standard'
      lockedLesson.streamVideoUid = null
      lockedLesson.streamVideoStatus = null
      lockedLesson.youtubeUrl = null
      lockedLesson.youtubeVideoId = null
      lockedLesson.videoAspectRatio = null
      lockedLesson.videoWidth = null
      lockedLesson.videoHeight = null
      lockedLesson.videoDurationSeconds = 0
      lockedLesson.videoQuotaDeducted = false
      await lockedLesson.useTransaction(trx).save()

      if (previousDuration > 0) {
        await trx.rawQuery(
          `UPDATE courses
           SET total_duration_seconds = GREATEST(0, total_duration_seconds - ?)
           WHERE id = ?`,
          [previousDuration, lockedLesson.courseId]
        )
      }

      if (releasedSeconds > 0 || releasedVideoCount > 0) {
        await trx.rawQuery(
          `UPDATE companies
           SET
             used_video_seconds = GREATEST(0, used_video_seconds - ?),
             uploaded_videos_count = GREATEST(0, uploaded_videos_count - ?),
             uploaded_reels_count = GREATEST(0, uploaded_reels_count - ?)
           WHERE id = ?`,
          [releasedSeconds, releasedVideoCount, releasedReelCount, lockedLesson.companyId]
        )
      }

      if (uidToDelete) {
        await MediaUsageLog.create(
          {
            companyId: lockedLesson.companyId,
            actorUserId,
            mediaProvider: 'cloudflare_stream',
            operation: 'release',
            videoSecondsDelta: -releasedSeconds,
            storageBytesDelta: 0,
            videoCountDelta: -releasedVideoCount,
            fileCountDelta: 0,
            assetReference: uidToDelete,
            idempotencyKey: `cf_stream:delete:${uidToDelete}:${Date.now()}`,
            metadata: {
              lessonId: lockedLesson.id,
              courseId: lockedLesson.courseId,
              videoFormat: wasReel ? 'reel' : 'standard',
              deletedFromCloudflare,
              releasedSeconds,
              releasedVideoCount,
              releasedReelCount,
            },
          },
          { client: trx }
        )
      }
    })

    return {
      deletedFromCloudflare,
      videoSource: isYoutubeOnly ? 'youtube' : 'cloudflare_stream',
      streamVideoUid: uidToDelete,
      youtubeVideoId: youtubeIdToDelete,
      releasedVideoSeconds: releasedSeconds,
      releasedVideoCount,
      releasedReelCount,
    }
  }

  /**
   * Generates a Cloudflare Stream Direct Creator Upload URL for either a regular video (`standard`)
   * or a Portrait Short Reel (`reel`, strictly capped at 120 seconds / 2 minutes).
   * Automatically cleans up any previously attached video before issuing a replacement upload.
   */
  async createDirectUploadUrl(
    company: Company,
    lesson: Lesson,
    actorUserId: string,
    options: {
      videoFormat?: VideoFormat
      maxDurationSeconds?: number
      estimatedDurationSeconds?: number
      videoWidth?: number
      videoHeight?: number
    } = {}
  ): Promise<CloudflareDirectUploadResult> {
    const videoFormat: VideoFormat = options.videoFormat ?? 'standard'
    this.assertReelDurationLimit(videoFormat, options.estimatedDurationSeconds)

    // Pre-check quota accounting for any existing video duration that will be freed on replace
    // BEFORE deleting the existing video so a quota failure never destroys existing media
    const incomingDuration = options.estimatedDurationSeconds ?? 1
    const refundableSeconds = lesson.videoQuotaDeducted
      ? Number(lesson.videoDurationSeconds || 0)
      : 0
    const projectedNetDelta = Math.max(1, Math.ceil(incomingDuration) - refundableSeconds)
    if (Number(company.usedVideoSeconds) - refundableSeconds + Math.ceil(incomingDuration) > Number(company.maxVideoSeconds)) {
      this.assertVideoQuotaAvailable(company, projectedNetDelta)
    }

    // Clean up any previously attached video (Cloudflare Stream or YouTube) once quota is verified
    if (lesson.streamVideoUid || lesson.youtubeVideoId) {
      await this.deleteLessonVideo(lesson, actorUserId)
      await lesson.refresh()
      await company.refresh()
    }

    this.assertVideoQuotaAvailable(company, incomingDuration)

    const remaining = company.remainingVideoSeconds
    const requestedMax =
      videoFormat === 'reel'
        ? Math.min(options.maxDurationSeconds ?? REEL_MAX_DURATION_SECONDS, REEL_MAX_DURATION_SECONDS)
        : (options.maxDurationSeconds ?? 3600)

    const effectiveMaxDuration =
      videoFormat === 'reel'
        ? Math.max(1, Math.min(REEL_MAX_DURATION_SECONDS, requestedMax, remaining))
        : Math.max(1, Math.min(requestedMax, remaining))

    const { accountId, apiToken } = this.getCredentials()
    const hasSigningKeys = Boolean(
      env.get('CLOUDFLARE_STREAM_SIGNING_KEY_ID') &&
      env.get('CLOUDFLARE_STREAM_SIGNING_PRIVATE_KEY')
    )

    let uploadUrl: string
    let streamVideoUid: string

    if (accountId && apiToken) {
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/direct_upload`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            maxDurationSeconds: effectiveMaxDuration,
            requireSignedURLs: hasSigningKeys,
            meta: {
              companyId: company.id,
              lessonId: lesson.id,
              actorUserId,
              videoFormat,
            },
          }),
        }
      )

      const data = (await response.json()) as {
        success: boolean
        result?: { uploadURL: string; uid: string }
        errors?: { message: string }[]
      }

      if (!response.ok || !data.success || !data.result) {
        throw new Error(
          `Cloudflare Stream Direct Upload failed: ${data.errors?.[0]?.message ?? response.statusText}`
        )
      }

      uploadUrl = data.result.uploadURL
      streamVideoUid = data.result.uid
    } else {
      streamVideoUid = `dev_${videoFormat}_${crypto.randomBytes(10).toString('hex')}`
      uploadUrl = `https://upload.videodelivery.net/direct/${streamVideoUid}`
    }

    lesson.videoSource = 'cloudflare_stream'
    lesson.videoFormat = videoFormat
    lesson.videoAspectRatio = videoFormat === 'reel' ? '9:16' : '16:9'
    lesson.videoWidth = options.videoWidth ?? (videoFormat === 'reel' ? 1080 : 1920)
    lesson.videoHeight = options.videoHeight ?? (videoFormat === 'reel' ? 1920 : 1080)
    lesson.streamVideoUid = streamVideoUid
    lesson.streamVideoStatus = 'pending_upload'
    lesson.youtubeUrl = null
    lesson.youtubeVideoId = null
    lesson.videoQuotaDeducted = false
    await lesson.save()

    return {
      uploadUrl,
      streamVideoUid,
      videoFormat,
      maxDurationSeconds: effectiveMaxDuration,
      remainingVideoSeconds: remaining,
    }
  }

  /**
   * Idempotently confirms an uploaded video's duration right after upload completes
   * (or from local dev upload flow), atomically deducting `companies.used_video_seconds`
   * and incrementing `uploaded_videos_count` (+ `uploaded_reels_count` for reels).
   */
  async confirmVideoUpload(params: {
    company: Company
    lesson: Lesson
    actorUserId: string
    durationSeconds: number
    videoWidth?: number
    videoHeight?: number
  }) {
    const durationSeconds = Math.max(1, Math.ceil(params.durationSeconds))
    this.assertReelDurationLimit(params.lesson.videoFormat, durationSeconds)

    if (!params.lesson.streamVideoUid) {
      throw new VexoraException('messages.media.no_video_attached', {
        status: 404,
        code: 'E_NO_VIDEO_ATTACHED',
      })
    }

    await db.transaction(async (trx) => {
      const lockedLesson = await Lesson.query({ client: trx })
        .where('id', params.lesson.id)
        .forUpdate()
        .firstOrFail()

      const lockedCompany = await Company.query({ client: trx })
        .where('id', lockedLesson.companyId)
        .forUpdate()
        .firstOrFail()

      const previousDuration = lockedLesson.videoQuotaDeducted
        ? Number(lockedLesson.videoDurationSeconds || 0)
        : 0
      const deltaSeconds = durationSeconds - previousDuration

      if (deltaSeconds > 0) {
        this.assertVideoQuotaAvailable(lockedCompany, deltaSeconds)
      }

      const isFirstDeduction = !lockedLesson.videoQuotaDeducted
      const videoCountDelta = isFirstDeduction ? 1 : 0
      const reelCountDelta = isFirstDeduction && lockedLesson.videoFormat === 'reel' ? 1 : 0

      lockedLesson.videoDurationSeconds = durationSeconds
      lockedLesson.streamVideoStatus = 'ready'
      lockedLesson.videoQuotaDeducted = true
      if (params.videoWidth) lockedLesson.videoWidth = params.videoWidth
      if (params.videoHeight) lockedLesson.videoHeight = params.videoHeight
      await lockedLesson.useTransaction(trx).save()

      if (deltaSeconds !== 0 || videoCountDelta !== 0) {
        await trx.rawQuery(
          `UPDATE companies
           SET
             used_video_seconds = GREATEST(0, used_video_seconds + ?),
             uploaded_videos_count = GREATEST(0, uploaded_videos_count + ?),
             uploaded_reels_count = GREATEST(0, uploaded_reels_count + ?)
           WHERE id = ?`,
          [deltaSeconds, videoCountDelta, reelCountDelta, lockedLesson.companyId]
        )

        if (deltaSeconds !== 0) {
          await trx.rawQuery(
            `UPDATE courses
             SET total_duration_seconds = GREATEST(0, total_duration_seconds + ?)
             WHERE id = ?`,
            [deltaSeconds, lockedLesson.courseId]
          )
        }

        const idempotencyKey = isFirstDeduction
          ? `cf_stream:confirm:${lockedLesson.streamVideoUid}`
          : `cf_stream:adjust:${lockedLesson.streamVideoUid}:${durationSeconds}`

        const existingLog = await MediaUsageLog.query({ client: trx })
          .where('idempotency_key', idempotencyKey)
          .first()

        if (!existingLog) {
          await MediaUsageLog.create(
            {
              companyId: lockedLesson.companyId,
              actorUserId: params.actorUserId,
              mediaProvider: 'cloudflare_stream',
              operation: deltaSeconds >= 0 ? 'consume' : 'release',
              videoSecondsDelta: deltaSeconds,
              storageBytesDelta: 0,
              videoCountDelta,
              fileCountDelta: 0,
              assetReference: lockedLesson.streamVideoUid!,
              idempotencyKey,
              metadata: {
                lessonId: lockedLesson.id,
                courseId: lockedLesson.courseId,
                videoFormat: lockedLesson.videoFormat,
                durationSeconds,
              },
            },
            { client: trx }
          )
        }
      }
    })

    await params.lesson.refresh()
    await params.company.refresh()

    return {
      lesson: params.lesson,
      company: params.company,
    }
  }

  /**
   * Attaches a validated YouTube link (standard video or YouTube Shorts) to a lesson.
   * Consumes 0 company video minutes quota. If the lesson previously had an uploaded
   * Cloudflare Stream video, it is automatically deleted and its quota refunded.
   */
  async attachYoutubeVideo(params: {
    lesson: Lesson
    actorUserId: string
    youtubeUrl: string
    videoFormat?: VideoFormat
    durationSeconds?: number
  }) {
    const parsed = parseYoutubeUrl(params.youtubeUrl)
    const resolvedFormat: VideoFormat = params.videoFormat ?? parsed.detectedFormat
    const durationSeconds = Math.max(0, Math.ceil(params.durationSeconds ?? 0))

    // If a Cloudflare Stream video was previously attached, delete and refund its quota first
    if (params.lesson.streamVideoUid) {
      await this.deleteLessonVideo(params.lesson, params.actorUserId)
      await params.lesson.refresh()
    }

    await db.transaction(async (trx) => {
      const lockedLesson = await Lesson.query({ client: trx })
        .where('id', params.lesson.id)
        .forUpdate()
        .firstOrFail()

      const previousDuration = Number(lockedLesson.videoDurationSeconds || 0)
      const deltaSeconds = durationSeconds - previousDuration

      lockedLesson.videoSource = 'youtube'
      lockedLesson.videoFormat = resolvedFormat
      lockedLesson.videoAspectRatio = resolvedFormat === 'reel' ? '9:16' : '16:9'
      lockedLesson.youtubeUrl = parsed.canonicalUrl
      lockedLesson.youtubeVideoId = parsed.videoId
      lockedLesson.streamVideoUid = null
      lockedLesson.streamVideoStatus = null
      lockedLesson.videoDurationSeconds = durationSeconds
      lockedLesson.videoQuotaDeducted = false
      await lockedLesson.useTransaction(trx).save()

      if (deltaSeconds !== 0) {
        await trx.rawQuery(
          `UPDATE courses
           SET total_duration_seconds = GREATEST(0, total_duration_seconds + ?)
           WHERE id = ?`,
          [deltaSeconds, lockedLesson.courseId]
        )
      }
    })

    await params.lesson.refresh()

    return {
      lesson: params.lesson,
      youtube: parsed,
    }
  }

  /**
   * Generates an RS256 Signed Playback Token (when signing keys are configured)
   * and adaptive HLS (`.m3u8`) + iframe playback URLs using `CLOUDFLARE_CUSTOMER_SUBDOMAIN`.
   */
  generateSignedPlayback(streamVideoUid: string, expiresInSeconds = 3600) {
    const keyId = env.get('CLOUDFLARE_STREAM_SIGNING_KEY_ID')
    const privateKeyBase64 = env.get('CLOUDFLARE_STREAM_SIGNING_PRIVATE_KEY')
    const { subdomain } = this.getCredentials()

    const exp = Math.floor(Date.now() / 1000) + expiresInSeconds
    let token = streamVideoUid

    if (keyId && privateKeyBase64) {
      const header = Buffer.from(JSON.stringify({ alg: 'RS256', kid: keyId })).toString('base64url')
      const payload = Buffer.from(
        JSON.stringify({
          sub: streamVideoUid,
          kid: keyId,
          exp,
          accessRules: [{ type: 'any', action: 'allow' }],
        })
      ).toString('base64url')

      const privateKeyPem = Buffer.from(privateKeyBase64, 'base64').toString('utf8')
      const signer = crypto.createSign('RSA-SHA256')
      signer.update(`${header}.${payload}`)
      const signature = signer.sign(privateKeyPem, 'base64url')
      token = `${header}.${payload}.${signature}`
    }

    return {
      streamVideoUid,
      token,
      expiresAt: new Date(exp * 1000).toISOString(),
      hlsUrl: `https://${subdomain}/${token}/manifest/video.m3u8`,
      iframeUrl: `https://${subdomain}/${token}/iframe`,
    }
  }

  /**
   * Verifies Cloudflare Stream Webhook HMAC-SHA256 signature (`Webhook-Signature` header)
   * with 5-minute replay-attack protection. Fails closed in production when secret is unset.
   */
  verifyWebhookSignature(rawBody: string, signatureHeader?: string): boolean {
    const secret = env.get('CLOUDFLARE_STREAM_WEBHOOK_SECRET')
    if (!secret) {
      return app.inDev
    }
    if (!signatureHeader) {
      return false
    }

    const parts = Object.fromEntries(
      signatureHeader.split(',').map((pair) => {
        const [k, v] = pair.split('=')
        return [k?.trim(), v?.trim()]
      })
    )

    if (!parts.time || !parts.sig1) {
      return false
    }

    // Reject replayed webhook payloads older than 5 minutes
    const timestampSeconds = Number(parts.time)
    const nowSeconds = Math.floor(Date.now() / 1000)
    if (!Number.isFinite(timestampSeconds) || Math.abs(nowSeconds - timestampSeconds) > 300) {
      return false
    }

    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${parts.time}.${rawBody}`)
      .digest('hex')

    const sigBuffer = Buffer.from(parts.sig1, 'hex')
    const expectedBuffer = Buffer.from(expected, 'hex')

    if (sigBuffer.length !== expectedBuffer.length) {
      return false
    }
    return crypto.timingSafeEqual(sigBuffer, expectedBuffer)
  }

  /**
   * Idempotent Cloudflare Stream Webhook processor:
   * Syncs actual transcoded video duration (seconds) & dimensions onto `lessons`,
   * enforces the 120s limit on Reels, and atomically deducts or reconciles quota
   * on `companies.used_video_seconds` and `uploaded_videos_count` without double-counting.
   */
  async handleWebhookEvent(payload: CloudflareWebhookPayload) {
    const lesson = await Lesson.query().where('stream_video_uid', payload.uid).first()
    if (!lesson) {
      return { handled: false, reason: 'lesson_not_found' }
    }

    const state = payload.status?.state
    if (state === 'error') {
      lesson.streamVideoStatus = 'error'
      await lesson.save()
      return { handled: true, status: 'error' }
    }

    if (!payload.readyToStream) {
      lesson.streamVideoStatus = 'processing'
      await lesson.save()
      return { handled: true, status: 'processing' }
    }

    const durationSeconds = Math.max(1, Math.ceil(payload.duration ?? 0))

    // Enforce strict 2-minute (120s) limit on Short Reels even if client bypassed pre-check
    if (lesson.videoFormat === 'reel' && durationSeconds > REEL_MAX_DURATION_SECONDS) {
      await this.deleteLessonVideo(lesson, payload.meta?.actorUserId ?? null)
      lesson.streamVideoStatus = 'error'
      await lesson.save()
      return {
        handled: true,
        status: 'rejected_reel_duration_exceeded',
        lessonId: lesson.id,
        durationSeconds,
      }
    }

    const idempotencyKey = `cf_stream:ready:${payload.uid}`

    await db.transaction(async (trx) => {
      const existingLog = await MediaUsageLog.query({ client: trx })
        .where('idempotency_key', idempotencyKey)
        .first()

      if (existingLog) {
        return
      }

      const lockedLesson = await Lesson.query({ client: trx })
        .where('id', lesson.id)
        .forUpdate()
        .firstOrFail()

      const wasAlreadyDeducted = Boolean(lockedLesson.videoQuotaDeducted)
      const previousDuration = wasAlreadyDeducted ? Number(lockedLesson.videoDurationSeconds || 0) : 0
      const deltaSeconds = durationSeconds - previousDuration
      const videoCountDelta = wasAlreadyDeducted ? 0 : 1
      const reelCountDelta = !wasAlreadyDeducted && lockedLesson.videoFormat === 'reel' ? 1 : 0

      lockedLesson.videoDurationSeconds = durationSeconds
      lockedLesson.streamVideoStatus = 'ready'
      lockedLesson.videoQuotaDeducted = true
      if (payload.input?.width) lockedLesson.videoWidth = payload.input.width
      if (payload.input?.height) lockedLesson.videoHeight = payload.input.height
      await lockedLesson.useTransaction(trx).save()

      if (deltaSeconds !== 0 || videoCountDelta !== 0) {
        await trx.rawQuery(
          `UPDATE companies
           SET
             used_video_seconds = GREATEST(0, used_video_seconds + ?),
             uploaded_videos_count = GREATEST(0, uploaded_videos_count + ?),
             uploaded_reels_count = GREATEST(0, uploaded_reels_count + ?)
           WHERE id = ?`,
          [deltaSeconds, videoCountDelta, reelCountDelta, lockedLesson.companyId]
        )

        if (deltaSeconds !== 0) {
          await trx.rawQuery(
            `UPDATE courses
             SET total_duration_seconds = GREATEST(0, total_duration_seconds + ?)
             WHERE id = ?`,
            [deltaSeconds, lockedLesson.courseId]
          )
        }
      }

      await MediaUsageLog.create(
        {
          companyId: lockedLesson.companyId,
          actorUserId: payload.meta?.actorUserId ?? null,
          mediaProvider: 'cloudflare_stream',
          operation: deltaSeconds >= 0 ? 'consume' : 'release',
          videoSecondsDelta: deltaSeconds,
          storageBytesDelta: 0,
          videoCountDelta,
          fileCountDelta: 0,
          assetReference: payload.uid,
          idempotencyKey,
          metadata: {
            lessonId: lockedLesson.id,
            courseId: lockedLesson.courseId,
            videoFormat: lockedLesson.videoFormat,
            durationSeconds,
            reconciledDeltaSeconds: deltaSeconds,
          },
        },
        { client: trx }
      )
    })

    void new QueueService().enqueueNotification({
      kind: 'quota_check',
      companyId: lesson.companyId,
      quotaKind: 'video',
    })

    return {
      handled: true,
      status: 'ready',
      lessonId: lesson.id,
      durationSeconds,
    }
  }
}
