import QueueService from '#services/queue_service';
export default class NotificationListener {
    queues = new QueueService();
    async onCourseSubmittedForReview(event) {
        const { companyId, courseId, courseTitle, creatorId, creatorName } = event.payload;
        await this.queues.enqueueNotification({
            kind: 'roles',
            companyId,
            roles: ['curator', 'company_admin'],
            excludeUserId: creatorId,
            payload: {
                actorUserId: creatorId,
                type: 'course_submitted_for_review',
                titleI18n: {
                    en: 'New Course Awaiting QC Review',
                    id: 'Course Baru Menunggu Kurasi QC',
                },
                bodyI18n: {
                    en: `${creatorName} submitted "${courseTitle}" for quality control review.`,
                    id: `${creatorName} mengajukan course "${courseTitle}" untuk ditinjau oleh Kurator QC.`,
                },
                actionUrl: '/curator',
                referenceType: 'course',
                referenceId: courseId,
                metadata: { courseId, courseTitle, creatorName },
            },
        });
    }
    async onCourseReviewed(event) {
        const { companyId, courseId, courseTitle, creatorId, curatorId, curatorName, decision, overallNotes, } = event.payload;
        if (decision === 'approved') {
            await this.queues.enqueueNotification({
                kind: 'user',
                input: {
                    companyId,
                    userId: creatorId,
                    actorUserId: curatorId,
                    type: 'course_approved',
                    titleI18n: {
                        en: 'Your Course Was Approved & Published',
                        id: 'Course Anda Disetujui & Dipublikasikan',
                    },
                    bodyI18n: {
                        en: `${curatorName} approved "${courseTitle}". Learners can now enroll and start learning.`,
                        id: `${curatorName} menyetujui course "${courseTitle}". Pembelajar kini dapat mendaftar dan mulai belajar.`,
                    },
                    actionUrl: `/courses/${courseId}`,
                    referenceType: 'course',
                    referenceId: courseId,
                    metadata: { courseId, courseTitle, decision },
                },
            });
            return;
        }
        const noteSnippet = overallNotes ? ` "${overallNotes.slice(0, 140)}"` : '';
        await this.queues.enqueueNotification({
            kind: 'user',
            input: {
                companyId,
                userId: creatorId,
                actorUserId: curatorId,
                type: 'course_revision_needed',
                titleI18n: {
                    en: 'Course Revision Requested by Curator',
                    id: 'Permintaan Revisi Course dari Kurator',
                },
                bodyI18n: {
                    en: `${curatorName} requested revisions on "${courseTitle}".${noteSnippet}`,
                    id: `${curatorName} meminta revisi untuk course "${courseTitle}".${noteSnippet}`,
                },
                actionUrl: '/creator',
                referenceType: 'course',
                referenceId: courseId,
                metadata: { courseId, courseTitle, decision, overallNotes },
            },
        });
    }
    async onCertificateIssued(event) {
        const { companyId, userId, courseId, courseTitle, certificateId, averageQuizScore } = event.payload;
        await this.queues.enqueueNotification({
            kind: 'user',
            input: {
                companyId,
                userId,
                actorUserId: null,
                type: 'certificate_issued',
                titleI18n: {
                    en: 'Your Verified E-Certificate Is Ready',
                    id: 'E-Certificate Terverifikasi Anda Siap',
                },
                bodyI18n: {
                    en: `Congratulations! Your E-Certificate for "${courseTitle}" (${averageQuizScore}% average) is ready to download.`,
                    id: `Selamat! E-Certificate untuk course "${courseTitle}" (rata-rata ${averageQuizScore}%) siap diunduh.`,
                },
                actionUrl: `/profile/${userId}`,
                referenceType: 'certificate',
                referenceId: certificateId,
                metadata: { courseId, courseTitle, certificateId, averageQuizScore },
            },
        });
    }
    async onQuizSubmitted(event) {
        const { companyId, userId, courseId, quizId, quizTitle, scorePercentage, leaderboardRank } = event.payload;
        if (leaderboardRank === 1 && scorePercentage > 0) {
            await this.queues.enqueueNotification({
                kind: 'user',
                input: {
                    companyId,
                    userId,
                    actorUserId: null,
                    type: 'quiz_rank_one',
                    titleI18n: {
                        en: 'You Reached #1 on the Quiz Leaderboard',
                        id: 'Anda Meraih Peringkat #1 Kuis',
                    },
                    bodyI18n: {
                        en: `You topped "${quizTitle}" with ${scorePercentage}% and earned bonus EXP.`,
                        id: `Anda memuncaki kuis "${quizTitle}" dengan skor ${scorePercentage}% dan memperoleh bonus EXP.`,
                    },
                    actionUrl: `/courses/${courseId}`,
                    referenceType: 'quiz',
                    referenceId: quizId,
                    metadata: { quizId, quizTitle, scorePercentage, rank: 1 },
                },
            });
        }
    }
    async onFeedInteracted(event) {
        const { companyId, postId, postAuthorId, actorUserId, actorName, interaction, reactionType, commentPreview, } = event.payload;
        if (actorUserId === postAuthorId)
            return;
        if (interaction === 'reaction') {
            await this.queues.enqueueNotification({
                kind: 'user',
                input: {
                    companyId,
                    userId: postAuthorId,
                    actorUserId,
                    type: 'feed_reaction',
                    titleI18n: {
                        en: `${actorName} reacted to your milestone`,
                        id: `${actorName} memberi reaksi pada pencapaian Anda`,
                    },
                    bodyI18n: {
                        en: `${actorName} sent a "${reactionType ?? 'like'}" reaction on your recognition post.`,
                        id: `${actorName} memberikan reaksi "${reactionType ?? 'like'}" pada postingan apresiasi Anda.`,
                    },
                    actionUrl: '/',
                    referenceType: 'feed_post',
                    referenceId: postId,
                    metadata: { postId, reactionType },
                },
            });
            return;
        }
        const preview = commentPreview ? `: "${commentPreview.slice(0, 120)}"` : '';
        await this.queues.enqueueNotification({
            kind: 'user',
            input: {
                companyId,
                userId: postAuthorId,
                actorUserId,
                type: 'feed_comment',
                titleI18n: {
                    en: `${actorName} commented on your post`,
                    id: `${actorName} mengomentari postingan Anda`,
                },
                bodyI18n: {
                    en: `${actorName} wrote${preview}`,
                    id: `${actorName} menulis${preview}`,
                },
                actionUrl: '/',
                referenceType: 'feed_post',
                referenceId: postId,
                metadata: { postId },
            },
        });
    }
}
//# sourceMappingURL=notification_listener.js.map