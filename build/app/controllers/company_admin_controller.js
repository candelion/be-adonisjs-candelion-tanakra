import crypto from 'node:crypto';
import { DateTime } from 'luxon';
import db from '@adonisjs/lucid/services/db';
import Company from '#models/company';
import SubscriptionPlan from '#models/subscription_plan';
import SubscriptionInvoice from '#models/subscription_invoice';
import GamificationRule from '#models/gamification_rule';
import GamificationLevel from '#models/gamification_level';
import KnowledgeCategory from '#models/knowledge_category';
import User from '#models/user';
import { createCompanyUserValidator, updateCompanySettingsValidator, updateUserRoleValidator, upgradeSubscriptionValidator, upsertGamificationLevelValidator, upsertGamificationRuleValidator, upsertKnowledgeCategoryValidator, } from '#validators/company_admin';
import VexoraException from '#exceptions/vexora_exception';
import XenditService from '#services/xendit_service';
import LeaderboardService from '#services/leaderboard_service';
import { QUOTA_UNIT_PRICE_IDR, REEL_MAX_DURATION_SECONDS, STORAGE_GB_PER_5M_IDR, VIDEO_MINUTES_PER_5M_IDR, } from '../types/vexora.js';
export default class CompanyAdminController {
    xendit = new XenditService();
    leaderboard = new LeaderboardService();
    async getSettings({ tenantCompany }) {
        const company = tenantCompany;
        return {
            success: true,
            data: {
                id: company.id,
                name: company.name,
                slug: company.slug,
                defaultLanguage: company.defaultLanguage,
                autoPublishCourses: company.autoPublishCourses,
                allowSelfRegistration: company.allowSelfRegistration,
                billingStatus: company.billingStatus,
                certificateTemplateConfig: company.certificateTemplateConfig,
            },
        };
    }
    async updateSettings({ tenantCompany, request, i18n }) {
        const company = tenantCompany;
        const payload = await request.validateUsing(updateCompanySettingsValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        if (payload.name !== undefined)
            company.name = payload.name;
        if (payload.defaultLanguage !== undefined)
            company.defaultLanguage = payload.defaultLanguage;
        if (payload.autoPublishCourses !== undefined) {
            company.autoPublishCourses = payload.autoPublishCourses;
        }
        if (payload.allowSelfRegistration !== undefined) {
            company.allowSelfRegistration = payload.allowSelfRegistration;
        }
        if (payload.certificateTemplateConfig !== undefined) {
            company.certificateTemplateConfig = {
                ...company.certificateTemplateConfig,
                ...payload.certificateTemplateConfig,
            };
        }
        await company.save();
        return {
            success: true,
            data: company,
        };
    }
    async getBillingQuota({ tenantCompany, locale }) {
        const company = tenantCompany;
        await company.load('subscriptionPlan');
        const [plans, invoices] = await Promise.all([
            SubscriptionPlan.query()
                .where('is_active', true)
                .where('is_public', true)
                .orderBy('sort_order', 'asc'),
            SubscriptionInvoice.query()
                .where('company_id', company.id)
                .preload('subscriptionPlan')
                .orderBy('created_at', 'desc')
                .limit(20),
        ]);
        const usedVideoSeconds = Number(company.usedVideoSeconds);
        const maxVideoSeconds = Number(company.maxVideoSeconds);
        const usedStorageBytes = Number(company.usedStorageBytes);
        const maxStorageBytes = Number(company.maxStorageBytes);
        const bytesPerGb = 1024 ** 3;
        return {
            success: true,
            data: {
                billingStatus: company.billingStatus,
                subscriptionStartsAt: company.subscriptionStartsAt?.toISO() ?? null,
                subscriptionEndsAt: company.subscriptionEndsAt?.toISO() ?? null,
                currentPlan: company.subscriptionPlan
                    ? {
                        id: company.subscriptionPlan.id,
                        code: company.subscriptionPlan.code,
                        name: company.subscriptionPlan.getLocalizedName(locale),
                        priceIdr: Number(company.subscriptionPlan.priceIdr),
                        priceUsdCents: Number(company.subscriptionPlan.priceUsdCents),
                    }
                    : null,
                quotas: {
                    pricingFormula: {
                        unitPriceIdr: QUOTA_UNIT_PRICE_IDR,
                        videoMinutesPerUnit: VIDEO_MINUTES_PER_5M_IDR,
                        storageGbPerUnit: STORAGE_GB_PER_5M_IDR,
                        reelMaxDurationSeconds: REEL_MAX_DURATION_SECONDS,
                    },
                    video: {
                        usedSeconds: usedVideoSeconds,
                        maxSeconds: maxVideoSeconds,
                        usedMinutes: Number((usedVideoSeconds / 60).toFixed(2)),
                        maxMinutes: Number((maxVideoSeconds / 60).toFixed(2)),
                        remainingMinutes: Number((Math.max(0, maxVideoSeconds - usedVideoSeconds) / 60).toFixed(2)),
                        uploadedVideosCount: Number(company.uploadedVideosCount || 0),
                        uploadedReelsCount: Number(company.uploadedReelsCount || 0),
                        percentage: maxVideoSeconds > 0
                            ? Math.min(100, Number(((usedVideoSeconds / maxVideoSeconds) * 100).toFixed(2)))
                            : 0,
                        isExhausted: usedVideoSeconds >= maxVideoSeconds,
                    },
                    storage: {
                        usedBytes: usedStorageBytes,
                        maxBytes: maxStorageBytes,
                        usedGb: Number((usedStorageBytes / bytesPerGb).toFixed(3)),
                        maxGb: Number((maxStorageBytes / bytesPerGb).toFixed(2)),
                        remainingBytes: Math.max(0, maxStorageBytes - usedStorageBytes),
                        uploadedFilesCount: Number(company.uploadedFilesCount || 0),
                        percentage: maxStorageBytes > 0
                            ? Math.min(100, Number(((usedStorageBytes / maxStorageBytes) * 100).toFixed(2)))
                            : 0,
                        isExhausted: usedStorageBytes >= maxStorageBytes,
                    },
                },
                availablePlans: plans.map((p) => ({
                    id: p.id,
                    code: p.code,
                    name: p.getLocalizedName(locale),
                    nameEn: p.nameEn,
                    nameId: p.nameId,
                    description: locale === 'id' ? p.descriptionId : p.descriptionEn,
                    priceIdr: Number(p.priceIdr),
                    priceUsdCents: Number(p.priceUsdCents),
                    maxVideoMinutes: Math.round(Number(p.maxVideoSeconds) / 60),
                    maxStorageGb: Number((Number(p.maxStorageBytes) / bytesPerGb).toFixed(0)),
                    maxUsers: p.maxUsers,
                    features: p.features,
                })),
                invoices,
            },
        };
    }
    async upgradeSubscription({ auth, tenantCompany, request, i18n, locale }) {
        const actor = auth.getUserOrFail();
        const company = tenantCompany;
        const payload = await request.validateUsing(upgradeSubscriptionValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const plan = await SubscriptionPlan.query()
            .where('id', payload.subscriptionPlanId)
            .where('is_active', true)
            .first();
        if (!plan) {
            throw new VexoraException('messages.tenant.not_found', {
                status: 404,
                code: 'E_PLAN_NOT_FOUND',
            });
        }
        const now = DateTime.utc();
        const periodEndsAt = now.plus({ days: plan.billingCycleDays });
        const currency = payload.currency ?? 'IDR';
        const amount = currency === 'USD'
            ? Number((Number(plan.priceUsdCents) / 100).toFixed(2))
            : Number(plan.priceIdr);
        const invoiceNumber = `INV-${now.toFormat('yyyyMMdd')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const checkout = await this.xendit.createCheckoutInvoice({
            invoiceNumber,
            company,
            plan,
            currency,
            amount,
            payerEmail: actor.email,
            locale,
        });
        const invoice = await db.transaction(async (trx) => {
            const createdInvoice = await SubscriptionInvoice.create({
                companyId: company.id,
                subscriptionPlanId: plan.id,
                invoiceNumber,
                currency,
                amount,
                status: checkout.status,
                paymentGateway: checkout.mode === 'xendit' ? 'xendit' : 'dev_sandbox',
                externalReferenceId: checkout.externalReferenceId,
                paymentUrl: checkout.paymentUrl,
                periodStartsAt: now,
                periodEndsAt,
                paidAt: checkout.status === 'paid' ? now : null,
                metadata: {
                    upgradedFromPlanId: company.subscriptionPlanId,
                    checkoutMode: checkout.mode,
                },
            }, { client: trx });
            if (checkout.status === 'paid') {
                await Company.query({ client: trx }).where('id', company.id).update({
                    subscription_plan_id: plan.id,
                    billing_status: 'active',
                    subscription_starts_at: now.toSQL(),
                    subscription_ends_at: periodEndsAt.toSQL(),
                    max_video_seconds: plan.maxVideoSeconds,
                    max_storage_bytes: plan.maxStorageBytes,
                });
            }
            return createdInvoice;
        });
        return {
            success: true,
            message: checkout.status === 'paid'
                ? i18n.t('messages.quota.subscription_upgraded', {
                    planName: plan.getLocalizedName(locale),
                })
                : i18n.t('messages.quota.invoice_created', {
                    planName: plan.getLocalizedName(locale),
                }),
            data: {
                invoice,
                status: checkout.status,
                paymentUrl: checkout.paymentUrl,
                maxVideoSeconds: checkout.status === 'paid'
                    ? Number(plan.maxVideoSeconds)
                    : Number(company.maxVideoSeconds),
                maxStorageBytes: checkout.status === 'paid'
                    ? Number(plan.maxStorageBytes)
                    : Number(company.maxStorageBytes),
            },
        };
    }
    async listGamificationRules({ tenantCompanyId }) {
        const rules = await GamificationRule.query()
            .where('company_id', tenantCompanyId)
            .orderBy('track', 'asc')
            .orderBy('action_type', 'asc');
        return { success: true, data: rules };
    }
    async upsertGamificationRule({ tenantCompanyId, request, i18n }) {
        const payload = await request.validateUsing(upsertGamificationRuleValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const rule = await GamificationRule.updateOrCreate({ companyId: tenantCompanyId, actionType: payload.actionType }, {
            companyId: tenantCompanyId,
            track: payload.track,
            actionType: payload.actionType,
            expAmount: payload.expAmount,
            labelEn: payload.labelEn,
            labelId: payload.labelId,
            isActive: payload.isActive ?? true,
        });
        return { success: true, data: rule };
    }
    async listGamificationLevels({ tenantCompanyId }) {
        const levels = await GamificationLevel.query()
            .where('company_id', tenantCompanyId)
            .orderBy('track', 'asc')
            .orderBy('level_number', 'asc');
        return { success: true, data: levels };
    }
    async upsertGamificationLevel({ tenantCompanyId, request, i18n }) {
        const payload = await request.validateUsing(upsertGamificationLevelValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const level = await GamificationLevel.updateOrCreate({
            companyId: tenantCompanyId,
            track: payload.track,
            levelNumber: payload.levelNumber,
        }, {
            companyId: tenantCompanyId,
            track: payload.track,
            levelNumber: payload.levelNumber,
            nameEn: payload.nameEn,
            nameId: payload.nameId,
            descriptionEn: payload.descriptionEn ?? null,
            descriptionId: payload.descriptionId ?? null,
            minExp: payload.minExp,
            badgeR2Key: payload.badgeR2Key ?? null,
            badgeColor: payload.badgeColor ?? '#6366F1',
        });
        return { success: true, data: level };
    }
    async deleteGamificationLevel({ tenantCompanyId, params }) {
        const level = await GamificationLevel.query()
            .where('id', params.id)
            .where('company_id', tenantCompanyId)
            .first();
        if (!level) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        await level.delete();
        return { success: true };
    }
    async listKnowledgeCategories({ tenantCompanyId, locale }) {
        const categories = await KnowledgeCategory.query()
            .where('company_id', tenantCompanyId)
            .orderBy('sort_order', 'asc')
            .orderBy('name_en', 'asc');
        return {
            success: true,
            data: categories.map((c) => ({
                ...c.serialize(),
                localizedName: c.getLocalizedName(locale),
            })),
        };
    }
    async createKnowledgeCategory({ tenantCompanyId, request, i18n }) {
        const payload = await request.validateUsing(upsertKnowledgeCategoryValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const category = await KnowledgeCategory.create({
            companyId: tenantCompanyId,
            slug: payload.slug.toLowerCase(),
            nameEn: payload.nameEn,
            nameId: payload.nameId,
            descriptionEn: payload.descriptionEn ?? null,
            descriptionId: payload.descriptionId ?? null,
            colorHex: payload.colorHex ?? '#3B82F6',
            iconName: payload.iconName ?? null,
            sortOrder: payload.sortOrder ?? 0,
            isActive: payload.isActive ?? true,
        });
        return { success: true, data: category };
    }
    async updateKnowledgeCategory({ tenantCompanyId, params, request, i18n }) {
        const category = await KnowledgeCategory.query()
            .where('id', params.id)
            .where('company_id', tenantCompanyId)
            .first();
        if (!category) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(upsertKnowledgeCategoryValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        category.merge({
            slug: payload.slug.toLowerCase(),
            nameEn: payload.nameEn,
            nameId: payload.nameId,
            descriptionEn: payload.descriptionEn ?? null,
            descriptionId: payload.descriptionId ?? null,
            colorHex: payload.colorHex ?? category.colorHex,
            iconName: payload.iconName ?? null,
            sortOrder: payload.sortOrder ?? category.sortOrder,
            isActive: payload.isActive ?? category.isActive,
        });
        await category.save();
        return { success: true, data: category };
    }
    async deleteKnowledgeCategory({ tenantCompanyId, params }) {
        const category = await KnowledgeCategory.query()
            .where('id', params.id)
            .where('company_id', tenantCompanyId)
            .first();
        if (!category) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        await category.delete();
        return { success: true };
    }
    async listUsers({ tenantCompanyId }) {
        const users = await User.query()
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .preload('learnerLevel')
            .preload('creatorLevel')
            .orderBy('created_at', 'desc');
        return { success: true, data: users };
    }
    async createUser({ tenantCompanyId, tenantCompany, request, i18n }) {
        const payload = await request.validateUsing(createCompanyUserValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const normalizedEmail = payload.email.toLowerCase();
        const existing = await User.query().where('email', normalizedEmail).first();
        if (existing) {
            throw new VexoraException('messages.auth.email_already_registered', {
                status: 409,
                code: 'E_EMAIL_ALREADY_REGISTERED',
            });
        }
        const company = tenantCompany;
        await company.load('subscriptionPlan');
        if (company.subscriptionPlan?.maxUsers) {
            const activeUsersCount = await User.query()
                .where('company_id', company.id)
                .where('is_active', true)
                .whereNull('deleted_at')
                .count('* as total')
                .first();
            if (Number(activeUsersCount?.$extras.total ?? 0) >= company.subscriptionPlan.maxUsers) {
                throw new VexoraException('messages.auth.seat_limit_reached', {
                    status: 402,
                    code: 'E_SEAT_LIMIT_REACHED',
                });
            }
        }
        const [starterLearnerLevel, starterCreatorLevel] = await Promise.all([
            GamificationLevel.query()
                .where('company_id', company.id)
                .where('track', 'learner')
                .orderBy('min_exp', 'asc')
                .first(),
            GamificationLevel.query()
                .where('company_id', company.id)
                .where('track', 'creator')
                .orderBy('min_exp', 'asc')
                .first(),
        ]);
        const user = await User.create({
            companyId: tenantCompanyId,
            fullName: payload.fullName,
            email: normalizedEmail,
            password: payload.password,
            role: payload.role,
            preferredLanguage: payload.preferredLanguage ?? company.defaultLanguage,
            jobTitle: payload.jobTitle ?? null,
            department: payload.department ?? null,
            learnerExp: 0,
            learnerLevelId: starterLearnerLevel?.id ?? null,
            creatorExp: 0,
            creatorLevelId: starterCreatorLevel?.id ?? null,
            isActive: true,
        });
        return { success: true, data: user };
    }
    async updateUserRole({ auth, tenantCompanyId, params, request, i18n }) {
        const actor = auth.getUserOrFail();
        const user = await User.query()
            .where('id', params.id)
            .where('company_id', tenantCompanyId)
            .first();
        if (!user) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(updateUserRoleValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        if (user.id === actor.id &&
            (payload.isActive === false || payload.role !== actor.role)) {
            throw new VexoraException('messages.auth.self_modification_forbidden', {
                status: 422,
                code: 'E_SELF_MODIFICATION_FORBIDDEN',
            });
        }
        user.role = payload.role;
        if (payload.isActive !== undefined) {
            user.isActive = payload.isActive;
        }
        await user.save();
        if (!user.isActive) {
            await db.from('auth_access_tokens').where('tokenable_id', user.id).delete();
            await this.leaderboard.removeUserFromLeaderboards(tenantCompanyId, user.id);
        }
        return { success: true, data: user };
    }
}
//# sourceMappingURL=company_admin_controller.js.map