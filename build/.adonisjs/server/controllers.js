export const controllers = {
    Auth: () => import('#controllers/auth_controller'),
    Certificates: () => import('#controllers/certificates_controller'),
    CompanyAdmin: () => import('#controllers/company_admin_controller'),
    CreatorCourses: () => import('#controllers/creator_courses_controller'),
    CuratorReviews: () => import('#controllers/curator_reviews_controller'),
    Docs: () => import('#controllers/docs_controller'),
    Leaderboards: () => import('#controllers/leaderboards_controller'),
    Learning: () => import('#controllers/learning_controller'),
    Notifications: () => import('#controllers/notifications_controller'),
    PublicProfiles: () => import('#controllers/public_profiles_controller'),
    Quizzes: () => import('#controllers/quizzes_controller'),
    SocialFeed: () => import('#controllers/social_feed_controller'),
    Webhooks: () => import('#controllers/webhooks_controller'),
};
//# sourceMappingURL=controllers.js.map