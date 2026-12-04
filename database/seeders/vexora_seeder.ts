import { DateTime } from 'luxon'
import { BaseSeeder } from '@adonisjs/lucid/seeders'
import SubscriptionPlan from '#models/subscription_plan'
import Company from '#models/company'
import SubscriptionInvoice from '#models/subscription_invoice'
import GamificationRule from '#models/gamification_rule'
import GamificationLevel from '#models/gamification_level'
import User from '#models/user'
import KnowledgeCategory from '#models/knowledge_category'
import Course from '#models/course'
import Chapter from '#models/chapter'
import Lesson from '#models/lesson'
import CourseReview from '#models/course_review'
import Quiz from '#models/quiz'
import QuizQuestion from '#models/quiz_question'
import QuizAttempt from '#models/quiz_attempt'
import QuizAnswer from '#models/quiz_answer'
import CourseEnrollment from '#models/course_enrollment'
import LessonProgress from '#models/lesson_progress'
import Certificate from '#models/certificate'
import UserKnowledgeMetric from '#models/user_knowledge_metric'
import FeedPost from '#models/feed_post'
import FeedReaction from '#models/feed_reaction'
import FeedComment from '#models/feed_comment'
import MediaUsageLog from '#models/media_usage_log'
import Notification from '#models/notification'
import type { GamificationActionType, GamificationTrack } from '../../app/types/vexora.js'

/**
 * Comprehensive, idempotent VEXORA Demo Seeder (EN & ID bilingual data).
 * Run with: `node ace db:seed`
 *
 * Demo Login Password for all seeded users: `Password123!`
 */
export default class VexoraSeeder extends BaseSeeder {
  async run() {
    const existingCompany = await Company.findBy('slug', 'candelion-digital')
    if (existingCompany) {
      console.log('VEXORA demo data already seeded (company "candelion-digital" exists). Skipping.')
      return
    }

    const now = DateTime.utc()
    const GB = 1024 * 1024 * 1024

    // 1. Subscription Plans (Global SaaS Catalog)
    // Pricing Formula: Every Rp 5.000.000 = 1.000 video minutes + 500 GB file storage
    const starterPlan = await SubscriptionPlan.create({
      code: 'starter',
      nameEn: 'Starter Team Plan',
      nameId: 'Paket Starter Tim',
      descriptionEn:
        '1,000 video minutes (regular & 9:16 reels) + 500 GB file storage per Rp 5M tier.',
      descriptionId:
        '1.000 menit video (biasa & reels 9:16) + 500 GB penyimpanan file per paket Rp 5 juta.',
      priceIdr: 5000000,
      priceUsdCents: 32900,
      billingCycleDays: 30,
      maxVideoSeconds: 1000 * 60,
      maxStorageBytes: 500 * GB,
      maxUsers: 100,
      features: { customCertificate: true, curatorWorkflow: true, shortReels: true },
      isActive: true,
      isPublic: true,
      sortOrder: 1,
    })

    await SubscriptionPlan.create({
      code: 'enterprise',
      nameEn: 'Enterprise Plan (2x Tier)',
      nameId: 'Paket Enterprise (2x Kuota)',
      descriptionEn: '2,000 video minutes + 1,000 GB (1 TB) file storage for growing companies.',
      descriptionId: '2.000 menit video + 1.000 GB (1 TB) penyimpanan file untuk perusahaan berkembang.',
      priceIdr: 10000000,
      priceUsdCents: 65000,
      billingCycleDays: 30,
      maxVideoSeconds: 2000 * 60,
      maxStorageBytes: 1000 * GB,
      maxUsers: null,
      features: {
        customCertificate: true,
        curatorWorkflow: true,
        shortReels: true,
        prioritySupport: true,
      },
      isActive: true,
      isPublic: true,
      sortOrder: 2,
    })

    await SubscriptionPlan.create({
      code: 'scale',
      nameEn: 'Scale Plan (3x Tier)',
      nameId: 'Paket Scale (3x Kuota)',
      descriptionEn: '3,000 video minutes + 1,500 GB (1.5 TB) file storage with dedicated SLA.',
      descriptionId: '3.000 menit video + 1.500 GB (1,5 TB) penyimpanan file dengan SLA khusus.',
      priceIdr: 15000000,
      priceUsdCents: 97500,
      billingCycleDays: 30,
      maxVideoSeconds: 3000 * 60,
      maxStorageBytes: 1500 * GB,
      maxUsers: null,
      features: {
        customCertificate: true,
        curatorWorkflow: true,
        shortReels: true,
        dedicatedSla: true,
      },
      isActive: true,
      isPublic: true,
      sortOrder: 3,
    })

    // 2. Multi-Tenant Companies (2 Tenants for Isolation Verification)
    // Seeded uploaded media for candelon-digital:
    // - Videos (Cloudflare Stream): 540 + 540 + 95 (reel) + 660 + 600 = 2435 seconds (5 videos, 1 reel)
    // - YouTube link lesson: 0 seconds quota consumed
    // - Files (R2): 4 MB PDF + 6 MB PDF + 185,400 B cert = 10,671,160 bytes (3 files)
    const company = await Company.create({
      subscriptionPlanId: starterPlan.id,
      name: 'PT Candelion Digital Nusantara',
      slug: 'candelion-digital',
      primaryDomain: 'candelion.id',
      defaultLanguage: 'id',
      autoPublishCourses: false,
      billingStatus: 'active',
      subscriptionStartsAt: now.minus({ days: 10 }),
      subscriptionEndsAt: now.plus({ days: 20 }),
      maxVideoSeconds: starterPlan.maxVideoSeconds,
      usedVideoSeconds: 2435,
      maxStorageBytes: starterPlan.maxStorageBytes,
      usedStorageBytes: 10 * 1024 * 1024 + 185400,
      uploadedVideosCount: 5,
      uploadedReelsCount: 1,
      uploadedFilesCount: 3,
      certificateTemplateConfig: {
        accentColor: '#4F46E5',
        signatoryName: 'Hendra Wijaya',
        signatoryTitle: {
          en: 'VP of People & Learning',
          id: 'VP People & Pengembangan Talenta',
        },
      },
      isActive: true,
    })

    const secondCompany = await Company.create({
      subscriptionPlanId: starterPlan.id,
      name: 'Vexora Global Labs',
      slug: 'vexora-global',
      primaryDomain: 'vexoraglobal.com',
      defaultLanguage: 'en',
      autoPublishCourses: true,
      billingStatus: 'active',
      subscriptionStartsAt: now.minus({ days: 5 }),
      subscriptionEndsAt: now.plus({ days: 25 }),
      maxVideoSeconds: starterPlan.maxVideoSeconds,
      usedVideoSeconds: 0,
      maxStorageBytes: starterPlan.maxStorageBytes,
      usedStorageBytes: 0,
      uploadedVideosCount: 0,
      uploadedReelsCount: 0,
      uploadedFilesCount: 0,
      certificateTemplateConfig: { accentColor: '#059669' },
      isActive: true,
    })

    await SubscriptionInvoice.create({
      companyId: company.id,
      subscriptionPlanId: starterPlan.id,
      invoiceNumber: 'INV-20261122-CAND01',
      currency: 'IDR',
      amount: 5000000,
      status: 'paid',
      paymentGateway: 'xendit',
      periodStartsAt: now.minus({ days: 10 }),
      periodEndsAt: now.plus({ days: 20 }),
      paidAt: now.minus({ days: 10 }),
      metadata: { planCode: 'starter' },
    })

    // 3. Dynamic Gamification Rules (9 Activity Rules EN/ID)
    const rulesSeed: {
      track: GamificationTrack
      actionType: GamificationActionType
      expAmount: number
      labelEn: string
      labelId: string
    }[] = [
      {
        track: 'learner',
        actionType: 'lesson_video_completed',
        expAmount: 30,
        labelEn: 'Complete Video Lesson (>= 90%)',
        labelId: 'Menyelesaikan Video Sub-bab (>= 90%)',
      },
      {
        track: 'learner',
        actionType: 'lesson_pdf_completed',
        expAmount: 25,
        labelEn: 'Complete PDF Material (100% pages)',
        labelId: 'Membaca Materi PDF (100% halaman)',
      },
      {
        track: 'learner',
        actionType: 'quiz_passed',
        expAmount: 60,
        labelEn: 'Pass Sub-Chapter Quiz',
        labelId: 'Lulus Kuis Sub-bab',
      },
      {
        track: 'learner',
        actionType: 'quiz_top_rank',
        expAmount: 100,
        labelEn: 'Claim #1 Quiz Leaderboard Rank',
        labelId: 'Meraih Peringkat #1 Leaderboard Kuis',
      },
      {
        track: 'learner',
        actionType: 'course_completed',
        expAmount: 200,
        labelEn: 'Complete Full Course',
        labelId: 'Menyelesaikan 100% Course',
      },
      {
        track: 'learner',
        actionType: 'certificate_earned',
        expAmount: 150,
        labelEn: 'Earn Verified E-Certificate',
        labelId: 'Meraih E-Certificate Terverifikasi',
      },
      {
        track: 'creator',
        actionType: 'creator_course_published',
        expAmount: 250,
        labelEn: 'Publish New Approved Course',
        labelId: 'Mempublikasikan Course Baru',
      },
      {
        track: 'creator',
        actionType: 'creator_lesson_added',
        expAmount: 40,
        labelEn: 'Upload New Lesson Content',
        labelId: 'Menambahkan Materi Sub-bab Baru',
      },
      {
        track: 'creator',
        actionType: 'creator_course_completed_by_learner',
        expAmount: 50,
        labelEn: 'Learner Completed Your Course',
        labelId: 'Learner Menyelesaikan Course Anda',
      },
    ]

    for (const r of rulesSeed) {
      await GamificationRule.create({
        companyId: company.id,
        ...r,
        isActive: true,
      })
    }

    // 4. Dynamic Gamification Levels (Learner & Creator Tracks EN/ID)
    const learnerLevels = await GamificationLevel.createMany([
      {
        companyId: company.id,
        track: 'learner',
        levelNumber: 1,
        nameEn: 'Rookie',
        nameId: 'Pemula',
        minExp: 0,
        badgeColor: '#64748B',
      },
      {
        companyId: company.id,
        track: 'learner',
        levelNumber: 2,
        nameEn: 'Apprentice',
        nameId: 'Perintis',
        minExp: 500,
        badgeColor: '#0284C7',
      },
      {
        companyId: company.id,
        track: 'learner',
        levelNumber: 3,
        nameEn: 'Practitioner',
        nameId: 'Praktisi',
        minExp: 1500,
        badgeColor: '#059669',
      },
      {
        companyId: company.id,
        track: 'learner',
        levelNumber: 4,
        nameEn: 'Builder',
        nameId: 'Pembangun',
        minExp: 3000,
        badgeColor: '#D97706',
      },
      {
        companyId: company.id,
        track: 'learner',
        levelNumber: 5,
        nameEn: 'Explorer',
        nameId: 'Penjelajah Ahli',
        minExp: 4000,
        badgeColor: '#7C3AED',
      },
      {
        companyId: company.id,
        track: 'learner',
        levelNumber: 6,
        nameEn: 'Master Strategist',
        nameId: 'Ahli Strategi Utama',
        minExp: 4500,
        badgeColor: '#4F46E5',
      },
    ])

    const creatorLevels = await GamificationLevel.createMany([
      {
        companyId: company.id,
        track: 'creator',
        levelNumber: 1,
        nameEn: 'Author',
        nameId: 'Penulis Materi',
        minExp: 0,
        badgeColor: '#64748B',
      },
      {
        companyId: company.id,
        track: 'creator',
        levelNumber: 2,
        nameEn: 'Contributor',
        nameId: 'Kontributor Aktif',
        minExp: 1000,
        badgeColor: '#059669',
      },
      {
        companyId: company.id,
        track: 'creator',
        levelNumber: 3,
        nameEn: 'Mentor',
        nameId: 'Mentor Tim',
        minExp: 2000,
        badgeColor: '#D97706',
      },
      {
        companyId: company.id,
        track: 'creator',
        levelNumber: 4,
        nameEn: 'Master Creator',
        nameId: 'Kreator Utama',
        minExp: 2500,
        badgeColor: '#DB2777',
      },
    ])

    // 5. Users (All 5 Roles + Cross-Tenant User)
    await User.create({
      companyId: null,
      role: 'platform_super_admin',
      fullName: 'VEXORA Super Admin',
      email: 'superadmin@vexora.app',
      password: 'Password123!',
      preferredLanguage: 'en',
      jobTitle: 'Platform Owner',
      isActive: true,
    })

    const adminUser = await User.create({
      companyId: company.id,
      role: 'company_admin',
      fullName: 'Hendra Wijaya',
      email: 'admin@candelion.id',
      password: 'Password123!',
      preferredLanguage: 'id',
      jobTitle: 'VP People & Learning',
      department: 'Human Capital',
      learnerExp: 1620,
      learnerLevelId: learnerLevels[2].id,
      creatorExp: 1100,
      creatorLevelId: creatorLevels[1].id,
      isActive: true,
    })

    const curatorUser = await User.create({
      companyId: company.id,
      role: 'curator',
      fullName: 'Sinta Dewi',
      email: 'curator@candelion.id',
      password: 'Password123!',
      preferredLanguage: 'id',
      jobTitle: 'Lead Learning Quality Curator',
      department: 'Corporate Academy',
      learnerExp: 2200,
      learnerLevelId: learnerLevels[2].id,
      creatorExp: 2180,
      creatorLevelId: creatorLevels[2].id,
      isActive: true,
    })

    const creatorUser = await User.create({
      companyId: company.id,
      role: 'creator',
      fullName: 'Raka Mahendra',
      email: 'creator@candelion.id',
      password: 'Password123!',
      preferredLanguage: 'en',
      jobTitle: 'Principal Software Architect',
      department: 'Engineering',
      bio: 'Sharing scalable architecture & cloud security blueprints across Candelion teams.',
      learnerExp: 3150,
      learnerLevelId: learnerLevels[3].id,
      creatorExp: 2950,
      creatorLevelId: creatorLevels[3].id,
      isActive: true,
    })

    const ayuLearner = await User.create({
      companyId: company.id,
      role: 'learner',
      fullName: 'Ayu Pratiwi',
      email: 'ayu@candelion.id',
      password: 'Password123!',
      preferredLanguage: 'id',
      jobTitle: 'Senior Product Manager',
      department: 'Product Strategy',
      bio: 'Passionate about Enterprise AI Governance & B2B SaaS growth.',
      learnerExp: 4820,
      learnerLevelId: learnerLevels[5].id,
      creatorExp: 1420,
      creatorLevelId: creatorLevels[1].id,
      isActive: true,
    })

    const nadiaLearner = await User.create({
      companyId: company.id,
      role: 'learner',
      fullName: 'Nadia Kusuma',
      email: 'nadia@candelion.id',
      password: 'Password123!',
      preferredLanguage: 'en',
      jobTitle: 'Senior Data Analyst',
      department: 'Data & Analytics',
      learnerExp: 4190,
      learnerLevelId: learnerLevels[4].id,
      creatorExp: 0,
      creatorLevelId: creatorLevels[0].id,
      isActive: true,
    })

    const budiLearner = await User.create({
      companyId: company.id,
      role: 'learner',
      fullName: 'Budi Santoso',
      email: 'budi@candelion.id',
      password: 'Password123!',
      preferredLanguage: 'id',
      jobTitle: 'Backend Engineer',
      department: 'Engineering',
      learnerExp: 3420,
      learnerLevelId: learnerLevels[3].id,
      creatorExp: 0,
      creatorLevelId: creatorLevels[0].id,
      isActive: true,
    })

    await User.create({
      companyId: secondCompany.id,
      role: 'company_admin',
      fullName: 'Clara Bennett',
      email: 'admin@vexoraglobal.com',
      password: 'Password123!',
      preferredLanguage: 'en',
      jobTitle: 'Head of Enablement',
      isActive: true,
    })

    // 6. Dynamic Bilingual Knowledge Categories (Jenis Ilmu)
    const [catEng, catLead, catData, catProd, catSec] = await KnowledgeCategory.createMany([
      {
        companyId: company.id,
        slug: 'engineering',
        nameEn: 'Engineering',
        nameId: 'Rekayasa Perangkat Lunak',
        colorHex: '#4F46E5',
        iconName: 'code',
        sortOrder: 1,
        isActive: true,
      },
      {
        companyId: company.id,
        slug: 'leadership',
        nameEn: 'Leadership',
        nameId: 'Kepemimpinan',
        colorHex: '#059669',
        iconName: 'users',
        sortOrder: 2,
        isActive: true,
      },
      {
        companyId: company.id,
        slug: 'data-ai',
        nameEn: 'Data & AI',
        nameId: 'Data & Kecerdasan Buatan',
        colorHex: '#D97706',
        iconName: 'brain',
        sortOrder: 3,
        isActive: true,
      },
      {
        companyId: company.id,
        slug: 'product-strategy',
        nameEn: 'Product Strategy',
        nameId: 'Strategi Produk',
        colorHex: '#DB2777',
        iconName: 'target',
        sortOrder: 4,
        isActive: true,
      },
      {
        companyId: company.id,
        slug: 'cybersecurity',
        nameEn: 'Cybersecurity',
        nameId: 'Keamanan Siber',
        colorHex: '#0284C7',
        iconName: 'shield',
        sortOrder: 5,
        isActive: true,
      },
    ])

    // 7. Courses, Chapters, Lessons & Quizzes (Mandatory Explanation)
    const courseAi = await Course.create({
      companyId: company.id,
      creatorId: creatorUser.id,
      title: 'Enterprise AI Governance & Responsible Deployment',
      slug: 'enterprise-ai-governance',
      description:
        'Master risk controls, prompt security, evaluation frameworks, and regulatory compliance for enterprise AI rollouts.',
      hasCertificate: true,
      passingGrade: 80,
      status: 'published',
      totalLessonsCount: 3,
      totalDurationSeconds: 1175,
      enrolledCount: 3,
      completedCount: 1,
      publishExpAwarded: true,
      publishedAt: now.minus({ days: 7 }),
    })

    await courseAi.related('knowledgeCategories').sync({
      [catData.id]: { company_id: company.id },
      [catLead.id]: { company_id: company.id },
    })

    const chAi1 = await Chapter.create({
      companyId: company.id,
      courseId: courseAi.id,
      title: 'Chapter 1: Foundations of AI Risk & Policy',
      orderIndex: 0,
    })

    const lessonAi1 = await Lesson.create({
      companyId: company.id,
      courseId: courseAi.id,
      chapterId: chAi1.id,
      title: '1.1 Enterprise Data Privacy & Model Guardrails',
      description: 'Learn how to enforce PII redaction and tenant isolation across LLM workloads.',
      orderIndex: 0,
      contentType: 'video_and_pdf',
      videoSource: 'cloudflare_stream',
      videoFormat: 'standard',
      videoAspectRatio: '16:9',
      videoWidth: 1920,
      videoHeight: 1080,
      streamVideoUid: 'demo_ai_governance_01',
      streamVideoStatus: 'ready',
      videoDurationSeconds: 540,
      videoQuotaDeducted: true,
      r2PdfKey: `tenants/${company.id}/pdfs/ai-governance-handbook.pdf`,
      pdfOriginalFilename: 'ai-governance-handbook.pdf',
      pdfTotalPages: 6,
      fileSizeBytes: 4 * 1024 * 1024,
      hasQuiz: true,
      isPreview: true,
    })

    const lessonAi2 = await Lesson.create({
      companyId: company.id,
      courseId: courseAi.id,
      chapterId: chAi1.id,
      title: '1.2 Auditing Model Quality & Human-in-the-Loop Reviews',
      description: 'Operationalize continuous evaluation scorecards and escalation workflows.',
      orderIndex: 1,
      contentType: 'video',
      videoSource: 'cloudflare_stream',
      videoFormat: 'standard',
      videoAspectRatio: '16:9',
      videoWidth: 1920,
      videoHeight: 1080,
      streamVideoUid: 'demo_ai_governance_02',
      streamVideoStatus: 'ready',
      videoDurationSeconds: 540,
      videoQuotaDeducted: true,
      hasQuiz: false,
      isPreview: false,
    })

    await Lesson.create({
      companyId: company.id,
      courseId: courseAi.id,
      chapterId: chAi1.id,
      title: '1.3 Quick Reel: 90-Second Prompt Injection Checklist',
      description: 'Portrait mobile short reel summarizing top 3 prompt-security defenses.',
      orderIndex: 2,
      contentType: 'video',
      videoSource: 'cloudflare_stream',
      videoFormat: 'reel',
      videoAspectRatio: '9:16',
      videoWidth: 1080,
      videoHeight: 1920,
      streamVideoUid: 'demo_ai_reel_01',
      streamVideoStatus: 'ready',
      videoDurationSeconds: 95,
      videoQuotaDeducted: true,
      hasQuiz: false,
      isPreview: true,
    })

    const quizAi1 = await Quiz.create({
      companyId: company.id,
      courseId: courseAi.id,
      lessonId: lessonAi1.id,
      title: 'AI Governance Guardrails Mastery Quiz',
      description: 'Strict 1-attempt sub-chapter quiz testing enterprise AI privacy controls.',
      passingScore: 80,
      timeLimitSeconds: 300,
    })

    const [qAi1, qAi2] = await QuizQuestion.createMany([
      {
        companyId: company.id,
        quizId: quizAi1.id,
        orderIndex: 0,
        questionText:
          'What is the first control required before sending corporate customer records to an external LLM API?',
        options: [
          { key: 'A', text: 'Automated PII redaction & zero-data-retention enterprise agreement' },
          { key: 'B', text: 'Compressing the CSV file into a ZIP archive' },
          { key: 'C', text: 'Sending raw records in smaller batches' },
        ],
        correctOptionKey: 'A',
        explanation:
          'PII redaction paired with a zero-data-retention DPA prevents sensitive customer data leakage and unintended model training exposure.',
        expReward: 50,
      },
      {
        companyId: company.id,
        quizId: quizAi1.id,
        orderIndex: 1,
        questionText:
          'Why must multi-tenant retrieval pipelines filter vector searches strictly by company_id?',
        options: [
          { key: 'A', text: 'To increase token generation latency' },
          {
            key: 'B',
            text: 'To guarantee zero cross-tenant knowledge leakage between B2B clients',
          },
          { key: 'C', text: 'To reduce database storage size' },
        ],
        correctOptionKey: 'B',
        explanation:
          'Tenant-scoped filtering ensures documents belonging to Company A are never surfaced inside prompts or embeddings for Company B.',
        expReward: 50,
      },
    ])

    // Course 2 (Published): Distributed Systems
    const courseDist = await Course.create({
      companyId: company.id,
      creatorId: creatorUser.id,
      title: 'Distributed Systems & Multi-Tenant Architecture',
      slug: 'distributed-systems-multi-tenant',
      description:
        'Hands-on blueprint for PostgreSQL tenant isolation, Redis Sorted Set leaderboards, and idempotent webhooks.',
      hasCertificate: true,
      passingGrade: 75,
      status: 'published',
      totalLessonsCount: 3,
      totalDurationSeconds: 1320,
      enrolledCount: 2,
      completedCount: 0,
      publishExpAwarded: true,
      publishedAt: now.minus({ days: 4 }),
    })

    await courseDist.related('knowledgeCategories').sync({
      [catEng.id]: { company_id: company.id },
      [catSec.id]: { company_id: company.id },
    })

    const chDist1 = await Chapter.create({
      companyId: company.id,
      courseId: courseDist.id,
      title: 'Chapter 1: Tenant Isolation & Quota Ledgers',
      orderIndex: 0,
    })

    await Lesson.createMany([
      {
        companyId: company.id,
        courseId: courseDist.id,
        chapterId: chDist1.id,
        title: '1.1 PostgreSQL Composite Tenant Indexes',
        orderIndex: 0,
        contentType: 'video_and_pdf',
        videoSource: 'cloudflare_stream',
        videoFormat: 'standard',
        videoAspectRatio: '16:9',
        videoWidth: 1920,
        videoHeight: 1080,
        streamVideoUid: 'demo_dist_sys_01',
        streamVideoStatus: 'ready',
        videoDurationSeconds: 660,
        videoQuotaDeducted: true,
        r2PdfKey: `tenants/${company.id}/pdfs/postgres-multi-tenant.pdf`,
        pdfOriginalFilename: 'postgres-multi-tenant.pdf',
        pdfTotalPages: 8,
        fileSizeBytes: 6 * 1024 * 1024,
        hasQuiz: false,
      },
      {
        companyId: company.id,
        courseId: courseDist.id,
        chapterId: chDist1.id,
        title: '1.2 Redis Sorted Sets & Tie-Breaker Scoring',
        orderIndex: 1,
        contentType: 'video',
        videoSource: 'cloudflare_stream',
        videoFormat: 'standard',
        videoAspectRatio: '16:9',
        videoWidth: 1920,
        videoHeight: 1080,
        streamVideoUid: 'demo_dist_sys_02',
        streamVideoStatus: 'ready',
        videoDurationSeconds: 600,
        videoQuotaDeducted: true,
        hasQuiz: false,
      },
      {
        companyId: company.id,
        courseId: courseDist.id,
        chapterId: chDist1.id,
        title: '1.3 YouTube Short: Idempotent Webhook Keys in 60s',
        description: 'External YouTube Shorts lesson that uses 0 minutes of company video quota.',
        orderIndex: 2,
        contentType: 'video',
        videoSource: 'youtube',
        videoFormat: 'reel',
        videoAspectRatio: '9:16',
        youtubeUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
        youtubeVideoId: 'aqz-KE-bpKQ',
        videoDurationSeconds: 60,
        videoQuotaDeducted: false,
        hasQuiz: false,
        isPreview: true,
      },
    ])

    // Course 3 (Pending Review in Curator QC Queue)
    const coursePending = await Course.create({
      companyId: company.id,
      creatorId: creatorUser.id,
      title: 'Cloud Security & Zero Trust Architecture',
      slug: 'cloud-security-zero-trust',
      description:
        'Implementing least-privilege IAM, Cloudflare Zero Trust, and webhook HMAC verification.',
      hasCertificate: true,
      passingGrade: 80,
      status: 'pending_review',
      totalLessonsCount: 1,
      totalDurationSeconds: 0,
      submittedForReviewAt: now.minus({ hours: 3 }),
    })

    await coursePending.related('knowledgeCategories').sync({
      [catSec.id]: { company_id: company.id },
      [catEng.id]: { company_id: company.id },
    })

    const chSec1 = await Chapter.create({
      companyId: company.id,
      courseId: coursePending.id,
      title: 'Chapter 1: Zero Trust Fundamentals',
      orderIndex: 0,
    })

    await Lesson.create({
      companyId: company.id,
      courseId: coursePending.id,
      chapterId: chSec1.id,
      title: '1.1 IAM Least Privilege & Signed URLs',
      orderIndex: 0,
      contentType: 'video',
      hasQuiz: false,
    })

    // Course 4 (Revision Needed with Curator Review Notes)
    const courseRevision = await Course.create({
      companyId: company.id,
      creatorId: creatorUser.id,
      title: 'Executive Communication for Tech Leads',
      slug: 'executive-communication-tech-leads',
      description: 'Structure board-ready engineering proposals using the Pyramid Principle.',
      hasCertificate: false,
      passingGrade: 70,
      status: 'revision_needed',
      totalLessonsCount: 1,
      totalDurationSeconds: 0,
    })

    await courseRevision.related('knowledgeCategories').sync({
      [catLead.id]: { company_id: company.id },
      [catProd.id]: { company_id: company.id },
    })

    const chRev1 = await Chapter.create({
      companyId: company.id,
      courseId: courseRevision.id,
      title: 'Chapter 1: Structuring High-Impact Memos',
      orderIndex: 0,
    })

    const lessonRev1 = await Lesson.create({
      companyId: company.id,
      courseId: courseRevision.id,
      chapterId: chRev1.id,
      title: '1.1 One-Page Architecture Decision Records',
      orderIndex: 0,
      contentType: 'pdf',
      hasQuiz: false,
    })

    await CourseReview.create({
      companyId: company.id,
      courseId: courseRevision.id,
      curatorId: curatorUser.id,
      submittedByCreatorId: creatorUser.id,
      submissionRound: 1,
      decision: 'rejected_with_notes',
      overallNotes:
        'Great outline! Please attach the ADR template PDF and add at least 3 quiz questions.',
      lessonNotes: [
        {
          chapterId: chRev1.id,
          lessonId: lessonRev1.id,
          note: 'Please upload the annotated PDF template and include explanations for every quiz item.',
        },
      ],
      reviewedAt: now.minus({ days: 1 }),
    })

    // 8. Enrollments, Lesson Progress, Strict 1x Quiz Attempts & E-Certificate
    await CourseEnrollment.createMany([
      {
        companyId: company.id,
        userId: ayuLearner.id,
        courseId: courseAi.id,
        completedLessonsCount: 2,
        progressPercentage: 100,
        averageQuizScore: 100,
        isCompleted: true,
        completionExpAwarded: true,
        creatorCompletionExpAwarded: true,
        enrolledAt: now.minus({ days: 5 }),
        lastAccessedAt: now.minus({ hours: 2 }),
        completedAt: now.minus({ hours: 2 }),
      },
      {
        companyId: company.id,
        userId: nadiaLearner.id,
        courseId: courseAi.id,
        completedLessonsCount: 1,
        progressPercentage: 50,
        averageQuizScore: 100,
        isCompleted: false,
        enrolledAt: now.minus({ days: 3 }),
        lastAccessedAt: now.minus({ hours: 4 }),
      },
      {
        companyId: company.id,
        userId: budiLearner.id,
        courseId: courseAi.id,
        completedLessonsCount: 1,
        progressPercentage: 50,
        averageQuizScore: 50,
        isCompleted: false,
        enrolledAt: now.minus({ days: 2 }),
        lastAccessedAt: now.minus({ hours: 6 }),
      },
    ])

    await LessonProgress.createMany([
      {
        companyId: company.id,
        userId: ayuLearner.id,
        courseId: courseAi.id,
        lessonId: lessonAi1.id,
        lastWatchedSecond: 520,
        uniqueWatchedSeconds: 510,
        watchedSegments: [[0, 510]],
        videoWatchPercentage: 94.44,
        videoCompleted: true,
        videoCompletedAt: now.minus({ hours: 3 }),
        pdfPagesRead: [1, 2, 3, 4, 5, 6],
        lastPdfPage: 6,
        pdfReadPercentage: 100,
        pdfCompleted: true,
        pdfCompletedAt: now.minus({ hours: 3 }),
        isCompleted: true,
        expAwarded: true,
        completedAt: now.minus({ hours: 3 }),
      },
      {
        companyId: company.id,
        userId: ayuLearner.id,
        courseId: courseAi.id,
        lessonId: lessonAi2.id,
        lastWatchedSecond: 515,
        uniqueWatchedSeconds: 505,
        watchedSegments: [[0, 505]],
        videoWatchPercentage: 93.52,
        videoCompleted: true,
        videoCompletedAt: now.minus({ hours: 2 }),
        isCompleted: true,
        expAwarded: true,
        completedAt: now.minus({ hours: 2 }),
      },
    ])

    // Quiz Attempts demonstrating Tie-Breaker (Nadia: 100% in 42s -> #1; Ayu: 100% in 65s -> #2)
    const nadiaAttempt = await QuizAttempt.create({
      companyId: company.id,
      quizId: quizAi1.id,
      userId: nadiaLearner.id,
      status: 'submitted',
      startedAt: now.minus({ hours: 4, seconds: 42 }),
      submittedAt: now.minus({ hours: 4 }),
      durationSeconds: 42,
      scorePercentage: 100,
      correctCount: 2,
      totalQuestions: 2,
      earnedExp: 100,
      isPassed: true,
    })

    const ayuAttempt = await QuizAttempt.create({
      companyId: company.id,
      quizId: quizAi1.id,
      userId: ayuLearner.id,
      status: 'submitted',
      startedAt: now.minus({ hours: 3, seconds: 65 }),
      submittedAt: now.minus({ hours: 3 }),
      durationSeconds: 65,
      scorePercentage: 100,
      correctCount: 2,
      totalQuestions: 2,
      earnedExp: 100,
      isPassed: true,
    })

    await QuizAnswer.createMany([
      {
        companyId: company.id,
        quizAttemptId: nadiaAttempt.id,
        quizQuestionId: qAi1.id,
        selectedOptionKey: 'A',
        isCorrect: true,
        earnedExp: 50,
      },
      {
        companyId: company.id,
        quizAttemptId: nadiaAttempt.id,
        quizQuestionId: qAi2.id,
        selectedOptionKey: 'B',
        isCorrect: true,
        earnedExp: 50,
      },
      {
        companyId: company.id,
        quizAttemptId: ayuAttempt.id,
        quizQuestionId: qAi1.id,
        selectedOptionKey: 'A',
        isCorrect: true,
        earnedExp: 50,
      },
      {
        companyId: company.id,
        quizAttemptId: ayuAttempt.id,
        quizQuestionId: qAi2.id,
        selectedOptionKey: 'B',
        isCorrect: true,
        earnedExp: 50,
      },
    ])

    const ayuCert = await Certificate.create({
      companyId: company.id,
      userId: ayuLearner.id,
      courseId: courseAi.id,
      certificateNumber: 'VEX-2026-9A4C2E',
      r2PdfKey: `tenants/${company.id}/certificates/VEX-2026-9A4C2E.pdf`,
      pdfUrl: `http://localhost:3333/uploads/tenants/${company.id}/certificates/VEX-2026-9A4C2E.pdf`,
      fileSizeBytes: 185400,
      finalQuizAverage: 100,
      issuedLanguage: 'id',
      recipientNameSnapshot: ayuLearner.fullName,
      courseTitleSnapshot: courseAi.title,
      companyNameSnapshot: company.name,
      templateSnapshot: company.certificateTemplateConfig as Record<string, unknown>,
      issuedAt: now.minus({ hours: 2 }),
    })

    // 9. User Behavior Matrix Aggregation (Radar Chart Data)
    const matrixSeed = [
      { userId: ayuLearner.id, catId: catEng.id, pts: 380, l: 14, q: 5, c: 2 },
      { userId: ayuLearner.id, catId: catLead.id, pts: 440, l: 18, q: 6, c: 3 },
      { userId: ayuLearner.id, catId: catData.id, pts: 520, l: 22, q: 8, c: 4 },
      { userId: ayuLearner.id, catId: catProd.id, pts: 470, l: 19, q: 7, c: 3 },
      { userId: ayuLearner.id, catId: catSec.id, pts: 290, l: 10, q: 3, c: 1 },
      { userId: nadiaLearner.id, catId: catData.id, pts: 560, l: 24, q: 9, c: 4 },
      { userId: nadiaLearner.id, catId: catEng.id, pts: 410, l: 16, q: 6, c: 2 },
      { userId: nadiaLearner.id, catId: catLead.id, pts: 240, l: 8, q: 3, c: 1 },
      { userId: budiLearner.id, catId: catEng.id, pts: 510, l: 20, q: 7, c: 3 },
      { userId: budiLearner.id, catId: catSec.id, pts: 390, l: 15, q: 5, c: 2 },
    ]

    for (const m of matrixSeed) {
      await UserKnowledgeMetric.create({
        companyId: company.id,
        userId: m.userId,
        knowledgeCategoryId: m.catId,
        activityPoints: m.pts,
        lessonsCompletedCount: m.l,
        quizzesCompletedCount: m.q,
        coursesCompletedCount: m.c,
        lastActivityAt: now.minus({ hours: 2 }),
      })
    }

    // 10. Bilingual Social Recognition Feed Posts, Reactions & Comments
    const postCert = await FeedPost.create({
      companyId: company.id,
      actorUserId: ayuLearner.id,
      postType: 'certificate_earned',
      titleI18n: {
        en: 'Ayu Pratiwi earned an E-Certificate for "Enterprise AI Governance & Responsible Deployment"!',
        id: 'Ayu Pratiwi meraih E-Certificate untuk "Enterprise AI Governance & Responsible Deployment"!',
      },
      bodyI18n: {
        en: 'Ayu Pratiwi graduated with a 100% quiz average and unlocked a verified E-Certificate.',
        id: 'Ayu Pratiwi lulus dengan rata-rata nilai kuis 100% dan memperoleh E-Certificate terverifikasi.',
      },
      metadata: {
        courseId: courseAi.id,
        certificateId: ayuCert.id,
        verificationCode: ayuCert.verificationCode,
        averageQuizScore: 100,
      },
      referenceType: 'certificate',
      referenceId: ayuCert.id,
      reactionsCount: 3,
      commentsCount: 2,
      isPinned: true,
    })

    const postQuizRank = await FeedPost.create({
      companyId: company.id,
      actorUserId: nadiaLearner.id,
      postType: 'quiz_rank_one',
      titleI18n: {
        en: 'Nadia Kusuma claimed #1 on "AI Governance Guardrails Mastery Quiz"!',
        id: 'Nadia Kusuma meraih Peringkat #1 pada kuis "AI Governance Guardrails Mastery Quiz"!',
      },
      bodyI18n: {
        en: 'Nadia Kusuma topped the quiz leaderboard with 100% (100 EXP) in 42s!',
        id: 'Nadia Kusuma memuncaki papan peringkat kuis dengan skor 100% (100 EXP) dalam 42 detik!',
      },
      metadata: { quizId: quizAi1.id, scorePercentage: 100, durationSeconds: 42, rank: 1 },
      referenceType: 'quiz_attempt',
      referenceId: nadiaAttempt.id,
      reactionsCount: 2,
      commentsCount: 0,
    })

    await FeedPost.create({
      companyId: company.id,
      actorUserId: creatorUser.id,
      postType: 'course_published',
      titleI18n: {
        en: 'New Course Published: "Distributed Systems & Multi-Tenant Architecture"',
        id: 'Course Baru Rilis: "Distributed Systems & Multi-Tenant Architecture"',
      },
      bodyI18n: {
        en: 'Raka Mahendra just published a brand-new course. Start learning today!',
        id: 'Raka Mahendra baru saja merilis course baru. Ayo mulai belajar sekarang!',
      },
      metadata: { courseId: courseDist.id },
      referenceType: 'course',
      referenceId: courseDist.id,
      reactionsCount: 0,
      commentsCount: 0,
    })

    await FeedReaction.createMany([
      {
        companyId: company.id,
        feedPostId: postCert.id,
        userId: budiLearner.id,
        reactionType: 'celebrate',
      },
      {
        companyId: company.id,
        feedPostId: postCert.id,
        userId: creatorUser.id,
        reactionType: 'fire',
      },
      {
        companyId: company.id,
        feedPostId: postCert.id,
        userId: adminUser.id,
        reactionType: 'insightful',
      },
      {
        companyId: company.id,
        feedPostId: postQuizRank.id,
        userId: ayuLearner.id,
        reactionType: 'fire',
      },
      {
        companyId: company.id,
        feedPostId: postQuizRank.id,
        userId: budiLearner.id,
        reactionType: 'like',
      },
    ])

    await FeedComment.createMany([
      {
        companyId: company.id,
        feedPostId: postCert.id,
        userId: budiLearner.id,
        body: 'Selamat Ayu! Keren banget rata-rata kuisnya 100%!',
      },
      {
        companyId: company.id,
        feedPostId: postCert.id,
        userId: creatorUser.id,
        body: 'Amazing mastery of AI governance guardrails, Ayu!',
      },
    ])

    // 11. Media Quota Usage Ledger
    await MediaUsageLog.createMany([
      {
        companyId: company.id,
        actorUserId: creatorUser.id,
        mediaProvider: 'cloudflare_stream',
        operation: 'consume',
        videoSecondsDelta: 1175,
        storageBytesDelta: 0,
        videoCountDelta: 3,
        fileCountDelta: 0,
        assetReference: 'demo_ai_governance_01',
        idempotencyKey: 'seed:cf_stream:demo_ai_governance_01',
        metadata: { courseId: courseAi.id, includesReel: true },
      },
      {
        companyId: company.id,
        actorUserId: creatorUser.id,
        mediaProvider: 'cloudflare_r2',
        operation: 'consume',
        videoSecondsDelta: 0,
        storageBytesDelta: 10 * 1024 * 1024,
        videoCountDelta: 0,
        fileCountDelta: 2,
        assetReference: `tenants/${company.id}/pdfs/ai-governance-handbook.pdf`,
        idempotencyKey: 'seed:cf_r2:ai-governance-handbook',
        metadata: { courseId: courseAi.id },
      },
    ])

    // 12. Sample Bilingual In-App Notifications
    await Notification.createMany([
      {
        companyId: company.id,
        userId: curatorUser.id,
        actorUserId: creatorUser.id,
        type: 'course_submitted_for_review',
        titleI18n: {
          en: 'New Course Awaiting QC Review',
          id: 'Course Baru Menunggu Kurasi QC',
        },
        bodyI18n: {
          en: `${creatorUser.fullName} submitted "${coursePending.title}" for quality control review.`,
          id: `${creatorUser.fullName} mengajukan course "${coursePending.title}" untuk ditinjau oleh Kurator QC.`,
        },
        actionUrl: '/curator',
        referenceType: 'course',
        referenceId: coursePending.id,
        metadata: { courseId: coursePending.id },
      },
      {
        companyId: company.id,
        userId: creatorUser.id,
        actorUserId: curatorUser.id,
        type: 'course_revision_needed',
        titleI18n: {
          en: 'Course Revision Requested by Curator',
          id: 'Permintaan Revisi Course dari Kurator',
        },
        bodyI18n: {
          en: `${curatorUser.fullName} requested revisions on "${courseRevision.title}". Please attach the ADR template PDF.`,
          id: `${curatorUser.fullName} meminta revisi pada "${courseRevision.title}". Mohon lengkapi PDF template ADR.`,
        },
        actionUrl: '/creator',
        referenceType: 'course',
        referenceId: courseRevision.id,
        metadata: { courseId: courseRevision.id },
      },
      {
        companyId: company.id,
        userId: ayuLearner.id,
        actorUserId: null,
        type: 'certificate_issued',
        titleI18n: {
          en: 'Your Verified E-Certificate Is Ready',
          id: 'E-Certificate Terverifikasi Anda Siap',
        },
        bodyI18n: {
          en: `Congratulations! Your E-Certificate for "${courseAi.title}" (100% average) is ready to download.`,
          id: `Selamat! E-Certificate untuk course "${courseAi.title}" (rata-rata 100%) siap diunduh.`,
        },
        actionUrl: `/profile/${ayuLearner.id}`,
        referenceType: 'certificate',
        referenceId: ayuCert.id,
        metadata: { courseId: courseAi.id, certificateId: ayuCert.id },
      },
    ])

    console.log('✅ VEXORA bilingual dummy data seeded successfully!')
    console.log('   Demo credentials (Password: Password123!):')
    console.log('   - Company Admin : admin@candelion.id')
    console.log('   - Curator QC    : curator@candelion.id')
    console.log('   - Creator       : creator@candelion.id')
    console.log('   - Learner (ID)  : ayu@candelion.id')
    console.log('   - Learner (EN)  : nadia@candelion.id')
  }
}
