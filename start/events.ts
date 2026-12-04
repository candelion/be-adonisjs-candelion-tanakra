import emitter from '@adonisjs/core/services/emitter'
import LessonCompleted from '#events/lesson_completed'
import QuizSubmitted from '#events/quiz_submitted'
import CoursePublished from '#events/course_published'
import CourseCompleted from '#events/course_completed'
import CertificateIssued from '#events/certificate_issued'
import CourseSubmittedForReview from '#events/course_submitted_for_review'
import CourseReviewed from '#events/course_reviewed'
import FeedInteracted from '#events/feed_interacted'

const GamificationListener = () => import('#listeners/gamification_listener')
const NotificationListener = () => import('#listeners/notification_listener')

// Gamification, Leaderboards, Behavior Matrix, E-Certificates & Auto-Posts
emitter.on(LessonCompleted, [GamificationListener, 'onLessonCompleted'])
emitter.on(QuizSubmitted, [GamificationListener, 'onQuizSubmitted'])
emitter.on(CoursePublished, [GamificationListener, 'onCoursePublished'])
emitter.on(CourseCompleted, [GamificationListener, 'onCourseCompleted'])
emitter.on(CertificateIssued, [GamificationListener, 'onCertificateIssued'])

// Bilingual In-App Notifications & Real-Time SSE Push (via BullMQ)
emitter.on(CourseSubmittedForReview, [NotificationListener, 'onCourseSubmittedForReview'])
emitter.on(CourseReviewed, [NotificationListener, 'onCourseReviewed'])
emitter.on(FeedInteracted, [NotificationListener, 'onFeedInteracted'])
emitter.on(CertificateIssued, [NotificationListener, 'onCertificateIssued'])
emitter.on(QuizSubmitted, [NotificationListener, 'onQuizSubmitted'])
