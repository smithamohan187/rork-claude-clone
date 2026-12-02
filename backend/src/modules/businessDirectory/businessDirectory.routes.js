

// Routes layer — middleware chain and controller binding only. No logic here.
const { Router } = require('express');
const { validateRequest } = require('../../middleware/validateRequest');
const { authenticate } = require('../../middleware/authenticate');
const { listBusinessesSchema } = require('./businessDirectory.validation');
const { listBusinessesHandler, getCategoriesHandler } = require('./businessDirectory.controller');

const router = Router();

// Signed-in users only (the app and the website both sit behind login). The token also
// personalises the listing (is_subscribed).

// Static route must come before root route to avoid any future /:id conflicts
router.get('/categories', authenticate, getCategoriesHandler);
router.get('/', authenticate, validateRequest(listBusinessesSchema, 'query'), listBusinessesHandler);



module.exports = router;
