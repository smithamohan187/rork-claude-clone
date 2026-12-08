const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getClient } = require('../../config/database');
const { AppError } = require('../../middleware/errorHandler');
const shareReferralsModel = require('../shareReferrals/shareReferrals.model');
const customerInviteModel = require('../customerInvites/customerInvite.model');
const referralService = require('../referrals/referral.service');
const {
  findUserByEmail: findUserByEmailNew,
  findUserByPhone: findUserByPhoneNew,
  createUser,
  createProfile,
  setActiveProfile,
  insertProfileInterests,
  saveRefreshToken,
  findUserForLogin,
  insertRefreshToken,
  findUserWithActiveProfile,
  revokeUserRefreshTokensByDevice,
  getUserInterests,
  insertLoginRefreshToken,
  touchUserUpdatedAt,
  findActiveRefreshTokensByUser,
  revokeRefreshTokenById,
  atomicRevokeRefreshTokenById,
  getActiveRefreshTokenByHash,
  getAllActiveRefreshTokens,
  getUserByIdWithProfile,
  getSessionByUserId,
  findPasswordHashById,
  updatePasswordHash,
  listSessionsByUser,
  getProfileForExport,
  getPointsForExport,
  getCouponsForExport,
  getSubscriptionsForExport,
  getReviewsForExport,
  getRecentPasswordResetStats,
  expirePasswordResetCodes,
  insertPasswordResetCode,
  deletePasswordResetCode,
  claimPasswordResetAttempt,
  markPasswordResetCodeUsed,
  revokeAllRefreshTokens,
 } = require('./auth.model');
const { isMailConfigured, sendMail } = require('../../utils/mailer');

const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS, 10) || 10;
const REFRESH_TOKEN_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;

// Password reset limits.
const RESET_CODE_MINUTES = 10;
const RESET_RESEND_WAIT_SECONDS = 60;
const RESET_MAX_CODES_PER_HOUR = 5;
const RESET_MAX_ATTEMPTS = 5;
const RESET_CODE_ERROR = 'That code is invalid or has expired. Request a new one.';

async function registerUser(data) {
  const {
    email,
    phone,
    password,
    full_name,
    location,
    state,
    country,
    latitude,
    longitude,
    location_label,
    interests,
    referral_code,
    share_referral_code,
    customer_invite_code,
  } = data.body;
  
  const existingByEmail = await findUserByEmailNew(email);
  if (existingByEmail) {
    throw new AppError('Email already registered', 409);
  }
  if (phone) {
    const existingByPhone = await findUserByPhoneNew(phone);
    if (existingByPhone) {
      throw new AppError('Phone already registered', 409);
    }
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const client = await getClient();
  let user, profile, accessToken, rawRefreshToken;
  try {
    await client.query('BEGIN');

    user = await createUser(client, {
      email,
      phone,
      passwordHash,
      pendingReferralCode: referral_code ?? null,
    });

    profile = await createProfile(client, {
      userId: user.id,
      displayName: full_name,
      location,
      state,
      country,
      latitude,
      longitude,
      locationLabel: location_label,
    });

    await setActiveProfile(client, user.id, profile.id);

    if (Array.isArray(interests) && interests.length > 0) {
      await insertProfileInterests(client, profile.id, interests);
    }

    // App-level referral (Invite Friends): if this signup came with a referral code, link the
    // referrer to this new profile and notify the referrer. Never blocks registration — a
    // missing/invalid/self/already-used code is silently ignored.
    if (referral_code) {
      await referralService.resolveReferralOnRegister(client, referral_code, profile.id);
    }

    // Content-share referral: if this signup came from a shared link, transition the recipient row
    // to 'registered' and log pending 'join' points for the new user. Never blocks registration —
    // a missing/invalid/already-used code is silently ignored.
    if (share_referral_code) {
      const recipient = await shareReferralsModel.markRegistered(client, share_referral_code, profile.id);
      if (recipient) {
        await shareReferralsModel.insertPointsLog(client, {
          profile_id: profile.id,
          points_type: 'join',
          source_type: 'content_share',
          source_id: recipient.id,
          points_amount: null,
          status: 'pending_credit',
        });
      }
    }

    // Customer-invite referral (Invite Customers): if this signup came from an invite link,
    // link this exact profile to the invite row so subscribe-time matching doesn't have to guess
    // by phone/email. Never blocks registration — a missing/invalid/already-used code is
    // silently ignored.
    if (customer_invite_code) {
      await customerInviteModel.markRegistered(client, customer_invite_code, profile.id);
    }

    rawRefreshToken = `${crypto.randomUUID()}-${Date.now()}`;

    accessToken = jwt.sign(
      { userId: user.id, activeProfileId: profile.id, profileType: 'personal' },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    await saveRefreshToken(client, { userId: user.id, token: rawRefreshToken });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    client.release();
    throw err;
  }
  client.release();

  return {
    accessToken,
    refreshToken: rawRefreshToken,
    user: {
      id: user.id,
      email: user.email,
      phone: user.phone,
    },
    profile: {
      id: profile.id,
      display_name: profile.display_name,
      location: profile.location,
      state: profile.state,
      country: profile.country,
      profile_type: profile.profile_type,
    },
  };
}

async function loginUser(data) {
  const { identifier, password, device_info } = data;

  const identifierType = identifier.includes('@') ? 'email' : 'phone';
  const user = await findUserWithActiveProfile(identifier, identifierType);
  if (!user) {
    throw new AppError('Invalid credentials', 401);
  }

  const passwordMatch = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatch) {
    throw new AppError('Invalid credentials', 401);
  }

  if (!user.is_verified) {
    throw new AppError('Please verify your email before logging in', 403);
  }

  const client = await getClient();
  let rawRefreshToken;
  try {
    await client.query('BEGIN');

    if (device_info) {
      await revokeUserRefreshTokensByDevice(client, user.user_id, device_info);
    }

    rawRefreshToken = `${crypto.randomUUID()}-${Date.now()}`;
    // SHA-256, not bcrypt — see auth.model.js's saveRefreshToken for why: this is a random
    // token, not a password, and bcrypt here only forced every fresh login's first /auth/refresh
    // call onto the slow full-table bcrypt-compare fallback below instead of the fast hash lookup.
    const tokenHash = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS);

    await insertLoginRefreshToken(client, { userId: user.user_id, tokenHash, deviceInfo: device_info, expiresAt });

    await touchUserUpdatedAt(client, user.user_id);

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    client.release();
    throw err;
  }
  client.release();

  const interests = await getUserInterests(user.user_id, user.profile_id);

  const accessToken = jwt.sign(
    {
      userId: user.user_id,
      activeProfileId: user.active_profile_id,
      profileType: user.profile_type,
    },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );

  const safeUser = {
    id: user.user_id,
    email: user.email,
    phone: user.phone,
    isVerified: user.is_verified,
    activeProfileId: user.active_profile_id,
  };

  const safeProfile = {
    id: user.profile_id,
    profileType: user.profile_type,
    displayName: user.display_name,
    // A business profile's real avatar is its logo (businesses.logo_url) — profiles.avatar_url
    // is never updated after a logo upload, so prefer the logo when one exists.
    avatarUrl: user.profile_type === 'business' ? (user.logo_url || user.avatar_url) : user.avatar_url,
    bio: user.bio,
    location: user.location,
    state: user.state,
    country: user.country,
    latitude: user.latitude,
    longitude: user.longitude,
    locationLabel: user.location_label,
  };

  return { accessToken, refreshToken: rawRefreshToken, user: safeUser, profile: safeProfile, interests };
}

async function logout(userId, refreshToken) {
  // Fast path: SHA-256 lookup for tokens issued by /auth/refresh
  const sha256Hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  let tokenRecord = await getActiveRefreshTokenByHash(sha256Hash);

  // Slow path: bcrypt scan for tokens issued by /auth/login
  if (!tokenRecord) {
    const rows = await findActiveRefreshTokensByUser(userId);
    for (const row of rows) {
      const match = await bcrypt.compare(refreshToken, row.token_hash);
      if (match) { tokenRecord = row; break; }
    }
  }

  if (!tokenRecord) return { success: true };

  await revokeRefreshTokenById(tokenRecord.id, userId);

  return { success: true };
}

async function refreshAccessToken(incomingToken) {
  // Fast path: SHA-256 lookup for tokens issued by this endpoint
  const sha256Hash = crypto.createHash('sha256').update(incomingToken).digest('hex');
  let tokenRecord = await getActiveRefreshTokenByHash(sha256Hash);

  // Slow path: bcrypt scan for tokens issued by the login endpoint
  if (!tokenRecord) {
    const allActive = await getAllActiveRefreshTokens();
    for (const row of allActive) {
      const match = await bcrypt.compare(incomingToken, row.token_hash);
      if (match) { tokenRecord = row; break; }
    }
  }

  if (!tokenRecord) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  // Rotate: atomically claim the token so concurrent requests presenting the same raw
  // token can't both pass — only the first to land the conditional UPDATE succeeds.
  const claimed = await atomicRevokeRefreshTokenById(tokenRecord.id);
  if (!claimed) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  // Load user + active profile for JWT payload (same shape as loginUser)
  const user = await getUserByIdWithProfile(claimed.user_id);
  if (!user) {
    throw new AppError('User not found', 401);
  }

  // New access token — identical payload to loginUser
  const accessToken = jwt.sign(
    {
      userId:          user.user_id,
      activeProfileId: user.active_profile_id,
      profileType:     user.profile_type,
    },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );

  // New refresh token — stored as SHA-256 hash for direct lookup next time
  const newRawToken  = `${crypto.randomUUID()}-${Date.now()}`;
  const newTokenHash = crypto.createHash('sha256').update(newRawToken).digest('hex');
  const expiresAt    = new Date(Date.now() + REFRESH_TOKEN_EXPIRY_MS);

  // Keep the device label and address of the session being renewed, so the Active Sessions list
  // does not turn into "Unknown device" after the first renewal.
  await insertRefreshToken(user.user_id, newTokenHash, expiresAt, tokenRecord.device_info, tokenRecord.ip_address);

  return { accessToken, refreshToken: newRawToken };
}

async function getSession(userId) {
  const session = await getSessionByUserId(userId);
  if (!session) throw new AppError('Session not found', 404);
  return session;
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await findPasswordHashById(userId);
  if (!user) throw new AppError('User not found', 404);

  const passwordMatch = await bcrypt.compare(currentPassword, user.password_hash);
  if (!passwordMatch) throw new AppError('Current password is incorrect', 401);

  const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await updatePasswordHash(userId, newPasswordHash);
}

// Emails a 6-digit reset code. Returns quietly when there is no account for the email, or when
// the user has asked too often, so the answer does not reveal which emails are registered.
async function requestPasswordReset(email) {
  if (!isMailConfigured()) {
    throw new AppError("Password reset email isn't available right now. Please try again later.", 503);
  }

  const user = await findUserByEmailNew(email);
  if (!user) return;

  const stats = await getRecentPasswordResetStats(user.id);
  const sentTooRecently =
    stats.seconds_since_last !== null && stats.seconds_since_last < RESET_RESEND_WAIT_SECONDS;
  if (sentTooRecently || stats.sent_last_hour >= RESET_MAX_CODES_PER_HOUR) return;

  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  const codeHash = await bcrypt.hash(code, SALT_ROUNDS);

  // Only the newest code works.
  const client = await getClient();
  let saved;
  try {
    await client.query('BEGIN');
    await expirePasswordResetCodes(client, user.id);
    saved = await insertPasswordResetCode(client, {
      userId: user.id,
      email: user.email,
      codeHash,
      validMinutes: RESET_CODE_MINUTES,
    });
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  try {
    await sendMail({
      to: user.email,
      subject: 'Your TouchPoint password reset code',
      text:
        `Your TouchPoint password reset code is ${code}.\n\n` +
        `It expires in ${RESET_CODE_MINUTES} minutes. If you did not ask to reset your password, ` +
        'you can ignore this email.',
    });
  } catch (err) {
    // Remove the unsent code so the user can try again straight away.
    await deletePasswordResetCode(saved.id);
    console.error('[auth] password reset email failed:', err.message);
    throw new AppError("We couldn't send the email. Please try again in a moment.", 502);
  }
}

// Checks the emailed code, sets the new password and signs the user out on every device.
async function resetPassword({ email, code, newPassword }) {
  const user = await findUserByEmailNew(email);
  if (!user) throw new AppError(RESET_CODE_ERROR, 400);

  const record = await claimPasswordResetAttempt(user.id, RESET_MAX_ATTEMPTS);
  if (!record || !(await bcrypt.compare(code, record.otp_hash))) {
    throw new AppError(RESET_CODE_ERROR, 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

  const client = await getClient();
  try {
    await client.query('BEGIN');
    const claimed = await markPasswordResetCodeUsed(client, record.id);
    if (!claimed) throw new AppError(RESET_CODE_ERROR, 400);
    await updatePasswordHash(user.id, passwordHash, client);
    await revokeAllRefreshTokens(client, user.id);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listSessions(userId, currentRefreshToken) {
  const rows = await listSessionsByUser(userId);
  const currentHash = currentRefreshToken
    ? crypto.createHash('sha256').update(currentRefreshToken).digest('hex')
    : null;

  // A token issued by /auth/refresh is stored as a SHA-256 hash; one issued by /auth/login is stored
  // as a bcrypt hash (starts with "$2"), so each kind is compared its own way.
  const isCurrentRow = async (row) => {
    if (!currentRefreshToken || !row.token_hash) return false;
    if (row.token_hash.startsWith('$2')) return bcrypt.compare(currentRefreshToken, row.token_hash);
    return row.token_hash === currentHash;
  };
  const flags = await Promise.all(rows.map(isCurrentRow));

  return rows.map((row, i) => ({
    id: row.id,
    deviceInfo: row.device_info,
    ipAddress: row.ip_address,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    isCurrent: flags[i],
  }));
}

async function revokeSession(userId, sessionId) {
  await revokeRefreshTokenById(sessionId, userId);
}

async function exportMyData(userId) {
  const user = await getUserByIdWithProfile(userId);
  if (!user) throw new AppError('User not found', 404);

  const [profile, points, coupons, subscriptions, reviews] = await Promise.all([
    getProfileForExport(user.active_profile_id),
    getPointsForExport(user.active_profile_id),
    getCouponsForExport(user.active_profile_id),
    getSubscriptionsForExport(user.active_profile_id),
    getReviewsForExport(user.active_profile_id),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    account: { email: user.email, phone: user.phone },
    profile,
    points,
    coupons,
    subscriptions,
    reviews,
  };
}

module.exports = { registerUser, loginUser, logout, refreshAccessToken, getSession, changePassword, requestPasswordReset, resetPassword, listSessions, revokeSession, exportMyData };
