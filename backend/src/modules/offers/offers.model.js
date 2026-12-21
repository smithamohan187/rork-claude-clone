const { query } = require('../../config/database');

// Mutating helpers accept an optional `client` so callers can run them inside an
// existing transaction (fanout notification hook). Falls back to the pool otherwise.
const runner = (client) => (client ? (text, params) => client.query(text, params) : query);

async function getBusinessNameById(client, businessId) {
  const q = runner(client);
  const { rows } = await q('SELECT name FROM businesses WHERE id = $1', [businessId]);
  return rows[0]?.name ?? null;
}

async function getBusinessIdByUserId(userId) {
  const { rows } = await query(
    `SELECT b.id AS business_id
     FROM businesses b
     JOIN profiles p ON p.id = b.profile_id
     WHERE p.user_id = $1
       AND p.profile_type = 'business'
       AND p.is_active = TRUE
     LIMIT 1`,
    [userId]
  );
  return rows[0]?.business_id ?? null;
}

async function isBusinessOwnedByProfile(businessId, profileId) {
  if (!profileId) return false;
  const { rows } = await query(
    'SELECT 1 FROM businesses WHERE id = $1 AND profile_id = $2',
    [businessId, profileId]
  );
  return rows.length > 0;
}

async function insertOffer(client, data) {
  const {
    business_id, title, description, image_url,
    offer_type, discount_type, discount_value, original_price,
    terms, max_redemptions, starts_at, expires_at, status,
    tags, is_hot, promo_code,
  } = data;

  const q = runner(client);
  const { rows } = await q(
    `INSERT INTO offers
       (business_id, title, description, image_url,
        offer_type, discount_type, discount_value, original_price,
        terms, max_redemptions, starts_at, expires_at, status,
        tags, is_hot, promo_code)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
     RETURNING *`,
    [
      business_id, title, description ?? null, image_url ?? null,
      offer_type ?? 'promotion', discount_type ?? null, discount_value ?? null, original_price ?? null,
      terms ?? null, max_redemptions ?? null,
      starts_at ?? null, expires_at ?? null,
      status ?? 'active',
      tags ?? [], is_hot ?? false, promo_code ?? null,
    ]
  );
  return rows[0];
}

// An update changes ONLY what the request contains; every other column keeps its value. (It used to overwrite the
// columns below with NULL whenever a request left them out, which erased an offer's dates, discount and terms when
// a client sent just a new picture.)
//  - clearable: changed whenever the request has the field; sending null empties it.
//  - required:  changed only by a real value; null is ignored (these columns can never be empty).
// Column names come from these fixed lists, never from the request.
const OFFER_CLEARABLE = [
  'description', 'image_url', 'discount_type', 'discount_value', 'original_price', 'terms',
  'max_redemptions', 'starts_at', 'expires_at', 'promo_code',
];
const OFFER_REQUIRED = ['title', 'offer_type', 'status', 'tags', 'is_hot'];

async function updateOffer(offerId, data) {
  const sets = [];
  const params = [offerId];
  for (const col of OFFER_CLEARABLE) {
    if (data[col] !== undefined) {
      params.push(data[col]);
      sets.push(`${col} = $${params.length}`);
    }
  }
  for (const col of OFFER_REQUIRED) {
    if (data[col] !== undefined && data[col] !== null) {
      params.push(data[col]);
      sets.push(`${col} = $${params.length}`);
    }
  }
  sets.push('updated_at = NOW()');

  const { rows } = await query(
    `UPDATE offers SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
    params
  );
  return rows[0] ?? null;
}

async function toggleOfferStatus(offerId, newStatus) {
  // Cannot re-enable if the offer has expired (either stored or natural expiry)
  if (newStatus === 'active') {
    const { rows: check } = await query(
      `SELECT id FROM offers
       WHERE id = $1
         AND (status = 'expired'
           OR (expires_at IS NOT NULL AND expires_at < NOW()))`,
      [offerId]
    );
    if (check.length > 0) {
      throw new Error('Cannot re-enable an expired offer');
    }
  }

  const { rows } = await query(
    `UPDATE offers
     SET status = $1,
         updated_at = NOW()
     WHERE id = $2
     RETURNING *,
       CASE
         WHEN $1 = 'expired' THEN 'expired'
         WHEN expires_at IS NOT NULL AND expires_at < NOW() THEN 'expired'
         ELSE $1
       END AS effective_status`,
    [newStatus, offerId]
  );
  return rows[0] ?? null;
}

async function getOffersByBusinessId(businessId, statusFilter, profileId) {
  let whereExtra = '';
  if (statusFilter === 'active') {
    whereExtra = `AND status = 'active' AND (expires_at IS NULL OR expires_at >= NOW())`;
  } else if (statusFilter === 'expired') {
    whereExtra = `AND (status = 'expired' OR (expires_at IS NOT NULL AND expires_at < NOW()))`;
  } else if (statusFilter === 'disabled') {
    whereExtra = `AND status = 'disabled' AND (expires_at IS NULL OR expires_at >= NOW())`;
  }

  const { rows } = await query(
    `SELECT *,
       CASE
         WHEN status = 'expired' THEN 'expired'
         WHEN expires_at IS NOT NULL AND expires_at < NOW() THEN 'expired'
         ELSE status
       END AS effective_status,
       (SELECT COUNT(*)::int FROM likes l WHERE l.content_type = 'offer' AND l.content_id = offers.id) AS like_count,
       (SELECT EXISTS(SELECT 1 FROM likes l WHERE l.content_type = 'offer' AND l.content_id = offers.id AND l.profile_id = $2::uuid)) AS liked_by_me,
       (SELECT COUNT(*)::int FROM comments c WHERE c.content_type = 'offer' AND c.content_id = offers.id AND c.is_deleted = FALSE) AS comment_count
     FROM offers
     WHERE business_id = $1
     ${whereExtra}
     ORDER BY created_at DESC`,
    [businessId, profileId ?? null]
  );
  return rows;
}

async function getOfferById(offerId, profileId) {
  const { rows } = await query(
    `SELECT offers.*,
       CASE
         WHEN status = 'expired' THEN 'expired'
         WHEN expires_at IS NOT NULL AND expires_at < NOW() THEN 'expired'
         ELSE status
       END AS effective_status,
       (SELECT COUNT(*)::int FROM likes l WHERE l.content_type = 'offer' AND l.content_id = offers.id) AS like_count,
       (SELECT EXISTS(SELECT 1 FROM likes l WHERE l.content_type = 'offer' AND l.content_id = offers.id AND l.profile_id = $2::uuid)) AS liked_by_me,
       (SELECT COUNT(*)::int FROM comments c WHERE c.content_type = 'offer' AND c.content_id = offers.id AND c.is_deleted = FALSE) AS comment_count,
       (SELECT EXISTS(SELECT 1 FROM businesses b WHERE b.id = offers.business_id AND b.profile_id = $2::uuid)) AS is_owner,
       (SELECT EXISTS(SELECT 1 FROM saved_offers so WHERE so.offer_id = offers.id AND so.profile_id = $2::uuid)) AS is_saved
     FROM offers
     WHERE id = $1`,
    [offerId, profileId ?? null]
  );
  return rows[0] ?? null;
}

async function deleteOffer(offerId) {
  const { rows } = await query(
    `DELETE FROM offers WHERE id = $1 RETURNING id`,
    [offerId]
  );
  return rows[0] ?? null;
}

async function getActiveOffersByBusinessId(businessId) {
  const { rows } = await query(
    `SELECT *,
       CASE
         WHEN status = 'expired' THEN 'expired'
         WHEN expires_at IS NOT NULL AND expires_at < NOW() THEN 'expired'
         ELSE status
       END AS effective_status
     FROM offers
     WHERE business_id = $1
       AND status = 'active'
       AND (expires_at IS NULL OR expires_at > NOW())
     ORDER BY created_at DESC`,
    [businessId]
  );
  return rows;
}

async function updateOfferImageUrl(offerId, imageUrl) {
  const { rows } = await query(
    `UPDATE offers SET image_url = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [imageUrl, offerId]
  );
  return rows[0] ?? null;
}

module.exports = {
  getBusinessIdByUserId,
  getBusinessNameById,
  isBusinessOwnedByProfile,
  insertOffer,
  updateOffer,
  updateOfferImageUrl,
  deleteOffer,
  toggleOfferStatus,
  getOffersByBusinessId,
  getOfferById,
  getActiveOffersByBusinessId,
};
