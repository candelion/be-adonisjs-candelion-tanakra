import crypto from 'node:crypto';
import drive from '@adonisjs/drive/services/main';
import db from '@adonisjs/lucid/services/db';
import env from '#start/env';
import Company from '#models/company';
import MediaUsageLog from '#models/media_usage_log';
import VexoraException from '#exceptions/vexora_exception';
export default class CloudflareR2Service {
    assertStorageQuotaAvailable(company, incomingBytes) {
        const used = Number(company.usedStorageBytes);
        const max = Number(company.maxStorageBytes);
        if (used + incomingBytes > max) {
            const bytesPerGb = 1024 ** 3;
            throw new VexoraException('messages.quota.storage_exceeded', {
                status: 402,
                code: 'E_STORAGE_QUOTA_EXCEEDED',
                params: {
                    usedGb: (used / bytesPerGb).toFixed(2),
                    maxGb: (max / bytesPerGb).toFixed(2),
                },
            });
        }
    }
    async uploadBuffer(params) {
        const sizeBytes = params.buffer.byteLength;
        if (!params.skipQuotaEnforcement) {
            this.assertStorageQuotaAvailable(params.company, sizeBytes);
        }
        const sanitizedName = params.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
        const uniquePrefix = crypto.randomUUID();
        const key = `tenants/${params.company.id}/${params.folder}/${uniquePrefix}-${sanitizedName}`;
        const disk = drive.use();
        await disk.put(key, params.buffer, {
            contentType: params.contentType,
            visibility: 'public',
        });
        if (!params.skipQuotaEnforcement) {
            try {
                await db.transaction(async (trx) => {
                    const lockedCompany = await Company.query({ client: trx })
                        .where('id', params.company.id)
                        .forUpdate()
                        .firstOrFail();
                    this.assertStorageQuotaAvailable(lockedCompany, sizeBytes);
                    await trx.rawQuery(`UPDATE companies
             SET
               used_storage_bytes = used_storage_bytes + ?,
               uploaded_files_count = uploaded_files_count + 1
             WHERE id = ?`, [sizeBytes, params.company.id]);
                    await MediaUsageLog.create({
                        companyId: params.company.id,
                        actorUserId: params.actorUserId ?? null,
                        mediaProvider: 'cloudflare_r2',
                        operation: 'consume',
                        videoSecondsDelta: 0,
                        storageBytesDelta: sizeBytes,
                        videoCountDelta: 0,
                        fileCountDelta: 1,
                        assetReference: key,
                        idempotencyKey: `cf_r2:put:${key}`,
                        metadata: {
                            folder: params.folder,
                            contentType: params.contentType,
                            sizeBytes,
                        },
                    }, { client: trx });
                });
            }
            catch (err) {
                await disk.delete(key).catch(() => { });
                throw err;
            }
        }
        return {
            key,
            url: this.getPublicUrl(key),
            sizeBytes,
        };
    }
    async uploadStream(params) {
        const sizeBytes = Math.max(0, Number(params.sizeBytes || 0));
        if (!params.skipQuotaEnforcement) {
            this.assertStorageQuotaAvailable(params.company, sizeBytes);
        }
        const sanitizedName = params.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
        const uniquePrefix = crypto.randomUUID();
        const key = `tenants/${params.company.id}/${params.folder}/${uniquePrefix}-${sanitizedName}`;
        const disk = drive.use();
        await disk.putStream(key, params.stream, {
            contentType: params.contentType,
            visibility: 'public',
        });
        try {
            await db.transaction(async (trx) => {
                const lockedCompany = await Company.query({ client: trx })
                    .where('id', params.company.id)
                    .forUpdate()
                    .firstOrFail();
                if (!params.skipQuotaEnforcement) {
                    this.assertStorageQuotaAvailable(lockedCompany, sizeBytes);
                }
                await trx.rawQuery(`UPDATE companies
           SET
             used_storage_bytes = used_storage_bytes + ?,
             uploaded_files_count = uploaded_files_count + 1
           WHERE id = ?`, [sizeBytes, params.company.id]);
                await MediaUsageLog.create({
                    companyId: params.company.id,
                    actorUserId: params.actorUserId ?? null,
                    mediaProvider: 'cloudflare_r2',
                    operation: 'consume',
                    videoSecondsDelta: 0,
                    storageBytesDelta: sizeBytes,
                    videoCountDelta: 0,
                    fileCountDelta: 1,
                    assetReference: key,
                    idempotencyKey: `cf_r2:put:${key}`,
                    metadata: {
                        folder: params.folder,
                        contentType: params.contentType,
                        sizeBytes,
                    },
                }, { client: trx });
            });
        }
        catch (err) {
            await disk.delete(key).catch(() => { });
            throw err;
        }
        return {
            key,
            url: this.getPublicUrl(key),
            sizeBytes,
        };
    }
    async deleteAsset(companyId, key, sizeBytes, actorUserId) {
        try {
            const disk = drive.use();
            await disk.delete(key);
        }
        catch {
        }
        const refundBytes = Math.max(0, Number(sizeBytes || 0));
        await db.transaction(async (trx) => {
            await trx.rawQuery(`UPDATE companies
         SET
           used_storage_bytes = GREATEST(0, used_storage_bytes - ?),
           uploaded_files_count = GREATEST(0, uploaded_files_count - 1)
         WHERE id = ?`, [refundBytes, companyId]);
            await MediaUsageLog.create({
                companyId,
                actorUserId: actorUserId ?? null,
                mediaProvider: 'cloudflare_r2',
                operation: 'release',
                videoSecondsDelta: 0,
                storageBytesDelta: -refundBytes,
                videoCountDelta: 0,
                fileCountDelta: -1,
                assetReference: key,
                idempotencyKey: `cf_r2:del:${key}:${Date.now()}`,
                metadata: { sizeBytes: refundBytes },
            }, { client: trx });
        });
    }
    getPublicUrl(key) {
        if (!key)
            return '';
        if (env.get('DRIVE_DISK') === 'fs') {
            return `${env.get('APP_URL').replace(/\/$/, '')}/uploads/${key.replace(/^\//, '')}`;
        }
        const baseUrl = env.get('STORAGE_BASE_URL') ?? env.get('R2_PUBLIC_URL') ?? `${env.get('APP_URL')}/uploads`;
        return `${baseUrl.replace(/\/$/, '')}/${key.replace(/^\//, '')}`;
    }
}
//# sourceMappingURL=cloudflare_r2_service.js.map