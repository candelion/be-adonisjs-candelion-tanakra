import User from '#models/user';
import KnowledgeCategory from '#models/knowledge_category';
import UserKnowledgeMetric from '#models/user_knowledge_metric';
import Certificate from '#models/certificate';
import FeedPost from '#models/feed_post';
import VexoraException from '#exceptions/vexora_exception';
export default class PublicProfilesController {
    async show({ tenantCompanyId, params, locale }) {
        const targetUser = await User.query()
            .where('id', params.userId)
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .preload('learnerLevel')
            .preload('creatorLevel')
            .first();
        if (!targetUser) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const [categories, metrics, certificates, wallPosts] = await Promise.all([
            KnowledgeCategory.query()
                .where('company_id', tenantCompanyId)
                .where('is_active', true)
                .orderBy('sort_order', 'asc'),
            UserKnowledgeMetric.query()
                .where('company_id', tenantCompanyId)
                .where('user_id', targetUser.id),
            Certificate.query()
                .where('company_id', tenantCompanyId)
                .where('user_id', targetUser.id)
                .orderBy('issued_at', 'desc'),
            FeedPost.query()
                .where('company_id', tenantCompanyId)
                .where('actor_user_id', targetUser.id)
                .whereNull('deleted_at')
                .orderBy('created_at', 'desc')
                .limit(20),
        ]);
        const metricMap = new Map(metrics.map((m) => [m.knowledgeCategoryId, m]));
        const behaviorMatrix = categories.map((cat) => {
            const m = metricMap.get(cat.id);
            return {
                categoryId: cat.id,
                slug: cat.slug,
                categoryName: cat.getLocalizedName(locale),
                nameEn: cat.nameEn,
                nameId: cat.nameId,
                colorHex: cat.colorHex,
                activityPoints: Number(m?.activityPoints ?? 0),
                lessonsCompletedCount: Number(m?.lessonsCompletedCount ?? 0),
                quizzesCompletedCount: Number(m?.quizzesCompletedCount ?? 0),
                coursesCompletedCount: Number(m?.coursesCompletedCount ?? 0),
            };
        });
        return {
            success: true,
            data: {
                profile: {
                    id: targetUser.id,
                    fullName: targetUser.fullName,
                    role: targetUser.role,
                    avatarR2Key: targetUser.avatarR2Key,
                    jobTitle: targetUser.jobTitle,
                    department: targetUser.department,
                    bio: targetUser.bio,
                    learnerExp: Number(targetUser.learnerExp),
                    creatorExp: Number(targetUser.creatorExp),
                    learnerLevel: targetUser.learnerLevel
                        ? {
                            levelNumber: targetUser.learnerLevel.levelNumber,
                            name: targetUser.learnerLevel.getLocalizedName(locale),
                            badgeColor: targetUser.learnerLevel.badgeColor,
                            badgeR2Key: targetUser.learnerLevel.badgeR2Key,
                        }
                        : null,
                    creatorLevel: targetUser.creatorLevel
                        ? {
                            levelNumber: targetUser.creatorLevel.levelNumber,
                            name: targetUser.creatorLevel.getLocalizedName(locale),
                            badgeColor: targetUser.creatorLevel.badgeColor,
                            badgeR2Key: targetUser.creatorLevel.badgeR2Key,
                        }
                        : null,
                },
                behaviorMatrix,
                certificates: certificates.map((cert) => ({
                    id: cert.id,
                    certificateNumber: cert.certificateNumber,
                    verificationCode: cert.verificationCode,
                    courseTitle: cert.courseTitleSnapshot,
                    finalQuizAverage: Number(cert.finalQuizAverage),
                    issuedLanguage: cert.issuedLanguage,
                    issuedAt: cert.issuedAt.toISO(),
                    pdfUrl: cert.pdfUrl,
                })),
                wall: wallPosts.map((post) => ({
                    id: post.id,
                    postType: post.postType,
                    title: post.titleI18n?.[locale] ?? post.titleI18n?.en ?? '',
                    body: post.bodyI18n?.[locale] ?? post.bodyI18n?.en ?? '',
                    metadata: post.metadata,
                    reactionsCount: post.reactionsCount,
                    commentsCount: post.commentsCount,
                    createdAt: post.createdAt.toISO(),
                })),
            },
        };
    }
}
//# sourceMappingURL=public_profiles_controller.js.map