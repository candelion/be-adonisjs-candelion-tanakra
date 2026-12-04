import crypto from 'node:crypto';
import { test } from '@japa/runner';
import testUtils from '@adonisjs/core/services/test_utils';
import Company from '#models/company';
import SubscriptionPlan from '#models/subscription_plan';
import User from '#models/user';
import KnowledgeCategory from '#models/knowledge_category';
import Course from '#models/course';
import Chapter from '#models/chapter';
import Lesson from '#models/lesson';
import Quiz from '#models/quiz';
import QuizQuestion from '#models/quiz_question';
async function createTenantFixture(suffix) {
    const plan = await SubscriptionPlan.create({
        code: `starter-${suffix}-${crypto.randomBytes(3).toString('hex')}`,
        nameEn: 'Starter Plan',
        nameId: 'Paket Starter',
        priceIdr: 5_000_000,
        priceUsdCents: 32_900,
        billingCycleDays: 30,
        maxVideoSeconds: 60_000,
        maxStorageBytes: 500 * 1024 ** 3,
        maxUsers: 100,
        isActive: true,
        isPublic: true,
        sortOrder: 0,
        features: {},
    });
    const company = await Company.create({
        subscriptionPlanId: plan.id,
        name: `Tenant ${suffix}`,
        slug: `tenant-${suffix}-${crypto.randomBytes(3).toString('hex')}`,
        defaultLanguage: 'en',
        autoPublishCourses: true,
        allowSelfRegistration: true,
        billingStatus: 'active',
        maxVideoSeconds: 60_000,
        usedVideoSeconds: 0,
        uploadedVideosCount: 0,
        uploadedReelsCount: 0,
        maxStorageBytes: 500 * 1024 ** 3,
        usedStorageBytes: 0,
        uploadedFilesCount: 0,
    });
    const category = await KnowledgeCategory.create({
        companyId: company.id,
        slug: `eng-${suffix}`,
        nameEn: 'Engineering',
        nameId: 'Rekayasa',
        colorHex: '#6b21a8',
        sortOrder: 0,
        isActive: true,
    });
    const creator = await User.create({
        companyId: company.id,
        fullName: `Creator ${suffix}`,
        email: `creator-${suffix}-${crypto.randomBytes(3).toString('hex')}@vexora.test`,
        password: 'Password123!',
        role: 'creator',
        preferredLanguage: 'en',
        learnerExp: 0,
        creatorExp: 0,
        isActive: true,
    });
    const learner = await User.create({
        companyId: company.id,
        fullName: `Learner ${suffix}`,
        email: `learner-${suffix}-${crypto.randomBytes(3).toString('hex')}@vexora.test`,
        password: 'Password123!',
        role: 'learner',
        preferredLanguage: 'en',
        learnerExp: 0,
        creatorExp: 0,
        isActive: true,
    });
    return { company, category, creator, learner };
}
test.group('VEXORA Security, Tenant Isolation, Quota Refunds & Quiz Lock', (group) => {
    group.each.setup(() => testUtils.db().withGlobalTransaction());
    test('rejects Xendit webhook requests without a valid x-callback-token', async ({ client }) => {
        const res = await client.post('/api/v1/webhooks/xendit/invoice').json({
            id: 'inv_fake',
            external_id: 'INV-FAKE',
            status: 'PAID',
            amount: 5000000,
        });
        res.assertStatus(401);
        res.assertBodyContains({
            success: false,
            error: { code: 'E_INVALID_XENDIT_CALLBACK_TOKEN' },
        });
    });
    test('enforces strict tenant isolation and RBAC boundaries across companies', async ({ client, }) => {
        const tenantA = await createTenantFixture('a');
        const tenantB = await createTenantFixture('b');
        const courseB = await Course.create({
            companyId: tenantB.company.id,
            creatorId: tenantB.creator.id,
            title: 'Tenant B Confidential Course',
            slug: `tenant-b-${crypto.randomBytes(3).toString('hex')}`,
            status: 'published',
            hasCertificate: false,
            passingGrade: 70,
        });
        const tokenA = await User.accessTokens.create(tenantA.learner);
        const crossTenantRes = await client
            .get(`/api/v1/courses/${courseB.id}`)
            .bearerToken(tokenA.value.release());
        crossTenantRes.assertStatus(404);
        const creatorRes = await client
            .get('/api/v1/creator/media/quota')
            .bearerToken(tokenA.value.release());
        creatorRes.assertStatus(403);
        const adminRes = await client
            .get('/api/v1/admin/settings')
            .bearerToken(tokenA.value.release());
        adminRes.assertStatus(403);
    });
    test('tracks video duration quota, YouTube 0-quota, and refunds exact seconds on deletion', async ({ client, assert, }) => {
        const { company, category, creator } = await createTenantFixture('quota');
        const creatorToken = (await User.accessTokens.create(creator)).value.release();
        const createCourseRes = await client
            .post('/api/v1/creator/courses')
            .bearerToken(creatorToken)
            .json({
            title: 'Quota Metering Verification',
            hasCertificate: true,
            passingGrade: 70,
            knowledgeCategoryIds: [category.id],
        });
        createCourseRes.assertStatus(200);
        const courseId = createCourseRes.body().data.id;
        const chapterRes = await client
            .post(`/api/v1/creator/courses/${courseId}/chapters`)
            .bearerToken(creatorToken)
            .json({ title: 'Chapter 1' });
        chapterRes.assertStatus(200);
        const chapterId = chapterRes.body().data.id;
        const lessonRes = await client
            .post(`/api/v1/creator/chapters/${chapterId}/lessons`)
            .bearerToken(creatorToken)
            .json({ title: 'Lesson 1 Reel', contentType: 'video' });
        lessonRes.assertStatus(200);
        const lessonId = lessonRes.body().data.id;
        const ytRes = await client
            .post(`/api/v1/creator/lessons/${lessonId}/video/youtube`)
            .bearerToken(creatorToken)
            .json({
            youtubeUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
            durationSeconds: 60,
        });
        ytRes.assertStatus(200);
        await company.refresh();
        assert.equal(Number(company.usedVideoSeconds), 0);
        assert.equal(Number(company.uploadedVideosCount), 0);
        const initUpload = await client
            .post(`/api/v1/creator/lessons/${lessonId}/video/direct-upload`)
            .bearerToken(creatorToken)
            .json({
            videoFormat: 'reel',
            estimatedDurationSeconds: 90,
            maxDurationSeconds: 120,
        });
        initUpload.assertStatus(200);
        const completeUpload = await client
            .post(`/api/v1/creator/lessons/${lessonId}/video/complete`)
            .bearerToken(creatorToken)
            .json({ durationSeconds: 90, videoWidth: 1080, videoHeight: 1920 });
        completeUpload.assertStatus(200);
        await company.refresh();
        assert.equal(Number(company.usedVideoSeconds), 90);
        assert.equal(Number(company.uploadedVideosCount), 1);
        assert.equal(Number(company.uploadedReelsCount), 1);
        const deleteRes = await client
            .delete(`/api/v1/creator/lessons/${lessonId}/video`)
            .bearerToken(creatorToken);
        deleteRes.assertStatus(200);
        await company.refresh();
        assert.equal(Number(company.usedVideoSeconds), 0);
        assert.equal(Number(company.uploadedVideosCount), 0);
        assert.equal(Number(company.uploadedReelsCount), 0);
    });
    test('enforces strict one-attempt sub-chapter quiz lock with explanations', async ({ client, assert, }) => {
        const { company, creator, learner } = await createTenantFixture('quiz');
        const learnerToken = (await User.accessTokens.create(learner)).value.release();
        const course = await Course.create({
            companyId: company.id,
            creatorId: creator.id,
            title: 'Strict Quiz Course',
            slug: `strict-quiz-${crypto.randomBytes(3).toString('hex')}`,
            status: 'published',
            hasCertificate: true,
            passingGrade: 70,
        });
        const chapter = await Chapter.create({
            companyId: company.id,
            courseId: course.id,
            title: 'Chapter 1',
            orderIndex: 0,
        });
        const lesson = await Lesson.create({
            companyId: company.id,
            courseId: course.id,
            chapterId: chapter.id,
            title: 'Lesson 1',
            orderIndex: 0,
            contentType: 'video',
            videoFormat: 'standard',
            hasQuiz: true,
        });
        const quiz = await Quiz.create({
            companyId: company.id,
            courseId: course.id,
            lessonId: lesson.id,
            title: 'Checkpoint 1',
            passingScore: 70,
            timeLimitSeconds: 300,
        });
        const q1 = await QuizQuestion.create({
            companyId: company.id,
            quizId: quiz.id,
            orderIndex: 0,
            questionText: 'What is the maximum Short Reel duration in VEXORA?',
            options: [
                { key: 'A', text: '2 minutes (120 seconds)' },
                { key: 'B', text: '10 minutes' },
            ],
            correctOptionKey: 'A',
            explanation: 'Portrait Short Reels are capped strictly at 2 minutes (120 seconds).',
            expReward: 25,
        });
        const enrollRes = await client
            .post(`/api/v1/courses/${course.id}/enroll`)
            .bearerToken(learnerToken);
        enrollRes.assertStatus(200);
        const startRes = await client.post(`/api/v1/quizzes/${quiz.id}/start`).bearerToken(learnerToken);
        startRes.assertStatus(200);
        assert.notProperty(startRes.body().data.questions[0], 'correctOptionKey');
        const submitRes = await client
            .post(`/api/v1/quizzes/${quiz.id}/submit`)
            .bearerToken(learnerToken)
            .json({
            answers: [{ questionId: q1.id, selectedOptionKey: 'A' }],
        });
        submitRes.assertStatus(200);
        assert.equal(submitRes.body().data.scorePercentage, 100);
        assert.equal(submitRes.body().data.questions[0].explanation, 'Portrait Short Reels are capped strictly at 2 minutes (120 seconds).');
        const secondStartRes = await client
            .post(`/api/v1/quizzes/${quiz.id}/start`)
            .bearerToken(learnerToken);
        secondStartRes.assertStatus(409);
    });
});
//# sourceMappingURL=vexora_security_and_workflows.spec.js.map