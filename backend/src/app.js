const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const { globalErrorHandler } = require('./middleware/errorHandler');
const { ok } = require('./utils/apiResponse');

const authRoutes              = require('./modules/auth/auth.routes');
const categoriesRoutes        = require('./modules/categories/categories.routes');
const profileRoutes           = require('./modules/profile/profile.routes');
const businessRoutes          = require('./modules/businesses/business.routes');
const businessDirectoryRoutes = require('./modules/businessDirectory/businessDirectory.routes');
const offersRoutes            = require('./modules/offers/offers.routes');
const eventsRoutes            = require('./modules/events/events.routes');
const postsRoutes             = require('./modules/posts/posts.routes');
const businessMediaRoutes     = require('./modules/businessMedia/businessMedia.routes');
const subscriptionRoutes      = require('./modules/subscriptions/subscription.routes');
const reviewsRoutes           = require('./modules/reviews/reviews.routes');
const savedBusinessRoutes     = require('./modules/savedBusinesses/savedBusiness.routes');
const savedOfferRoutes        = require('./modules/savedOffers/savedOffer.routes');
const savedEventRoutes        = require('./modules/savedEvents/savedEvent.routes');
const savedPostRoutes         = require('./modules/savedPosts/savedPost.routes');
const feedRoutes              = require('./modules/feed/feed.routes');
const likesRoutes             = require('./modules/likes/likes.routes');
const commentsRoutes          = require('./modules/comments/comments.routes');
const sharesRoutes            = require('./modules/shares/shares.routes');
const rewardConfigRoutes      = require('./modules/rewardConfig/rewardConfig.routes');
const marketplaceRoutes       = require('./modules/marketplace/marketplace.routes');
const shareReferralRoutes     = require('./modules/shareReferrals/shareReferrals.routes');
const { sharePreviewPageHandler } = require('./modules/shareReferrals/shareReferrals.controller');
const pointsRoutes            = require('./modules/points/points.routes');
const globalRewardTierRoutes  = require('./modules/globalRewardTiers/globalRewardTiers.routes');
const customerInviteRoutes    = require('./modules/customerInvites/customerInvite.routes');
const referralRoutes          = require('./modules/referrals/referral.routes');
const notificationRoutes      = require('./modules/notifications/notifications.routes');
const chatRoutes              = require('./modules/chat/chat.routes');
const dashboardFeedRoutes     = require('./modules/dashboardFeed/dashboardFeed.routes');
const analyticsRoutes         = require('./modules/analytics/analytics.routes');
const { businessRouter: couponsBusinessRouter, couponRouter } = require('./modules/coupons/coupons.routes');
const { getScanLandingPageHandler } = require('./modules/businesses/business.controller');
const billingRoutes = require('./modules/billing/billing.routes');
const { stripeWebhookHandler } = require('./modules/billing/billing.controller');
const businessReferralRoutes = require('./modules/businessReferrals/businessReferral.routes');
const { ANDROID_ASSET_LINKS } = require('./config/appLinks');

const app = express();

app.use(helmet());
// Website origins (comma-separated in WEB_ORIGINS, e.g. http://localhost:3001) may send the httpOnly
// refresh cookie, so they get credentialed CORS. Every other caller (mobile app, Expo web dev,
// tools) keeps the previous open, credential-less behaviour.
const WEB_ORIGINS = (process.env.WEB_ORIGINS || 'http://localhost:3001')
  .split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
app.use(cors((req, callback) => {
  const origin = req.header('Origin');
  if (origin && WEB_ORIGINS.includes(origin)) {
    return callback(null, { origin: true, credentials: true });
  }
  return callback(null, { origin: '*' });
}));
app.use(cookieParser());
app.use(morgan('dev'));
// Stripe webhook needs the raw request body for signature verification — must be
// registered before express.json() below, or the body would already be parsed to JSON.
app.post('/webhooks/stripe', express.raw({ type: 'application/json' }), stripeWebhookHandler);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', (req, res, next) => {
  // Allow cross-origin image loads — frontend runs on a different port
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Access-Control-Allow-Origin', '*');
  next();
}, express.static(path.join(__dirname, '..', '..', 'uploads')));

const api = express.Router();

app.get('/health', (req, res) => res.json(ok({ status: 'ok' })));
app.get('/test', (req, res) => res.json({ works: true }));
// Android App Links verification — Android fetches this at the domain root over HTTPS to confirm
// this app owns the domain used in shared /s/:code links (see config/appLinks.js). Must be served
// as application/json with no auth/redirects. No iOS equivalent yet — add
// /.well-known/apple-app-site-association here once Apple Team ID/bundle details are available.
app.get('/.well-known/assetlinks.json', (req, res) => res.json(ANDROID_ASSET_LINKS));
app.use('/auth',          authRoutes);
app.use('/categories',    categoriesRoutes);
app.use('/profile',       profileRoutes);
app.use('/businesses',         businessRoutes);
console.log('Registering businessdirectory routes...');
app.use('/businessdirectory', businessDirectoryRoutes);
console.log('Done.');
app.use('/offers',            offersRoutes);
app.use('/events',            eventsRoutes);
app.use('/posts',             postsRoutes);
app.use('/business-media',    businessMediaRoutes);
app.use('/subscriptions',     subscriptionRoutes);
app.use('/reviews',           reviewsRoutes);
app.use('/saved-businesses',  savedBusinessRoutes);
app.use('/saved-offers',      savedOfferRoutes);
app.use('/saved-events',      savedEventRoutes);
app.use('/saved-posts',       savedPostRoutes);
app.use('/feed',              feedRoutes);
app.use('/feed/share',              shareReferralRoutes);
// Public link-preview page for scrapers (Facebook/WhatsApp/iMessage) hitting SHARE_BASE_URL/s/:code
// directly — must be plain server-rendered HTML, not part of the JSON API above.
app.get('/s/:code',                 sharePreviewPageHandler);
// Public landing page for a business's "Scan to subscribe" QR code (built by
// GET /businesses/:id/scan-code) — same plain-HTML-for-scrapers pattern as /s/:code above.
app.get('/b/:id',                   getScanLandingPageHandler);
app.use('/likes',             likesRoutes);
app.use('/comments',          commentsRoutes);
app.use('/shares',            sharesRoutes);
app.use('/marketplace',       marketplaceRoutes);
app.use('/points',            pointsRoutes);
app.use('/rewards',           globalRewardTierRoutes);
app.use('/invites',           customerInviteRoutes);
app.use('/referrals',         referralRoutes);
app.use('/notifications',     notificationRoutes);
app.use('/conversations',     chatRoutes);
app.use('/dashboard/feed',    dashboardFeedRoutes);
app.use('/analytics',         analyticsRoutes);
app.use('/businesses',        couponsBusinessRouter);
app.use('/coupons',           couponRouter);
app.use('/billing',           billingRoutes);
app.use('/subscriber-referrals', businessReferralRoutes);
app.use('/',                  rewardConfigRoutes);

app.use('/api/v1', api);

app.use(globalErrorHandler);

module.exports = app;