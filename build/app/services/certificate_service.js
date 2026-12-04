import crypto from 'node:crypto';
import { DateTime } from 'luxon';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import i18nManager from '@adonisjs/i18n/services/main';
import env from '#start/env';
import Company from '#models/company';
import User from '#models/user';
import Course from '#models/course';
import CourseEnrollment from '#models/course_enrollment';
import Certificate from '#models/certificate';
import Quiz from '#models/quiz';
import QuizAttempt from '#models/quiz_attempt';
import CloudflareR2Service from '#services/cloudflare_r2_service';
import CertificateIssued from '#events/certificate_issued';
import VexoraException from '#exceptions/vexora_exception';
export default class CertificateService {
    r2Service = new CloudflareR2Service();
    async renderPdfBuffer(params) {
        const i18n = i18nManager.locale(params.locale);
        const frontendUrl = env.get('FRONTEND_URL') ?? 'https://vexora.app';
        const verifyUrl = `${frontendUrl.replace(/\/$/, '')}/${params.locale}/verify/${params.verificationCode}`;
        const qrBuffer = await QRCode.toBuffer(verifyUrl, {
            width: 140,
            margin: 1,
            color: { dark: '#0F172A', light: '#FFFFFF' },
        });
        const accentColor = params.company.certificateTemplateConfig?.accentColor ?? '#4F46E5';
        const signatoryName = params.company.certificateTemplateConfig?.signatoryName ?? params.company.name;
        const signatoryTitle = params.company.certificateTemplateConfig?.signatoryTitle?.[params.locale] ??
            (params.locale === 'id'
                ? 'Kepala Pembelajaran & Pengembangan'
                : 'Head of Learning & Development');
        const formattedDate = params.issuedAt
            .setLocale(params.locale === 'id' ? 'id' : 'en')
            .toFormat('dd LLLL yyyy');
        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 48 });
            const chunks = [];
            doc.on('data', (chunk) => chunks.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', reject);
            const width = doc.page.width;
            const height = doc.page.height;
            doc
                .rect(24, 24, width - 48, height - 48)
                .lineWidth(3)
                .stroke(accentColor);
            doc
                .rect(34, 34, width - 68, height - 68)
                .lineWidth(1)
                .stroke('#CBD5E1');
            doc
                .fillColor(accentColor)
                .font('Helvetica-Bold')
                .fontSize(13)
                .text(i18n.t('messages.certificate.pdf.eyebrow'), 0, 70, { align: 'center' });
            doc
                .fillColor('#0F172A')
                .font('Helvetica-Bold')
                .fontSize(26)
                .text(params.company.name.toUpperCase(), 0, 96, { align: 'center' });
            doc
                .fillColor('#64748B')
                .font('Helvetica')
                .fontSize(11)
                .text(i18n.t('messages.certificate.pdf.subtitle'), 0, 130, { align: 'center' });
            doc
                .fillColor('#475569')
                .font('Helvetica')
                .fontSize(13)
                .text(i18n.t('messages.certificate.pdf.presented_to'), 0, 180, { align: 'center' });
            doc
                .fillColor('#0F172A')
                .font('Helvetica-Bold')
                .fontSize(34)
                .text(params.recipientName, 60, 206, { width: width - 120, align: 'center' });
            doc
                .fillColor('#475569')
                .font('Helvetica')
                .fontSize(13)
                .text(i18n.t('messages.certificate.pdf.for_completing'), 0, 266, { align: 'center' });
            doc
                .fillColor(accentColor)
                .font('Helvetica-Bold')
                .fontSize(21)
                .text(`"${params.courseTitle}"`, 60, 294, { width: width - 120, align: 'center' });
            doc
                .fillColor('#334155')
                .font('Helvetica')
                .fontSize(12)
                .text(`${i18n.t('messages.certificate.pdf.average_score', { score: params.averageScore })}  •  ${i18n.t('messages.certificate.pdf.issued_on', { date: formattedDate })}`, 0, 340, { align: 'center' });
            doc.moveTo(90, 465).lineTo(290, 465).lineWidth(1).stroke('#94A3B8');
            doc
                .fillColor('#0F172A')
                .font('Helvetica-Bold')
                .fontSize(13)
                .text(signatoryName, 90, 475, { width: 200, align: 'center' });
            doc
                .fillColor('#64748B')
                .font('Helvetica')
                .fontSize(10)
                .text(signatoryTitle, 90, 493, { width: 200, align: 'center' });
            doc.image(qrBuffer, width - 190, 400, { width: 92, height: 92 });
            doc
                .fillColor('#475569')
                .font('Helvetica-Bold')
                .fontSize(9)
                .text(params.certificateNumber, width - 250, 498, { width: 210, align: 'center' });
            doc
                .fillColor('#64748B')
                .font('Helvetica')
                .fontSize(8)
                .text(i18n.t('messages.certificate.pdf.scan_to_verify'), width - 250, 512, {
                width: 210,
                align: 'center',
            });
            doc.end();
        });
    }
    async issueIfEligible(params) {
        const existing = await Certificate.query()
            .where('company_id', params.companyId)
            .where('user_id', params.userId)
            .where('course_id', params.courseId)
            .first();
        if (existing) {
            return existing;
        }
        const course = await Course.query()
            .where('id', params.courseId)
            .where('company_id', params.companyId)
            .firstOrFail();
        if (!course.hasCertificate) {
            if (params.throwOnIneligible) {
                throw new VexoraException('messages.certificate.not_enabled', {
                    status: 422,
                    code: 'E_CERTIFICATE_NOT_ENABLED',
                });
            }
            return null;
        }
        const enrollment = await CourseEnrollment.query()
            .where('company_id', params.companyId)
            .where('user_id', params.userId)
            .where('course_id', params.courseId)
            .first();
        if (!enrollment || !enrollment.isCompleted) {
            if (params.throwOnIneligible) {
                throw new VexoraException('messages.certificate.not_eligible_lessons', {
                    status: 422,
                    code: 'E_CERTIFICATE_INCOMPLETE_LESSONS',
                });
            }
            return null;
        }
        const [totalQuizzesRow, submittedQuizzesRow] = await Promise.all([
            Quiz.query()
                .where('company_id', params.companyId)
                .where('course_id', params.courseId)
                .count('* as total')
                .first(),
            QuizAttempt.query()
                .where('quiz_attempts.company_id', params.companyId)
                .where('quiz_attempts.user_id', params.userId)
                .where('quiz_attempts.status', 'submitted')
                .join('quizzes', 'quizzes.id', 'quiz_attempts.quiz_id')
                .where('quizzes.course_id', params.courseId)
                .count('* as total')
                .first(),
        ]);
        const totalQuizzes = Number(totalQuizzesRow?.$extras.total ?? 0);
        const submittedQuizzes = Number(submittedQuizzesRow?.$extras.total ?? 0);
        if (totalQuizzes > 0 && submittedQuizzes < totalQuizzes) {
            if (params.throwOnIneligible) {
                throw new VexoraException('messages.certificate.not_eligible_quizzes', {
                    status: 422,
                    code: 'E_CERTIFICATE_INCOMPLETE_QUIZZES',
                });
            }
            return null;
        }
        const averageScore = Number(enrollment.averageQuizScore ?? (totalQuizzes > 0 ? 0 : 100));
        if (averageScore < Number(course.passingGrade)) {
            if (params.throwOnIneligible) {
                throw new VexoraException('messages.certificate.not_eligible_grade', {
                    status: 422,
                    code: 'E_CERTIFICATE_BELOW_PASSING_GRADE',
                    params: {
                        average: averageScore,
                        passingGrade: course.passingGrade,
                    },
                });
            }
            return null;
        }
        const [company, user] = await Promise.all([
            Company.findOrFail(params.companyId),
            User.findOrFail(params.userId),
        ]);
        const issuedLocale = params.locale ?? user.preferredLanguage ?? company.defaultLanguage ?? 'en';
        const verificationCode = crypto.randomUUID();
        const issuedAt = DateTime.utc();
        const certificateNumber = `VEX-${issuedAt.year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const pdfBuffer = await this.renderPdfBuffer({
            locale: issuedLocale,
            company,
            recipientName: user.fullName,
            courseTitle: course.title,
            averageScore,
            certificateNumber,
            verificationCode,
            issuedAt,
        });
        const uploaded = await this.r2Service.uploadBuffer({
            company,
            folder: 'certificates',
            filename: `${certificateNumber}.pdf`,
            buffer: pdfBuffer,
            contentType: 'application/pdf',
            actorUserId: user.id,
            skipQuotaEnforcement: true,
        });
        let certificate;
        try {
            certificate = await Certificate.create({
                companyId: company.id,
                userId: user.id,
                courseId: course.id,
                verificationCode,
                certificateNumber,
                r2PdfKey: uploaded.key,
                pdfUrl: uploaded.url,
                fileSizeBytes: uploaded.sizeBytes,
                finalQuizAverage: averageScore,
                issuedLanguage: issuedLocale,
                recipientNameSnapshot: user.fullName,
                courseTitleSnapshot: course.title,
                companyNameSnapshot: company.name,
                templateSnapshot: company.certificateTemplateConfig,
                issuedAt,
            });
        }
        catch (err) {
            await this.r2Service
                .deleteAsset(company.id, uploaded.key, uploaded.sizeBytes, user.id)
                .catch(() => { });
            const raceExisting = await Certificate.query()
                .where('company_id', params.companyId)
                .where('user_id', params.userId)
                .where('course_id', params.courseId)
                .first();
            if (raceExisting) {
                return raceExisting;
            }
            throw err;
        }
        await CertificateIssued.dispatch({
            companyId: company.id,
            userId: user.id,
            courseId: course.id,
            courseTitle: course.title,
            certificateId: certificate.id,
            verificationCode,
            averageQuizScore: averageScore,
        });
        return certificate;
    }
}
//# sourceMappingURL=certificate_service.js.map