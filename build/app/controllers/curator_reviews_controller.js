import { DateTime } from 'luxon';
import db from '@adonisjs/lucid/services/db';
import Course from '#models/course';
import CourseReview from '#models/course_review';
import CoursePublished from '#events/course_published';
import CourseReviewed from '#events/course_reviewed';
import CloudflareStreamService from '#services/cloudflare_stream_service';
import CloudflareR2Service from '#services/cloudflare_r2_service';
import { curatorReviewValidator } from '#validators/course';
import VexoraException from '#exceptions/vexora_exception';
export default class CuratorReviewsController {
    streamService = new CloudflareStreamService();
    r2Service = new CloudflareR2Service();
    async pendingQueue({ tenantCompanyId }) {
        const courses = await Course.query()
            .where('company_id', tenantCompanyId)
            .where('status', 'pending_review')
            .whereNull('deleted_at')
            .preload('creator')
            .preload('knowledgeCategories')
            .orderBy('submitted_for_review_at', 'asc');
        return { success: true, data: courses };
    }
    async inspectCourse({ tenantCompanyId, params }) {
        const course = await Course.query()
            .where('id', params.courseId)
            .where('company_id', tenantCompanyId)
            .preload('creator')
            .preload('knowledgeCategories')
            .preload('reviews', (q) => q.preload('curator').orderBy('reviewed_at', 'desc'))
            .preload('chapters', (chQuery) => {
            chQuery.orderBy('order_index', 'asc').preload('lessons', (lQuery) => {
                lQuery.orderBy('order_index', 'asc').preload('quiz', (qQuery) => {
                    qQuery.preload('questions', (qq) => qq.orderBy('order_index', 'asc'));
                });
            });
        })
            .first();
        if (!course) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const chapters = course.chapters.map((chapter) => ({
            id: chapter.id,
            title: chapter.title,
            orderIndex: chapter.orderIndex,
            lessons: chapter.lessons.map((lesson) => ({
                id: lesson.id,
                title: lesson.title,
                contentType: lesson.contentType,
                videoSource: lesson.videoSource,
                videoFormat: lesson.videoFormat ?? 'standard',
                videoAspectRatio: lesson.videoAspectRatio ?? (lesson.videoFormat === 'reel' ? '9:16' : '16:9'),
                videoDurationSeconds: lesson.videoDurationSeconds,
                streamPlayback: lesson.streamVideoUid
                    ? this.streamService.generateSignedPlayback(lesson.streamVideoUid, 1800)
                    : null,
                youtubeUrl: lesson.youtubeUrl,
                youtubeVideoId: lesson.youtubeVideoId,
                youtubeEmbedUrl: lesson.youtubeVideoId
                    ? `https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}?rel=0&modestbranding=1`
                    : null,
                pdfUrl: lesson.r2PdfKey ? this.r2Service.getPublicUrl(lesson.r2PdfKey) : null,
                fileSizeBytes: Number(lesson.fileSizeBytes || 0),
                pdfTotalPages: lesson.pdfTotalPages,
                quiz: lesson.quiz
                    ? {
                        id: lesson.quiz.id,
                        title: lesson.quiz.title,
                        passingScore: lesson.quiz.passingScore,
                        questions: lesson.quiz.questions.map((q) => ({
                            id: q.id,
                            questionText: q.questionText,
                            options: q.options,
                            correctOptionKey: q.correctOptionKey,
                            explanation: q.explanation,
                            expReward: q.expReward,
                        })),
                    }
                    : null,
            })),
        }));
        return {
            success: true,
            data: {
                course,
                chapters,
            },
        };
    }
    async review({ auth, tenantCompanyId, params, request, i18n }) {
        const curator = auth.getUserOrFail();
        const payload = await request.validateUsing(curatorReviewValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const course = await Course.query()
            .where('id', params.courseId)
            .where('company_id', tenantCompanyId)
            .first();
        if (!course) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        if (course.status !== 'pending_review') {
            throw new VexoraException('messages.course.invalid_status', { status: 422 });
        }
        const previousReviews = await CourseReview.query()
            .where('course_id', course.id)
            .count('* as total');
        const submissionRound = Number(previousReviews[0].$extras.total ?? 0) + 1;
        const isFirstPublish = !course.publishExpAwarded;
        const reviewRecord = await db.transaction(async (trx) => {
            const created = await CourseReview.create({
                companyId: tenantCompanyId,
                courseId: course.id,
                curatorId: curator.id,
                submittedByCreatorId: course.creatorId,
                submissionRound,
                decision: payload.decision,
                overallNotes: payload.overallNotes ?? null,
                lessonNotes: payload.lessonNotes ?? [],
                reviewedAt: DateTime.utc(),
            }, { client: trx });
            if (payload.decision === 'approved') {
                course.status = 'published';
                course.publishedAt = DateTime.utc();
                course.publishExpAwarded = true;
            }
            else {
                course.status = 'revision_needed';
            }
            await course.useTransaction(trx).save();
            return created;
        });
        await CourseReviewed.dispatch({
            companyId: tenantCompanyId,
            courseId: course.id,
            courseTitle: course.title,
            creatorId: course.creatorId,
            curatorId: curator.id,
            curatorName: curator.fullName,
            decision: payload.decision,
            overallNotes: payload.overallNotes ?? null,
        });
        if (payload.decision === 'approved') {
            await CoursePublished.dispatch({
                companyId: tenantCompanyId,
                creatorId: course.creatorId,
                courseId: course.id,
                courseTitle: course.title,
                isFirstPublish,
            });
            return {
                success: true,
                message: i18n.t('messages.course.approved'),
                data: { course, review: reviewRecord },
            };
        }
        return {
            success: true,
            message: i18n.t('messages.course.rejected'),
            data: { course, review: reviewRecord },
        };
    }
}
//# sourceMappingURL=curator_reviews_controller.js.map