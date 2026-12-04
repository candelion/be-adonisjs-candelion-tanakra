import User from '#models/user';
import CourseEnrollment from '#models/course_enrollment';
import GamificationService from '#services/gamification_service';
import QueueService from '#services/queue_service';
export default class GamificationListener {
    gamification = new GamificationService();
    queues = new QueueService();
    async onLessonCompleted(event) {
        const { companyId, userId, courseId, completedMedia } = event.payload;
        const actionType = completedMedia === 'pdf' ? 'lesson_pdf_completed' : 'lesson_video_completed';
        const { awardedExp } = await this.gamification.awardExp({
            companyId,
            userId,
            track: 'learner',
            actionType,
        });
        await this.gamification.recordKnowledgeActivity({
            companyId,
            userId,
            courseId,
            points: Math.max(10, awardedExp),
            kind: 'lesson',
        });
    }
    async onQuizSubmitted(event) {
        const { companyId, userId, courseId, quizId, quizTitle, attemptId, scorePercentage, earnedExp, durationSeconds, isPassed, leaderboardRank, } = event.payload;
        if (earnedExp > 0) {
            await this.gamification.awardExp({
                companyId,
                userId,
                track: 'learner',
                actionType: 'quiz_passed',
                customExpOverride: earnedExp,
            });
        }
        if (isPassed) {
            await this.gamification.awardExp({
                companyId,
                userId,
                track: 'learner',
                actionType: 'quiz_passed',
            });
        }
        await this.gamification.recordKnowledgeActivity({
            companyId,
            userId,
            courseId,
            points: Math.max(15, earnedExp),
            kind: 'quiz',
        });
        if (leaderboardRank === 1 && scorePercentage > 0) {
            await this.gamification.awardExp({
                companyId,
                userId,
                track: 'learner',
                actionType: 'quiz_top_rank',
            });
            const user = await User.find(userId);
            if (user) {
                await this.gamification.createBilingualFeedPost({
                    companyId,
                    actorUserId: userId,
                    postType: 'quiz_rank_one',
                    titleKey: 'messages.feed.quiz_rank_one.title',
                    bodyKey: 'messages.feed.quiz_rank_one.body',
                    enParams: {
                        userName: user.fullName,
                        quizTitle,
                        score: scorePercentage,
                        earnedExp,
                        durationSeconds,
                    },
                    referenceType: 'quiz_attempt',
                    referenceId: attemptId,
                    metadata: {
                        quizId,
                        quizTitle,
                        scorePercentage,
                        earnedExp,
                        durationSeconds,
                        rank: 1,
                    },
                });
            }
        }
    }
    async onCoursePublished(event) {
        const { companyId, creatorId, courseId, courseTitle, isFirstPublish } = event.payload;
        if (isFirstPublish) {
            await this.gamification.awardExp({
                companyId,
                userId: creatorId,
                track: 'creator',
                actionType: 'creator_course_published',
            });
        }
        const creator = await User.find(creatorId);
        if (creator) {
            await this.gamification.createBilingualFeedPost({
                companyId,
                actorUserId: creatorId,
                postType: 'course_published',
                titleKey: 'messages.feed.course_published.title',
                bodyKey: 'messages.feed.course_published.body',
                enParams: {
                    userName: creator.fullName,
                    courseTitle,
                },
                referenceType: 'course',
                referenceId: courseId,
                metadata: {
                    courseId,
                    courseTitle,
                },
            });
        }
    }
    async onCourseCompleted(event) {
        const { companyId, userId, creatorId, courseId, courseTitle, averageQuizScore } = event.payload;
        const enrollment = await CourseEnrollment.query()
            .where('company_id', companyId)
            .where('user_id', userId)
            .where('course_id', courseId)
            .first();
        let earnedCourseExp = 0;
        if (enrollment && !enrollment.completionExpAwarded) {
            const result = await this.gamification.awardExp({
                companyId,
                userId,
                track: 'learner',
                actionType: 'course_completed',
            });
            earnedCourseExp = result.awardedExp;
            enrollment.completionExpAwarded = true;
            await enrollment.save();
        }
        if (enrollment && !enrollment.creatorCompletionExpAwarded && creatorId !== userId) {
            await this.gamification.awardExp({
                companyId,
                userId: creatorId,
                track: 'creator',
                actionType: 'creator_course_completed_by_learner',
            });
            enrollment.creatorCompletionExpAwarded = true;
            await enrollment.save();
        }
        await this.gamification.recordKnowledgeActivity({
            companyId,
            userId,
            courseId,
            points: Math.max(40, earnedCourseExp),
            kind: 'course',
        });
        const user = await User.find(userId);
        if (user) {
            await this.gamification.createBilingualFeedPost({
                companyId,
                actorUserId: userId,
                postType: 'course_completed',
                titleKey: 'messages.feed.course_completed.title',
                bodyKey: 'messages.feed.course_completed.body',
                enParams: {
                    userName: user.fullName,
                    courseTitle,
                    earnedExp: earnedCourseExp,
                },
                referenceType: 'course',
                referenceId: courseId,
                metadata: {
                    courseId,
                    courseTitle,
                    averageQuizScore,
                    earnedExp: earnedCourseExp,
                },
            });
        }
        await this.queues.enqueueCertificateGeneration({
            companyId,
            userId,
            courseId,
            locale: user?.preferredLanguage,
        });
    }
    async onCertificateIssued(event) {
        const { companyId, userId, courseId, courseTitle, certificateId, verificationCode, averageQuizScore, } = event.payload;
        await this.gamification.awardExp({
            companyId,
            userId,
            track: 'learner',
            actionType: 'certificate_earned',
        });
        const user = await User.find(userId);
        if (user) {
            await this.gamification.createBilingualFeedPost({
                companyId,
                actorUserId: userId,
                postType: 'certificate_earned',
                titleKey: 'messages.feed.certificate_earned.title',
                bodyKey: 'messages.feed.certificate_earned.body',
                enParams: {
                    userName: user.fullName,
                    courseTitle,
                    averageScore: averageQuizScore,
                },
                referenceType: 'certificate',
                referenceId: certificateId,
                metadata: {
                    courseId,
                    courseTitle,
                    certificateId,
                    verificationCode,
                    averageQuizScore,
                },
            });
        }
    }
}
//# sourceMappingURL=gamification_listener.js.map