import Certificate from '#models/certificate';
import CertificateService from '#services/certificate_service';
import VexoraException from '#exceptions/vexora_exception';
export default class CertificatesController {
    certificateService = new CertificateService();
    async myCertificates({ auth, tenantCompanyId }) {
        const user = auth.getUserOrFail();
        const certificates = await Certificate.query()
            .where('company_id', tenantCompanyId)
            .where('user_id', user.id)
            .preload('course')
            .orderBy('issued_at', 'desc');
        return { success: true, data: certificates };
    }
    async claim({ auth, tenantCompanyId, params, locale, i18n }) {
        const user = auth.getUserOrFail();
        const certificate = await this.certificateService.issueIfEligible({
            companyId: tenantCompanyId,
            userId: user.id,
            courseId: params.courseId,
            locale,
            throwOnIneligible: true,
        });
        return {
            success: true,
            message: i18n.t('messages.certificate.issued'),
            data: certificate,
        };
    }
    async verifyPublic({ params, i18n }) {
        const certificate = await Certificate.query()
            .where('verification_code', params.verificationCode)
            .first();
        if (!certificate) {
            throw new VexoraException('messages.tenant.not_found', {
                status: 404,
                code: 'E_CERTIFICATE_NOT_FOUND',
            });
        }
        return {
            success: true,
            message: i18n.t('messages.certificate.verified'),
            data: {
                valid: true,
                certificateNumber: certificate.certificateNumber,
                verificationCode: certificate.verificationCode,
                recipientName: certificate.recipientNameSnapshot,
                courseTitle: certificate.courseTitleSnapshot,
                companyName: certificate.companyNameSnapshot,
                finalQuizAverage: Number(certificate.finalQuizAverage),
                issuedLanguage: certificate.issuedLanguage,
                issuedAt: certificate.issuedAt.toISO(),
                pdfUrl: certificate.pdfUrl,
            },
        };
    }
}
//# sourceMappingURL=certificates_controller.js.map