import crypto from 'node:crypto';
import { createReadStream } from 'node:fs';
import { open, stat } from 'node:fs/promises';
import { DateTime } from 'luxon';
import db from '@adonisjs/lucid/services/db';
import Course from '#models/course';
import Chapter from '#models/chapter';
import Lesson from '#models/lesson';
import Quiz from '#models/quiz';
import QuizQuestion from '#models/quiz_question';
import QuizAttempt from '#models/quiz_attempt';
import KnowledgeCategory from '#models/knowledge_category';
import CloudflareStreamService from '#services/cloudflare_stream_service';
import CloudflareR2Service from '#services/cloudflare_r2_service';
import GamificationService from '#services/gamification_service';
import QueueService from '#services/queue_service';
import CoursePublished from '#events/course_published';
import CourseSubmittedForReview from '#events/course_submitted_for_review';
import { attachYoutubeVideoValidator, completeVideoUploadValidator, createChapterValidator, createCourseValidator, createLessonValidator, directUploadVideoValidator, updateCourseValidator, } from '#validators/course';
import { upsertQuizValidator } from '#validators/quiz';
import VexoraException from '#exceptions/vexora_exception';
import { QUOTA_UNIT_PRICE_IDR, REEL_MAX_DURATION_SECONDS, STORAGE_GB_PER_5M_IDR, VIDEO_MINUTES_PER_5M_IDR, } from '../types/vexora.js';
export default class CreatorCoursesController {
    streamService = new CloudflareStreamService();
    r2Service = new CloudflareR2Service();
    gamification = new GamificationService();
    queues = new QueueService();
    buildQuotaSnapshot(company) {
        const usedVideoSeconds = Number(company.usedVideoSeconds);
        const maxVideoSeconds = Number(company.maxVideoSeconds);
        const usedStorageBytes = Number(company.usedStorageBytes);
        const maxStorageBytes = Number(company.maxStorageBytes);
        const bytesPerGb = 1024 ** 3;
        return {
            autoPublishCourses: company.autoPublishCourses,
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
                remainingSeconds: Math.max(0, maxVideoSeconds - usedVideoSeconds),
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
        };
    }
    async getMediaQuota({ auth, tenantCompany }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        await company.refresh();
        const coursesQuery = Course.query()
            .where('company_id', company.id)
            .whereNull('deleted_at')
            .preload('chapters', (chQ) => {
            chQ.orderBy('order_index', 'asc').preload('lessons', (lQ) => {
                lQ.orderBy('order_index', 'asc');
            });
        })
            .orderBy('updated_at', 'desc');
        if (user.role === 'creator') {
            coursesQuery.where('creator_id', user.id);
        }
        const courses = await coursesQuery;
        const videos = [];
        const files = [];
        for (const course of courses) {
            for (const chapter of course.chapters) {
                for (const lesson of chapter.lessons) {
                    if (lesson.streamVideoUid || lesson.youtubeVideoId) {
                        const source = lesson.videoSource ?? (lesson.youtubeVideoId ? 'youtube' : 'cloudflare_stream');
                        videos.push({
                            lessonId: lesson.id,
                            lessonTitle: lesson.title,
                            courseId: course.id,
                            courseTitle: course.title,
                            videoSource: source,
                            videoFormat: lesson.videoFormat ?? 'standard',
                            videoAspectRatio: lesson.videoAspectRatio ?? (lesson.videoFormat === 'reel' ? '9:16' : '16:9'),
                            streamVideoUid: lesson.streamVideoUid,
                            streamVideoStatus: lesson.streamVideoStatus,
                            youtubeUrl: lesson.youtubeUrl,
                            youtubeVideoId: lesson.youtubeVideoId,
                            youtubeEmbedUrl: lesson.youtubeVideoId
                                ? `https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}?rel=0&modestbranding=1`
                                : null,
                            durationSeconds: Number(lesson.videoDurationSeconds || 0),
                            durationMinutes: Number((Number(lesson.videoDurationSeconds || 0) / 60).toFixed(2)),
                            quotaConsumedSeconds: lesson.videoQuotaDeducted
                                ? Number(lesson.videoDurationSeconds || 0)
                                : 0,
                        });
                    }
                    if (lesson.r2PdfKey) {
                        files.push({
                            lessonId: lesson.id,
                            lessonTitle: lesson.title,
                            courseId: course.id,
                            courseTitle: course.title,
                            filename: lesson.pdfOriginalFilename ?? lesson.r2PdfKey.split('/').pop() ?? 'document.pdf',
                            r2PdfKey: lesson.r2PdfKey,
                            pdfUrl: this.r2Service.getPublicUrl(lesson.r2PdfKey),
                            fileSizeBytes: Number(lesson.fileSizeBytes || 0),
                            pdfTotalPages: Number(lesson.pdfTotalPages || 0),
                        });
                    }
                }
            }
        }
        return {
            success: true,
            data: {
                quota: this.buildQuotaSnapshot(company),
                courses: courses.map((course) => ({
                    id: course.id,
                    title: course.title,
                    status: course.status,
                    chapters: course.chapters.map((chapter) => ({
                        id: chapter.id,
                        title: chapter.title,
                        lessons: chapter.lessons.map((lesson) => ({
                            id: lesson.id,
                            title: lesson.title,
                            contentType: lesson.contentType,
                            videoSource: lesson.videoSource,
                            videoFormat: lesson.videoFormat,
                            videoDurationSeconds: Number(lesson.videoDurationSeconds || 0),
                            hasVideo: Boolean(lesson.streamVideoUid || lesson.youtubeVideoId),
                            hasPdf: Boolean(lesson.r2PdfKey),
                        })),
                    })),
                })),
                videos,
                files,
            },
        };
    }
    async index({ auth, tenantCompanyId }) {
        const user = auth.getUserOrFail();
        const query = Course.query()
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .preload('knowledgeCategories')
            .preload('reviews', (q) => q.orderBy('reviewed_at', 'desc'))
            .orderBy('updated_at', 'desc');
        if (user.role === 'creator') {
            query.where('creator_id', user.id);
        }
        const courses = await query;
        return { success: true, data: courses };
    }
    async store({ auth, tenantCompanyId, request, i18n }) {
        const user = auth.getUserOrFail();
        const payload = await request.validateUsing(createCourseValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const uniqueCategoryIds = Array.from(new Set(payload.knowledgeCategoryIds));
        const validCategories = await KnowledgeCategory.query()
            .where('company_id', tenantCompanyId)
            .whereIn('id', uniqueCategoryIds);
        if (validCategories.length !== uniqueCategoryIds.length) {
            throw new VexoraException('messages.tenant.forbidden', { status: 403 });
        }
        const slugBase = payload.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
        const slug = `${slugBase}-${crypto.randomBytes(3).toString('hex')}`;
        const course = await db.transaction(async (trx) => {
            const created = await Course.create({
                companyId: tenantCompanyId,
                creatorId: user.id,
                title: payload.title,
                slug,
                description: payload.description ?? null,
                hasCertificate: payload.hasCertificate ?? false,
                passingGrade: payload.passingGrade ?? 70,
                status: 'draft',
            }, { client: trx });
            const pivotPayload = {};
            for (const catId of uniqueCategoryIds) {
                pivotPayload[catId] = { company_id: tenantCompanyId };
            }
            await created.useTransaction(trx).related('knowledgeCategories').sync(pivotPayload);
            return created;
        });
        await course.load('knowledgeCategories');
        return { success: true, data: course };
    }
    async update({ auth, tenantCompanyId, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const course = await Course.query()
            .where('id', params.courseId)
            .where('company_id', tenantCompanyId)
            .whereNull('deleted_at')
            .first();
        if (!course || (user.role === 'creator' && course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(updateCourseValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        course.merge({
            title: payload.title ?? course.title,
            description: payload.description !== undefined ? payload.description : course.description,
            hasCertificate: payload.hasCertificate ?? course.hasCertificate,
            passingGrade: payload.passingGrade ?? course.passingGrade,
        });
        await course.save();
        if (payload.knowledgeCategoryIds) {
            const uniqueCategoryIds = Array.from(new Set(payload.knowledgeCategoryIds));
            const validCategories = await KnowledgeCategory.query()
                .where('company_id', tenantCompanyId)
                .whereIn('id', uniqueCategoryIds);
            if (validCategories.length !== uniqueCategoryIds.length) {
                throw new VexoraException('messages.tenant.forbidden', { status: 403 });
            }
            const pivotPayload = {};
            for (const catId of uniqueCategoryIds) {
                pivotPayload[catId] = { company_id: tenantCompanyId };
            }
            await course.related('knowledgeCategories').sync(pivotPayload);
        }
        await course.load('knowledgeCategories');
        return { success: true, data: course };
    }
    async createChapter({ auth, tenantCompanyId, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const course = await Course.query()
            .where('id', params.courseId)
            .where('company_id', tenantCompanyId)
            .first();
        if (!course || (user.role === 'creator' && course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(createChapterValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const existingCount = await Chapter.query().where('course_id', course.id).count('* as total');
        const chapter = await Chapter.create({
            companyId: tenantCompanyId,
            courseId: course.id,
            title: payload.title,
            description: payload.description ?? null,
            orderIndex: payload.orderIndex ?? Number(existingCount[0].$extras.total ?? 0),
        });
        return { success: true, data: chapter };
    }
    async createLesson({ auth, tenantCompanyId, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const chapter = await Chapter.query()
            .where('id', params.chapterId)
            .where('company_id', tenantCompanyId)
            .preload('course')
            .first();
        if (!chapter || (user.role === 'creator' && chapter.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(createLessonValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const existingCount = await Lesson.query().where('chapter_id', chapter.id).count('* as total');
        const lesson = await Lesson.create({
            companyId: tenantCompanyId,
            courseId: chapter.courseId,
            chapterId: chapter.id,
            title: payload.title,
            description: payload.description ?? null,
            orderIndex: payload.orderIndex ?? Number(existingCount[0].$extras.total ?? 0),
            contentType: payload.contentType,
            videoFormat: 'standard',
            isPreview: payload.isPreview ?? false,
        });
        await Course.query().where('id', chapter.courseId).increment('total_lessons_count', 1);
        await this.gamification.awardExp({
            companyId: tenantCompanyId,
            userId: user.id,
            track: 'creator',
            actionType: 'creator_lesson_added',
        });
        return { success: true, data: lesson };
    }
    async requestVideoUploadUrl({ auth, tenantCompany, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', company.id)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(directUploadVideoValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const upload = await this.streamService.createDirectUploadUrl(company, lesson, user.id, {
            videoFormat: payload.videoFormat ?? 'standard',
            maxDurationSeconds: payload.maxDurationSeconds,
            estimatedDurationSeconds: payload.estimatedDurationSeconds,
            videoWidth: payload.videoWidth,
            videoHeight: payload.videoHeight,
        });
        return { success: true, data: upload };
    }
    async completeVideoUpload({ auth, tenantCompany, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', company.id)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(completeVideoUploadValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const result = await this.streamService.confirmVideoUpload({
            company,
            lesson,
            actorUserId: user.id,
            durationSeconds: payload.durationSeconds,
            videoWidth: payload.videoWidth,
            videoHeight: payload.videoHeight,
        });
        void this.queues.enqueueNotification({
            kind: 'quota_check',
            companyId: company.id,
            quotaKind: 'video',
        });
        return {
            success: true,
            data: {
                lesson: result.lesson,
                quota: this.buildQuotaSnapshot(result.company),
            },
        };
    }
    async attachYoutubeVideo({ auth, tenantCompany, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', company.id)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(attachYoutubeVideoValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        const result = await this.streamService.attachYoutubeVideo({
            lesson,
            actorUserId: user.id,
            youtubeUrl: payload.youtubeUrl,
            videoFormat: payload.videoFormat,
            durationSeconds: payload.durationSeconds,
        });
        await company.refresh();
        return {
            success: true,
            message: i18n.t('messages.course.youtube_attached'),
            data: {
                lesson: result.lesson,
                youtube: result.youtube,
                quota: this.buildQuotaSnapshot(company),
            },
        };
    }
    async uploadLessonPdf({ auth, tenantCompany, params, request }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', company.id)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const pdfFile = request.file('file', {
            size: '50mb',
            extnames: ['pdf'],
        });
        if (!pdfFile || !pdfFile.tmpPath || !pdfFile.isValid) {
            throw new VexoraException('messages.media.invalid_pdf_file', {
                status: 422,
                code: 'E_INVALID_PDF_FILE',
            });
        }
        const fileHandle = await open(pdfFile.tmpPath, 'r');
        let isAuthenticPdf = false;
        try {
            const headerBuf = Buffer.alloc(5);
            await fileHandle.read(headerBuf, 0, 5, 0);
            isAuthenticPdf = headerBuf.toString('ascii') === '%PDF-';
        }
        finally {
            await fileHandle.close();
        }
        if (!isAuthenticPdf) {
            throw new VexoraException('messages.media.invalid_pdf_file', {
                status: 422,
                code: 'E_INVALID_PDF_FILE',
            });
        }
        const fileStats = await stat(pdfFile.tmpPath);
        const rawPages = Number(request.input('pdfTotalPages', 1));
        const pdfTotalPages = Number.isFinite(rawPages) ? Math.max(1, Math.floor(rawPages)) : 1;
        if (lesson.r2PdfKey) {
            await this.r2Service.deleteAsset(company.id, lesson.r2PdfKey, Number(lesson.fileSizeBytes || 0), user.id);
            await company.refresh();
        }
        const stream = createReadStream(pdfFile.tmpPath);
        let uploaded;
        try {
            uploaded = await this.r2Service.uploadStream({
                company,
                folder: 'pdfs',
                filename: pdfFile.clientName,
                stream,
                sizeBytes: fileStats.size,
                contentType: 'application/pdf',
                actorUserId: user.id,
            });
        }
        finally {
            stream.destroy();
        }
        lesson.r2PdfKey = uploaded.key;
        lesson.pdfOriginalFilename = pdfFile.clientName;
        lesson.pdfTotalPages = pdfTotalPages;
        lesson.fileSizeBytes = uploaded.sizeBytes;
        await lesson.save();
        await company.refresh();
        void this.queues.enqueueNotification({
            kind: 'quota_check',
            companyId: company.id,
            quotaKind: 'storage',
        });
        return {
            success: true,
            data: {
                lessonId: lesson.id,
                r2PdfKey: uploaded.key,
                pdfUrl: uploaded.url,
                filename: pdfFile.clientName,
                pdfTotalPages,
                fileSizeBytes: uploaded.sizeBytes,
                quota: this.buildQuotaSnapshot(company),
            },
        };
    }
    async deleteLessonPdf({ auth, tenantCompany, params, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', company.id)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        if (!lesson.r2PdfKey) {
            throw new VexoraException('messages.media.no_pdf_attached', {
                status: 404,
                code: 'E_NO_PDF_ATTACHED',
            });
        }
        const releasedBytes = Number(lesson.fileSizeBytes || 0);
        const deletedKey = lesson.r2PdfKey;
        await this.r2Service.deleteAsset(lesson.companyId, deletedKey, releasedBytes, user.id);
        lesson.r2PdfKey = null;
        lesson.pdfOriginalFilename = null;
        lesson.pdfTotalPages = 0;
        lesson.fileSizeBytes = 0;
        await lesson.save();
        await company.refresh();
        return {
            success: true,
            message: i18n.t('messages.course.pdf_deleted'),
            data: {
                lessonId: lesson.id,
                deletedR2Key: deletedKey,
                releasedBytes,
                quota: this.buildQuotaSnapshot(company),
            },
        };
    }
    async getLessonQuiz({ auth, tenantCompanyId, params }) {
        const user = auth.getUserOrFail();
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', tenantCompanyId)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const quiz = await Quiz.query()
            .where('lesson_id', lesson.id)
            .where('company_id', tenantCompanyId)
            .preload('questions', (q) => q.orderBy('order_index', 'asc'))
            .first();
        if (!quiz) {
            return { success: true, data: null };
        }
        const attemptsRow = await QuizAttempt.query()
            .where('quiz_id', quiz.id)
            .count('* as total')
            .first();
        return {
            success: true,
            data: {
                ...quiz.serialize(),
                hasLearnerAttempts: Number(attemptsRow?.$extras.total ?? 0) > 0,
            },
        };
    }
    async upsertLessonQuiz({ auth, tenantCompanyId, params, request, i18n }) {
        const user = auth.getUserOrFail();
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', tenantCompanyId)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const payload = await request.validateUsing(upsertQuizValidator, {
            messagesProvider: i18n.createMessagesProvider(),
        });
        for (const q of payload.questions) {
            const optionKeys = new Set(q.options.map((o) => o.key.trim().toUpperCase()));
            if (!optionKeys.has(q.correctOptionKey.trim().toUpperCase())) {
                throw new VexoraException('messages.quiz.invalid_correct_option', {
                    status: 422,
                    code: 'E_INVALID_CORRECT_OPTION',
                });
            }
        }
        const existingQuiz = await Quiz.query()
            .where('lesson_id', lesson.id)
            .where('company_id', tenantCompanyId)
            .first();
        if (existingQuiz) {
            const attemptsRow = await QuizAttempt.query()
                .where('quiz_id', existingQuiz.id)
                .count('* as total')
                .first();
            if (Number(attemptsRow?.$extras.total ?? 0) > 0) {
                throw new VexoraException('messages.quiz.locked_has_attempts', {
                    status: 409,
                    code: 'E_QUIZ_LOCKED_HAS_ATTEMPTS',
                });
            }
        }
        const quiz = await db.transaction(async (trx) => {
            const savedQuiz = await Quiz.updateOrCreate({ lessonId: lesson.id }, {
                companyId: tenantCompanyId,
                courseId: lesson.courseId,
                lessonId: lesson.id,
                title: payload.title,
                description: payload.description ?? null,
                passingScore: payload.passingScore ?? 70,
                timeLimitSeconds: payload.timeLimitSeconds ?? null,
            }, { client: trx });
            await QuizQuestion.query({ client: trx }).where('quiz_id', savedQuiz.id).delete();
            for (const [idx, q] of payload.questions.entries()) {
                await QuizQuestion.create({
                    companyId: tenantCompanyId,
                    quizId: savedQuiz.id,
                    orderIndex: q.orderIndex ?? idx,
                    questionText: q.questionText,
                    options: q.options,
                    correctOptionKey: q.correctOptionKey,
                    explanation: q.explanation,
                    expReward: q.expReward,
                }, { client: trx });
            }
            lesson.hasQuiz = true;
            await lesson.useTransaction(trx).save();
            return savedQuiz;
        });
        await quiz.load('questions', (q) => q.orderBy('order_index', 'asc'));
        return { success: true, data: quiz };
    }
    async submitForPublication({ auth, tenantCompany, params, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const course = await Course.query()
            .where('id', params.courseId)
            .where('company_id', company.id)
            .whereNull('deleted_at')
            .first();
        if (!course || (user.role === 'creator' && course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        if (course.status === 'published' || course.status === 'pending_review') {
            throw new VexoraException('messages.course.invalid_status', {
                status: 409,
                code: 'E_INVALID_COURSE_STATUS',
            });
        }
        if (company.autoPublishCourses) {
            const isFirstPublish = !course.publishExpAwarded;
            course.status = 'published';
            course.publishedAt = DateTime.utc();
            course.publishExpAwarded = true;
            await course.save();
            await CoursePublished.dispatch({
                companyId: company.id,
                creatorId: course.creatorId,
                courseId: course.id,
                courseTitle: course.title,
                isFirstPublish,
            });
            return {
                success: true,
                message: i18n.t('messages.course.published_auto'),
                data: course,
            };
        }
        course.status = 'pending_review';
        course.submittedForReviewAt = DateTime.utc();
        await course.save();
        await CourseSubmittedForReview.dispatch({
            companyId: company.id,
            courseId: course.id,
            courseTitle: course.title,
            creatorId: user.id,
            creatorName: user.fullName,
        });
        return {
            success: true,
            message: i18n.t('messages.course.submitted_for_review'),
            data: course,
        };
    }
    async deleteLessonVideo({ auth, tenantCompany, params, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', company.id)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const result = await this.streamService.deleteLessonVideo(lesson, user.id);
        await company.refresh();
        return {
            success: true,
            message: i18n.t('messages.course.video_deleted'),
            data: {
                ...result,
                quota: this.buildQuotaSnapshot(company),
            },
        };
    }
    async deleteChapter({ auth, tenantCompany, params, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const chapter = await Chapter.query()
            .where('id', params.chapterId)
            .where('company_id', company.id)
            .preload('course')
            .preload('lessons')
            .first();
        if (!chapter || (user.role === 'creator' && chapter.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        let releasedVideoSeconds = 0;
        let releasedStorageBytes = 0;
        for (const lesson of chapter.lessons) {
            if (lesson.streamVideoUid || lesson.youtubeVideoId) {
                const res = await this.streamService.deleteLessonVideo(lesson, user.id);
                releasedVideoSeconds += res.releasedVideoSeconds;
            }
            if (lesson.r2PdfKey) {
                const bytes = Number(lesson.fileSizeBytes || 0);
                await this.r2Service.deleteAsset(lesson.companyId, lesson.r2PdfKey, bytes, user.id);
                releasedStorageBytes += bytes;
            }
        }
        const removedLessonsCount = chapter.lessons.length;
        const courseId = chapter.courseId;
        await chapter.delete();
        if (removedLessonsCount > 0) {
            await db.rawQuery('UPDATE courses SET total_lessons_count = GREATEST(0, total_lessons_count - ?) WHERE id = ?', [removedLessonsCount, courseId]);
        }
        await company.refresh();
        return {
            success: true,
            message: i18n.t('messages.course.chapter_deleted'),
            data: {
                deletedChapterId: chapter.id,
                removedLessonsCount,
                releasedVideoSeconds,
                releasedStorageBytes,
                quota: this.buildQuotaSnapshot(company),
            },
        };
    }
    async deleteLesson({ auth, tenantCompany, params, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const lesson = await Lesson.query()
            .where('id', params.lessonId)
            .where('company_id', company.id)
            .preload('course')
            .first();
        if (!lesson || (user.role === 'creator' && lesson.course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        if (lesson.streamVideoUid || lesson.youtubeVideoId) {
            await this.streamService.deleteLessonVideo(lesson, user.id);
        }
        if (lesson.r2PdfKey) {
            await this.r2Service.deleteAsset(lesson.companyId, lesson.r2PdfKey, Number(lesson.fileSizeBytes || 0), user.id);
        }
        const courseId = lesson.courseId;
        await lesson.delete();
        await db.rawQuery('UPDATE courses SET total_lessons_count = GREATEST(0, total_lessons_count - 1) WHERE id = ?', [courseId]);
        await company.refresh();
        return {
            success: true,
            message: i18n.t('messages.course.lesson_deleted'),
            data: {
                quota: this.buildQuotaSnapshot(company),
            },
        };
    }
    async destroy({ auth, tenantCompany, params, i18n }) {
        const user = auth.getUserOrFail();
        const company = tenantCompany;
        const course = await Course.query()
            .where('id', params.courseId)
            .where('company_id', company.id)
            .preload('lessons')
            .first();
        if (!course || (user.role === 'creator' && course.creatorId !== user.id)) {
            throw new VexoraException('messages.tenant.not_found', { status: 404 });
        }
        const deletedVideos = [];
        for (const lesson of course.lessons) {
            if (lesson.streamVideoUid || lesson.youtubeVideoId) {
                const res = await this.streamService.deleteLessonVideo(lesson, user.id);
                if (res.streamVideoUid)
                    deletedVideos.push(res.streamVideoUid);
            }
            if (lesson.r2PdfKey) {
                await this.r2Service.deleteAsset(course.companyId, lesson.r2PdfKey, Number(lesson.fileSizeBytes || 0), user.id);
            }
        }
        if (course.thumbnailR2Key) {
            await this.r2Service.deleteAsset(course.companyId, course.thumbnailR2Key, Number(course.thumbnailSizeBytes || 0), user.id);
        }
        await course.delete();
        await company.refresh();
        return {
            success: true,
            message: i18n.t('messages.course.course_deleted'),
            data: {
                deletedCourseId: course.id,
                deletedCloudflareVideoUids: deletedVideos,
                quota: this.buildQuotaSnapshot(company),
            },
        };
    }
}
//# sourceMappingURL=creator_courses_controller.js.map