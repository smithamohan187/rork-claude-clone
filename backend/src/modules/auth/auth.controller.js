const { registerUser, loginUser, logout, refreshAccessToken, getSession, changePassword, requestPasswordReset, resetPassword, listSessions, revokeSession, exportMyData } = require('./auth.service');
const authModel = require('./auth.model');
const { registerSchema, loginSchema } = require('./auth.schema');
const { AppError } = require('../../middleware/errorHandler');
const { ok, fail } = require('../../utils/apiResponse');
 
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// The website sends `X-Client: web`. For those requests the refresh token travels only in the
// httpOnly cookie — it is left out of the JSON body so page JavaScript can never read it.
// Mobile requests (no header) keep receiving it in the body exactly as before.
const isWebClient = (req) => req.get('x-client') === 'web';
const bodyRefreshToken = (req, token) => (isWebClient(req) ? undefined : token);

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

// Route middleware: when the refresh token is not in the body (web client), fall back to the
// httpOnly cookie so the existing validation + handler logic works unchanged.
const refreshTokenFromCookie = (req, res, next) => {
  if (!req.body) req.body = {};
  if (!req.body.refreshToken && req.cookies && req.cookies.refreshToken) {
    req.body.refreshToken = req.cookies.refreshToken;
  }
  next();
};

const loginHandler = asyncHandler(async (req, res) => {
  const { error, value } = loginSchema.validate(req.body, { abortEarly: false });
  if (error) {
    throw new AppError(error.details.map((d) => d.message).join('; '), 400);
  }

  const result = await loginUser(value);

  res
    .cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    })
    .status(200)
    .json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken: result.accessToken,
        refreshToken: bodyRefreshToken(req, result.refreshToken),
        user: result.user,
        profile: result.profile,
        interests: result.interests,
      },
    });
});

const signupHandler = asyncHandler(async (req, res) => {
  const result = await registerUser(req);
  res
    .cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      maxAge: 30 * 24 * 60 * 60 * 1000,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
    })
    .status(201)
    .json({
      success: true,
      message: 'Registration successful',
      data: {
        user: result.user,
        profile: result.profile,
        accessToken: result.accessToken,
        refreshToken: bodyRefreshToken(req, result.refreshToken),
      },
    });
});
const registerHandler = asyncHandler(async (req, res) => {
  const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
  if (error) {
    throw new AppError(error.details.map((d) => d.message).join('; '), 400);
  }

  const result = await registerUser(value);

  res
    .cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      maxAge: 30 * 24 * 60 * 60 * 1000,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
    })
    .status(201)
    .json({
      success: true,
      message: 'Registration successful',
      data: {
        user: result.user,
        profile: result.profile,
        accessToken: result.accessToken,
        refreshToken: bodyRefreshToken(req, result.refreshToken),
      },
    });
});

const logoutHandler = asyncHandler(async (req, res, next) => {
  try {
    await logout(req.user.userId, req.body.refreshToken);
    res.clearCookie('refreshToken', { ...REFRESH_COOKIE_OPTIONS, maxAge: undefined });
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

const refreshHandler = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json(fail('Refresh token is required'));
  }
  const result = await refreshAccessToken(refreshToken);
  // Refresh tokens rotate on every use — keep the cookie in step with the new token.
  res.cookie('refreshToken', result.refreshToken, REFRESH_COOKIE_OPTIONS);
  return res.status(200).json(ok({
    accessToken:  result.accessToken,
    refreshToken: bodyRefreshToken(req, result.refreshToken),
  }));
});

const sessionHandler = asyncHandler(async (req, res) => {
  try {
    const result = await getSession(req.user.userId);
    return res.status(200).json(ok({
      user_id:           result.user_id,
      email:             result.email,
      phone:             result.phone,
      active_profile_id: result.active_profile_id,
      profile_id:        result.profile_id,
      profile_type: result.profile_type,
      display_name: result.display_name,
      avatar_url:   result.avatar_url,
      profiles:     result.profiles,
    }));
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json(fail(err.message));
    return res.status(500).json(fail('Failed to fetch session'));
  }
});

const switchProfileHandler = asyncHandler(async (req, res) => {
  const { profile_id } = req.body;
  if (!profile_id) {
    return res.status(400).json(fail('profile_id is required'));
  }
  const profile = await authModel.switchActiveProfile(req.user.userId, profile_id);
  // A business profile's real avatar is its logo (businesses.logo_url) — profiles.avatar_url
  // is only ever copied once from the personal profile at business-creation time and never
  // updated after a logo upload, so prefer the logo when one exists.
  const avatarUrl = profile.profile_type === 'business'
    ? (profile.logo_url || profile.avatar_url)
    : profile.avatar_url;
  return res.json(ok({
    active_profile_id:   profile.id,
    active_profile_type: profile.profile_type,
    display_name:        profile.display_name,
    avatar_url:          avatarUrl,
  }));
});

const changePasswordHandler = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await changePassword(req.user.userId, { currentPassword, newPassword });
  return res.status(200).json(ok({ message: 'Password updated successfully' }));
});

const listSessionsHandler = asyncHandler(async (req, res) => {
  // The app sends its refresh token in the query; the website keeps it in an httpOnly cookie instead.
  const currentRefreshToken = req.query.currentRefreshToken || (req.cookies && req.cookies.refreshToken);
  const sessions = await listSessions(req.user.userId, currentRefreshToken);
  return res.status(200).json(ok({ sessions }));
});

const revokeSessionHandler = asyncHandler(async (req, res) => {
  await revokeSession(req.user.userId, req.params.id);
  return res.status(200).json(ok({ message: 'Session revoked' }));
});

const exportDataHandler = asyncHandler(async (req, res) => {
  const data = await exportMyData(req.user.userId);
  return res.status(200).json(ok(data));
});

const forgotPasswordHandler = asyncHandler(async (req, res) => {
  await requestPasswordReset(req.body.email);
  return res.json(ok({ message: 'If an account exists for that email, we sent a reset code.' }));
});

const resetPasswordHandler = asyncHandler(async (req, res) => {
  await resetPassword(req.body);
  return res.json(ok({ message: 'Password updated successfully' }));
});

module.exports = { refreshTokenFromCookie, signupHandler, loginHandler, logoutHandler, refreshHandler, sessionHandler, switchProfileHandler, changePasswordHandler, forgotPasswordHandler, resetPasswordHandler, listSessionsHandler, revokeSessionHandler, exportDataHandler };
