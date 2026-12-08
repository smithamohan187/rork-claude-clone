const crypto = require('crypto');
const { query, getClient } = require('../../config/database');

async function findUserByEmail(email) {
  const { rows } = await query(
    'SELECT id, email, phone FROM users WHERE email = $1 LIMIT 1',
    [email]
  );
  return rows[0] ?? null;
}

async function findUserByPhone(phone) {
  const { rows } = await query(
    'SELECT id, phone FROM users WHERE phone = $1 LIMIT 1',
    [phone]
  );
  return rows[0] ?? null;
}

async function createUser(client, { email, phone, passwordHash, pendingReferralCode }) {
  const { rows } = await client.query(
    `INSERT INTO users (email, phone, password_hash, pending_referral_code)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, phone, created_at`,
    [email, phone ?? null, passwordHash, pendingReferralCode ?? null]
  );
  return rows[0];
}

async function createProfile(client, { userId, displayName, location, state, country, latitude, longitude, locationLabel }) {
  const { rows } = await client.query(
    `INSERT INTO profiles (user_id, profile_type, display_name, city, state, country, latitude, longitude, location_label)
     VALUES ($1, 'personal', $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, user_id, profile_type, display_name, city, state, country, latitude, longitude, location_label, created_at`,
    [userId, displayName, location ?? '', state, country ?? 'IN', latitude ?? null, longitude ?? null, locationLabel ?? null]
  );
  return rows[0];
}

async function setActiveProfile(client, userId, profileId) {
  await client.query(
    'UPDATE users SET active_profile_id = $1 WHERE id = $2',
    [profileId, userId]
  );
}

async function insertProfileInterests(client, profileId, interestIds) {
  await client.query(
    `INSERT INTO profile_interests (profile_id, interest_id)
     SELECT $1, unnest($2::uuid[])`,
    [profileId, interestIds]
  );
}

async function findReferralCode(client, code) {
  const { rows } = await client.query(
    `SELECT id, code, profile_id, type
     FROM referral_codes
     WHERE code = $1 
     LIMIT 1`,
    [code]
  );
  return rows[0] ?? null;
}

async function createReferral(client, { referralCodeId, referrerUserId, referredUserId, type }) {
  await client.query(
    `INSERT INTO referrals (referral_code_id, referrer_user_id, referred_user_id, type, status)
     VALUES ($1, $2, $3, $4, 'pending')`,
    [referralCodeId, referrerUserId, referredUserId, type]
  );
}

async function saveRefreshToken(client, { userId, token }) {
  // SHA-256, not bcrypt: this is a high-entropy random token (not a low-entropy secret like a
  // password), so bcrypt's slow/salted properties buy nothing here and only cost performance —
  // matches the scheme auth.service.js's refreshAccessToken already uses for rotated tokens.
  // A bcrypt-hashed token can never be found by the fast exact-match lookup (bcrypt salts are
  // random per-hash), forcing every such token's refresh onto a full-table bcrypt-compare scan
  // of every active session — this was previously the case for every single new login/signup.
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await client.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  );
}

async function findUserForLogin(email) {
  
  const { rows } = await query(
    `SELECT u.id, u.email, u.password_hash, p.profile_type, p.is_active
     FROM users u
     INNER JOIN profiles p ON p.user_id = u.id
     WHERE u.email = $1
     LIMIT 1`,
    [email]
  );
  return rows[0] ?? null;
}

async function insertRefreshToken(userId, token, expiresAt, deviceInfo, ipAddress) {
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, device_info, ip_address)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, token, expiresAt, deviceInfo ?? null, ipAddress ?? null]
  );
}

async function findUserWithActiveProfile(identifier, identifierType) {
  const column = identifierType === 'email' ? 'u.email' : 'u.phone';
  // LEFT JOIN businesses to include logo_url — a business profile's real avatar lives on
  // businesses.logo_url, never on profiles.avatar_url (same fix as switchActiveProfile above).
  const { rows } = await query(
    `SELECT
       u.id AS user_id,
       u.email,
       u.phone,
       u.password_hash,
       u.is_verified,
       u.is_active,
       u.active_profile_id,
       p.id AS profile_id,
       p.profile_type,
       p.display_name,
       p.avatar_url,
       b.logo_url,
       p.bio,
       p.city,
       p.state,
       p.country,
       p.latitude,
       p.longitude,
       p.location_label,
       p.is_active AS profile_is_active
     FROM users u
     JOIN profiles p ON p.id = u.active_profile_id
     LEFT JOIN businesses b ON b.profile_id = p.id
     WHERE ${column} = $1
       AND u.is_active = TRUE
       AND p.is_active = TRUE`,
    [identifier]
  );
  return rows[0] ?? null;
}

async function revokeUserRefreshTokensByDevice(client, userId, deviceInfo) {
  await client.query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE user_id = $1
       AND device_info = $2
       AND revoked_at IS NULL`,
    [userId, deviceInfo]
  );
}

async function getUserInterests(userId, profileId) {
  const { rows } = await query(
    `SELECT ic.id, ic.name, ic.icon
     FROM profile_interests pi
     JOIN interest_categories ic ON ic.id = pi.interest_id
     WHERE pi.profile_id = $1`,
    [profileId]
  );
  return rows;
}

async function insertLoginRefreshToken(client, { userId, tokenHash, deviceInfo, expiresAt }) {
  await client.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, device_info, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, tokenHash, deviceInfo ?? null, expiresAt]
  );
}

async function touchUserUpdatedAt(client, userId) {
  await client.query('UPDATE users SET updated_at = NOW() WHERE id = $1', [userId]);
}

async function findActiveRefreshTokensByUser(userId) {
  const { rows } = await query(
    `SELECT id, token_hash
     FROM refresh_tokens
     WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
    [userId]
  );
  return rows;
}

async function getProfileForExport(profileId) {
  const { rows } = await query(
    `SELECT display_name, bio, city, state, country, avatar_url, created_at
     FROM profiles WHERE id = $1`,
    [profileId]
  );
  return rows[0] ?? null;
}

async function getPointsForExport(profileId) {
  const { rows } = await query(
    `SELECT b.name AS business_name, up.total_earned, up.total_redeemed, up.current_balance
     FROM user_points up
     JOIN businesses b ON b.id = up.business_id
     WHERE up.profile_id = $1
     ORDER BY b.name`,
    [profileId]
  );
  return rows;
}

async function getCouponsForExport(profileId) {
  const { rows } = await query(
    `SELECT b.name AS business_name, c.code, c.status, c.created_at, c.used_at, c.expires_at
     FROM coupons c
     JOIN businesses b ON b.id = c.business_id
     WHERE c.profile_id = $1
     ORDER BY c.created_at DESC`,
    [profileId]
  );
  return rows;
}

async function getSubscriptionsForExport(profileId) {
  const { rows } = await query(
    `SELECT b.name AS business_name, s.subscribed_at, s.unsubscribed_at, s.is_active
     FROM subscriptions s
     JOIN businesses b ON b.id = s.business_id
     WHERE s.profile_id = $1
     ORDER BY s.subscribed_at DESC`,
    [profileId]
  );
  return rows;
}

async function getReviewsForExport(profileId) {
  const { rows } = await query(
    `SELECT b.name AS business_name, r.rating, r.review_text, r.created_at
     FROM business_reviews r
     JOIN businesses b ON b.id = r.business_id
     WHERE r.profile_id = $1
     ORDER BY r.created_at DESC`,
    [profileId]
  );
  return rows;
}

async function listSessionsByUser(userId) {
  const { rows } = await query(
    `SELECT id, token_hash, device_info, ip_address, created_at, expires_at
     FROM refresh_tokens
     WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > NOW()
     ORDER BY created_at DESC`,
    [userId]
  );
  return rows;
}

async function revokeRefreshTokenById(id, userId) {
  await query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
}

// Atomically claims a refresh token for rotation: revokes it only if it's still active,
// in a single conditional UPDATE. Returns the row if this call won the race, null if another
// concurrent request already rotated it (or it doesn't exist / already expired). This closes a
// TOCTOU gap where two concurrent /auth/refresh calls presenting the same token could otherwise
// both pass an earlier SELECT-based active check before either revoke landed.
async function atomicRevokeRefreshTokenById(id) {
  const { rows } = await query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE id = $1
       AND revoked_at IS NULL
       AND expires_at > NOW()
     RETURNING id, user_id`,
    [id]
  );
  return rows[0] ?? null;
}

// ── Refresh token rotation helpers ───────────────────────────────────────────

// Fast lookup for SHA-256-hashed tokens (issued by /auth/refresh endpoint)
async function getActiveRefreshTokenByHash(tokenHash) {
  const { rows } = await query(
    `SELECT id, user_id, token_hash, device_info, ip_address
     FROM refresh_tokens
     WHERE token_hash = $1
       AND revoked_at IS NULL
       AND expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );
  return rows[0] ?? null;
}

// Fallback scan for bcrypt-hashed tokens (issued by /auth/login endpoint)
async function getAllActiveRefreshTokens() {
  const { rows } = await query(
    `SELECT id, user_id, token_hash, device_info, ip_address
     FROM refresh_tokens
     WHERE revoked_at IS NULL
       AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 500`,
    []
  );
  return rows;
}

// Fetch user + active profile for JWT generation
async function getUserByIdWithProfile(userId) {
  const { rows } = await query(
    `SELECT
       u.id           AS user_id,
       u.email,
       u.phone,
       u.active_profile_id,
       p.id           AS profile_id,
       p.profile_type
     FROM users u
     JOIN profiles p ON p.id = u.active_profile_id
     WHERE u.id = $1
       AND u.is_active = TRUE
       AND p.is_active = TRUE`,
    [userId]
  );
  return rows[0] ?? null;
}

async function getSessionByUserId(userId) {
  // Join on active_profile_id — works for both personal and business active profiles.
  // LEFT JOIN businesses to include logo_url — a business profile's real avatar lives on
  // businesses.logo_url, never on profiles.avatar_url (same fix as switchActiveProfile above).
  const { rows: activeRows } = await query(
    `SELECT
       u.id               AS user_id,
       u.email,
       u.phone,
       u.active_profile_id,
       p.id               AS profile_id,
       p.profile_type,
       p.display_name,
       p.avatar_url,
       b.logo_url
     FROM users u
     JOIN profiles p ON p.id = u.active_profile_id
     LEFT JOIN businesses b ON b.profile_id = p.id
     WHERE u.id = $1
       AND u.is_active = TRUE
       AND p.is_active = TRUE
     LIMIT 1`,
    [userId]
  );
  const activeProfile = activeRows[0] ?? null;
  if (!activeProfile) return null;
  if (activeProfile.profile_type === 'business') {
    activeProfile.avatar_url = activeProfile.logo_url || activeProfile.avatar_url;
  }

  // Fetch all profiles so the frontend can build the profile switcher.
  // LEFT JOIN businesses to include logo_url for business profiles.
  const { rows: allProfiles } = await query(
    `SELECT
       p.id,
       p.profile_type,
       p.display_name,
       p.avatar_url,
       b.logo_url
     FROM profiles p
     LEFT JOIN businesses b ON b.profile_id = p.id
     WHERE p.user_id = $1
       AND p.is_active = TRUE
     ORDER BY p.profile_type ASC`,
    [userId]
  );
  // Same business-avatar-is-the-logo fallback as `activeProfile` above, applied per row —
  // without this, a business row's avatar_url stays empty/stale in the profiles[] array
  // even though its real logo is present on the joined `logo_url` column.
  for (const profile of allProfiles) {
    if (profile.profile_type === 'business') {
      profile.avatar_url = profile.logo_url || profile.avatar_url;
    }
  }

  return { ...activeProfile, profiles: allProfiles };
}

/**
 * Switch the user's active profile.
 * Validates that the profile belongs to the user before updating.
 */
async function switchActiveProfile(userId, profileId) {
  // LEFT JOIN businesses to include logo_url — a business profile's real avatar lives on
  // businesses.logo_url, never on profiles.avatar_url (which is only ever copied once from
  // the personal profile at business-creation time and never updated after a logo upload).
  const { rows } = await query(
    `SELECT p.id, p.profile_type, p.display_name, p.avatar_url, b.logo_url
     FROM profiles p
     LEFT JOIN businesses b ON b.profile_id = p.id
     WHERE p.id = $1
       AND p.user_id = $2
       AND p.is_active = TRUE
     LIMIT 1`,
    [profileId, userId]
  );
  const profile = rows[0] ?? null;
  if (!profile) throw new Error('Profile not found or does not belong to user');

  await query(
    'UPDATE users SET active_profile_id = $1, updated_at = NOW() WHERE id = $2',
    [profileId, userId]
  );
  return profile;
}

async function findPasswordHashById(userId) {
  const { rows } = await query(
    'SELECT password_hash FROM users WHERE id = $1 LIMIT 1',
    [userId]
  );
  return rows[0] ?? null;
}

// Pass a transaction client when the change must succeed or fail together with other writes.
async function updatePasswordHash(userId, passwordHash, client) {
  const sql = 'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2';
  const params = [passwordHash, userId];
  await (client ? client.query(sql, params) : query(sql, params));
}

// ── Password reset codes (otp_verifications, purpose = 'password_reset') ─────

// How many codes were created in the last hour, and how long ago the newest one was.
async function getRecentPasswordResetStats(userId) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS sent_last_hour,
            EXTRACT(EPOCH FROM (NOW() - MAX(created_at)))::int AS seconds_since_last
     FROM otp_verifications
     WHERE user_id = $1
       AND purpose = 'password_reset'
       AND created_at > NOW() - INTERVAL '1 hour'`,
    [userId]
  );
  return rows[0];
}

// Switch off every unused code the user still has.
async function expirePasswordResetCodes(client, userId) {
  await client.query(
    `UPDATE otp_verifications SET used_at = NOW()
     WHERE user_id = $1 AND purpose = 'password_reset' AND used_at IS NULL`,
    [userId]
  );
}

async function insertPasswordResetCode(client, { userId, email, codeHash, validMinutes }) {
  const { rows } = await client.query(
    `INSERT INTO otp_verifications (user_id, identifier, otp_hash, purpose, expires_at)
     VALUES ($1, $2, $3, 'password_reset', NOW() + make_interval(mins => $4))
     RETURNING id`,
    [userId, email, codeHash, validMinutes]
  );
  return rows[0];
}

async function deletePasswordResetCode(id) {
  await query('DELETE FROM otp_verifications WHERE id = $1', [id]);
}

// Counts one guess against the user's active code and returns it, in a single UPDATE so that
// parallel requests cannot get extra guesses. Returns null if there is no usable code left.
async function claimPasswordResetAttempt(userId, maxAttempts) {
  const { rows } = await query(
    `UPDATE otp_verifications SET attempts = attempts + 1
     WHERE id = (
             SELECT id FROM otp_verifications
             WHERE user_id = $1 AND purpose = 'password_reset' AND used_at IS NULL
             ORDER BY created_at DESC
             LIMIT 1
           )
       AND used_at IS NULL
       AND expires_at > NOW()
       AND attempts < $2
     RETURNING id, otp_hash`,
    [userId, maxAttempts]
  );
  return rows[0] ?? null;
}

// Marks a code as used only if nobody else has used it first.
async function markPasswordResetCodeUsed(client, id) {
  const { rows } = await client.query(
    'UPDATE otp_verifications SET used_at = NOW() WHERE id = $1 AND used_at IS NULL RETURNING id',
    [id]
  );
  return rows[0] ?? null;
}

// Signs the user out everywhere (used after a password reset).
async function revokeAllRefreshTokens(client, userId) {
  await client.query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
    [userId]
  );
}

module.exports = {
  getRecentPasswordResetStats,
  expirePasswordResetCodes,
  insertPasswordResetCode,
  deletePasswordResetCode,
  claimPasswordResetAttempt,
  markPasswordResetCodeUsed,
  revokeAllRefreshTokens,
  findUserByEmail,
  findUserByPhone,
  findPasswordHashById,
  updatePasswordHash,
  listSessionsByUser,
  getProfileForExport,
  getPointsForExport,
  getCouponsForExport,
  getSubscriptionsForExport,
  getReviewsForExport,
  createUser,
  createProfile,
  setActiveProfile,
  insertProfileInterests,
  findReferralCode,
  createReferral,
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
  switchActiveProfile,
};
