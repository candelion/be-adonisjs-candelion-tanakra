import vine from '@vinejs/vine';
export const updateCompanySettingsValidator = vine.compile(vine.object({
    name: vine.string().trim().minLength(2).maxLength(160).optional(),
    defaultLanguage: vine.enum(['en', 'id']).optional(),
    autoPublishCourses: vine.boolean().optional(),
    allowSelfRegistration: vine.boolean().optional(),
    certificateTemplateConfig: vine
        .object({
        accentColor: vine.string().trim().maxLength(20).optional(),
        signatoryName: vine.string().trim().maxLength(160).optional(),
        signatoryTitle: vine
            .object({
            en: vine.string().trim().maxLength(160),
            id: vine.string().trim().maxLength(160),
        })
            .optional(),
        organizationTagline: vine
            .object({
            en: vine.string().trim().maxLength(200),
            id: vine.string().trim().maxLength(200),
        })
            .optional(),
    })
        .optional(),
}));
export const upgradeSubscriptionValidator = vine.compile(vine.object({
    subscriptionPlanId: vine.string().uuid(),
    currency: vine.enum(['IDR', 'USD']).optional(),
    paymentGateway: vine.string().trim().maxLength(50).optional(),
}));
export const upsertGamificationRuleValidator = vine.compile(vine.object({
    track: vine.enum(['learner', 'creator']),
    actionType: vine.enum([
        'lesson_video_completed',
        'lesson_pdf_completed',
        'quiz_passed',
        'quiz_top_rank',
        'course_completed',
        'certificate_earned',
        'creator_course_published',
        'creator_lesson_added',
        'creator_course_completed_by_learner',
    ]),
    expAmount: vine.number().min(0).max(100000),
    labelEn: vine.string().trim().minLength(2).maxLength(140),
    labelId: vine.string().trim().minLength(2).maxLength(140),
    isActive: vine.boolean().optional(),
}));
export const upsertGamificationLevelValidator = vine.compile(vine.object({
    track: vine.enum(['learner', 'creator']),
    levelNumber: vine.number().min(1).max(100),
    nameEn: vine.string().trim().minLength(2).maxLength(120),
    nameId: vine.string().trim().minLength(2).maxLength(120),
    descriptionEn: vine.string().trim().maxLength(500).nullable().optional(),
    descriptionId: vine.string().trim().maxLength(500).nullable().optional(),
    minExp: vine.number().min(0),
    badgeR2Key: vine.string().trim().maxLength(512).nullable().optional(),
    badgeColor: vine.string().trim().maxLength(20).optional(),
}));
export const upsertKnowledgeCategoryValidator = vine.compile(vine.object({
    slug: vine.string().trim().minLength(2).maxLength(100),
    nameEn: vine.string().trim().minLength(2).maxLength(120),
    nameId: vine.string().trim().minLength(2).maxLength(120),
    descriptionEn: vine.string().trim().maxLength(500).nullable().optional(),
    descriptionId: vine.string().trim().maxLength(500).nullable().optional(),
    colorHex: vine.string().trim().maxLength(20).optional(),
    iconName: vine.string().trim().maxLength(64).nullable().optional(),
    sortOrder: vine.number().min(0).optional(),
    isActive: vine.boolean().optional(),
}));
export const createCompanyUserValidator = vine.compile(vine.object({
    fullName: vine.string().trim().minLength(2).maxLength(160),
    email: vine.string().trim().email(),
    password: vine.string().minLength(8).maxLength(128),
    role: vine.enum(['company_admin', 'curator', 'creator', 'learner']),
    preferredLanguage: vine.enum(['en', 'id']).optional(),
    jobTitle: vine.string().trim().maxLength(120).nullable().optional(),
    department: vine.string().trim().maxLength(120).nullable().optional(),
}));
export const updateUserRoleValidator = vine.compile(vine.object({
    role: vine.enum(['company_admin', 'curator', 'creator', 'learner']),
    isActive: vine.boolean().optional(),
}));
//# sourceMappingURL=company_admin.js.map