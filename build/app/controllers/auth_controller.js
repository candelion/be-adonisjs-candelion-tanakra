import { DateTime } from 'luxon';
import Company from '#models/company';
import GamificationLevel from '#models/gamification_level';
import User from '#models/user';
import { loginValidator, registerLearnerValidator, updateLanguageValidator, updateProfileValidator, } from '#validators/auth';
import VexoraException from '#exceptions/vexora_exception';
export default class AuthController {
    async registrationCompanies() {
        const companies = await Company.query()
            .where('is_active', true)
            .whereNot('billing_status', 'suspended')
            .whereNull('deleted_at')
            .orderBy('name', 'asc');
        return {
            success: true,
            data: companies.map((c) => ({
                id: c.id,
                name: c.name,
                slug: c.slug,
                defaultLanguage: c.defaultLanguage,
                allowSelfRegistration: c.allowSelfRegistration,
            })),
        };
    }
    async register({ request, i18n, locale }) {
        const payload = await request.validateUsing(registerLearnerValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const company = await Company.query()
            .where('slug', payload.companySlug.toLowerCase())
            .where('is_active', true)
            .whereNot('billing_status', 'suspended')
            .whereNull('deleted_at')
            .preload('subscriptionPlan')
            .first();
        if (!company) {
            throw new VexoraException('messages.auth.company_not_found', {
                status: 404,
                code: 'E_COMPANY_NOT_FOUND',
            });
        }
        if (!company.allowSelfRegistration) {
            throw new VexoraException('messages.auth.registration_disabled', {
                status: 403,
                code: 'E_REGISTRATION_DISABLED',
            });
        }
        const normalizedEmail = payload.email.toLowerCase();
        const existing = await User.query().where('email', normalizedEmail).first();
        if (existing) {
            throw new VexoraException('messages.auth.email_already_registered', {
                status: 409,
                code: 'E_EMAIL_ALREADY_REGISTERED',
            });
        }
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
            companyId: company.id,
            role: 'learner',
            fullName: payload.fullName,
            email: normalizedEmail,
            password: payload.password,
            jobTitle: payload.jobTitle ?? null,
            department: payload.department ?? null,
            preferredLanguage: payload.preferredLanguage ?? locale ?? company.defaultLanguage,
            learnerExp: 0,
            learnerLevelId: starterLearnerLevel?.id ?? null,
            creatorExp: 0,
            creatorLevelId: starterCreatorLevel?.id ?? null,
            isActive: true,
            lastLoginAt: DateTime.utc(),
        });
        await user.load((loader) => {
            loader.load('company').load('learnerLevel').load('creatorLevel');
        });
        const token = await User.accessTokens.create(user, ['*'], {
            name: payload.deviceName ?? 'vexora_learner_signup',
        });
        return {
            success: true,
            message: i18n.t('messages.auth.registered'),
            data: {
                tokenType: 'Bearer',
                accessToken: token.value.release(),
                expiresAt: token.expiresAt?.toISOString() ?? null,
                user: {
                    id: user.id,
                    companyId: user.companyId,
                    role: user.role,
                    fullName: user.fullName,
                    email: user.email,
                    preferredLanguage: user.preferredLanguage,
                    avatarR2Key: user.avatarR2Key,
                    jobTitle: user.jobTitle,
                    department: user.department,
                    learnerExp: Number(user.learnerExp),
                    creatorExp: Number(user.creatorExp),
                    learnerLevel: user.learnerLevel,
                    creatorLevel: user.creatorLevel,
                    company: {
                        id: company.id,
                        name: company.name,
                        slug: company.slug,
                        defaultLanguage: company.defaultLanguage,
                        autoPublishCourses: company.autoPublishCourses,
                        allowSelfRegistration: company.allowSelfRegistration,
                    },
                },
            },
        };
    }
    async login({ request, i18n }) {
        const { email, password, deviceName } = await request.validateUsing(loginValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        let user;
        try {
            user = await User.verifyCredentials(email.toLowerCase(), password);
        }
        catch (error) {
            const code = error?.code;
            if (code === 'E_INVALID_CREDENTIALS') {
                throw new VexoraException('messages.auth.invalid_credentials', {
                    status: 401,
                    code: 'E_INVALID_CREDENTIALS',
                });
            }
            throw error;
        }
        if (!user.isActive || user.deletedAt) {
            throw new VexoraException('messages.auth.account_inactive', {
                status: 403,
                code: 'E_ACCOUNT_INACTIVE',
            });
        }
        await user.load((loader) => {
            loader.load('company').load('learnerLevel').load('creatorLevel');
        });
        if (user.companyId &&
            (!user.company ||
                !user.company.isActive ||
                user.company.deletedAt ||
                user.company.billingStatus === 'suspended' ||
                user.company.billingStatus === 'cancelled')) {
            throw new VexoraException('messages.auth.company_suspended', {
                status: 402,
                code: 'E_COMPANY_SUSPENDED',
            });
        }
        user.lastLoginAt = DateTime.utc();
        await user.save();
        const token = await User.accessTokens.create(user, ['*'], {
            name: deviceName ?? 'vexora_client',
        });
        return {
            success: true,
            data: {
                tokenType: 'Bearer',
                accessToken: token.value.release(),
                expiresAt: token.expiresAt?.toISOString() ?? null,
                user: {
                    id: user.id,
                    companyId: user.companyId,
                    role: user.role,
                    fullName: user.fullName,
                    email: user.email,
                    preferredLanguage: user.preferredLanguage,
                    avatarR2Key: user.avatarR2Key,
                    jobTitle: user.jobTitle,
                    department: user.department,
                    learnerExp: Number(user.learnerExp),
                    creatorExp: Number(user.creatorExp),
                    learnerLevel: user.learnerLevel,
                    creatorLevel: user.creatorLevel,
                    company: user.company
                        ? {
                            id: user.company.id,
                            name: user.company.name,
                            slug: user.company.slug,
                            defaultLanguage: user.company.defaultLanguage,
                            autoPublishCourses: user.company.autoPublishCourses,
                            allowSelfRegistration: user.company.allowSelfRegistration,
                        }
                        : null,
                },
            },
        };
    }
    async me({ auth, locale }) {
        const user = auth.getUserOrFail();
        if (!user.isActive || user.deletedAt) {
            throw new VexoraException('messages.auth.account_inactive', {
                status: 403,
                code: 'E_ACCOUNT_INACTIVE',
            });
        }
        await user.load((loader) => {
            loader.load('company').load('learnerLevel').load('creatorLevel');
        });
        return {
            success: true,
            data: {
                id: user.id,
                companyId: user.companyId,
                role: user.role,
                fullName: user.fullName,
                email: user.email,
                preferredLanguage: user.preferredLanguage,
                avatarR2Key: user.avatarR2Key,
                jobTitle: user.jobTitle,
                department: user.department,
                bio: user.bio,
                learnerExp: Number(user.learnerExp),
                creatorExp: Number(user.creatorExp),
                company: user.company
                    ? {
                        id: user.company.id,
                        name: user.company.name,
                        slug: user.company.slug,
                        defaultLanguage: user.company.defaultLanguage,
                        autoPublishCourses: user.company.autoPublishCourses,
                        allowSelfRegistration: user.company.allowSelfRegistration,
                    }
                    : null,
                learnerLevel: user.learnerLevel
                    ? {
                        id: user.learnerLevel.id,
                        levelNumber: user.learnerLevel.levelNumber,
                        name: user.learnerLevel.getLocalizedName(locale),
                        nameEn: user.learnerLevel.nameEn,
                        nameId: user.learnerLevel.nameId,
                        badgeColor: user.learnerLevel.badgeColor,
                        badgeR2Key: user.learnerLevel.badgeR2Key,
                    }
                    : null,
                creatorLevel: user.creatorLevel
                    ? {
                        id: user.creatorLevel.id,
                        levelNumber: user.creatorLevel.levelNumber,
                        name: user.creatorLevel.getLocalizedName(locale),
                        nameEn: user.creatorLevel.nameEn,
                        nameId: user.creatorLevel.nameId,
                        badgeColor: user.creatorLevel.badgeColor,
                        badgeR2Key: user.creatorLevel.badgeR2Key,
                    }
                    : null,
            },
        };
    }
    async logout({ auth, i18n }) {
        const user = auth.getUserOrFail();
        if (user.currentAccessToken) {
            await User.accessTokens.delete(user, user.currentAccessToken.identifier);
        }
        return {
            success: true,
            message: i18n.t('messages.auth.logged_out'),
        };
    }
    async updateLanguage({ auth, request, i18n }) {
        const user = auth.getUserOrFail();
        if (!user.isActive || user.deletedAt) {
            throw new VexoraException('messages.auth.account_inactive', {
                status: 403,
                code: 'E_ACCOUNT_INACTIVE',
            });
        }
        const payload = await request.validateUsing(updateLanguageValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        user.preferredLanguage = payload.preferredLanguage;
        await user.save();
        return {
            success: true,
            message: i18n.t('messages.auth.language_updated'),
            data: { preferredLanguage: user.preferredLanguage },
        };
    }
    async updateProfile({ auth, request, i18n }) {
        const user = auth.getUserOrFail();
        if (!user.isActive || user.deletedAt) {
            throw new VexoraException('messages.auth.account_inactive', {
                status: 403,
                code: 'E_ACCOUNT_INACTIVE',
            });
        }
        const payload = await request.validateUsing(updateProfileValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        user.merge(payload);
        await user.save();
        return {
            success: true,
            data: user,
        };
    }
}
//# sourceMappingURL=auth_controller.js.map