// events.model.js — raw SQL queries for the events module. No business logic.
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

// Derived status expression reused in every SELECT
const EFFECTIVE_STATUS_CASE = `
  CASE
    WHEN status = 'cancelled' THEN 'cancelled'
    WHEN starts_at < NOW() THEN 'past'
    ELSE 'upcoming'
  END AS effective_status
`;

async function insertEvent(client, data) {
  const {
    business_id, title, description, location, starts_at, ends_at, image_url, event_type,
    category, is_free, price, tags, is_hot,
  } = data;
  const q = runner(client);
  const { rows } = await q(
    `INSERT INTO events
       (business_id, title, description, location, starts_at, ends_at, image_url, event_type,
        category, is_free, price, tags, is_hot)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING *, ${EFFECTIVE_STATUS_CASE}`,
    [
      business_id,
      title,
      description ?? null,
      location ?? null,
      starts_at,
      ends_at ?? null,
      image_url ?? null,
      event_type ?? 'In Person',
      category ?? 'community',
      is_free ?? true,
      is_free === false ? (price ?? null) : null,
      tags ?? [],
      is_hot ?? false,
    ]
  );
  return rows[0];
}

async function getEventsByBusiness(businessId, filter, profileId) {
  let whereClause = 'WHERE business_id = $1';
  if (filter === 'upcoming') {
    whereClause += " AND status != 'cancelled' AND starts_at > NOW()";
  } else if (filter === 'past') {
    whereClause += " AND status != 'cancelled' AND starts_at < NOW()";
  } else if (filter === 'cancelled') {
    whereClause += " AND status = 'cancelled'";
  }

  // Upcoming ordered soonest first; past/cancelled most recent first
  const order =
    filter === 'upcoming' ? 'ORDER BY starts_at ASC' : 'ORDER BY starts_at DESC';

  const { rows } = await query(
    `SELECT *,
       ${EFFECTIVE_STATUS_CASE},
       (SELECT COUNT(*)::int FROM likes l WHERE l.content_type = 'event' AND l.content_id = events.id) AS like_count,
       (SELECT EXISTS(SELECT 1 FROM likes l WHERE l.content_type = 'event' AND l.content_id = events.id AND l.profile_id = $2::uuid)) AS liked_by_me,
       (SELECT COUNT(*)::int FROM comments c WHERE c.content_type = 'event' AND c.content_id = events.id AND c.is_deleted = FALSE) AS comment_count
     FROM events
     ${whereClause}
     ${order}`,
    [businessId, profileId ?? null]
  );
  return rows;
}

async function getEventById(eventId, profileId) {
  const { rows } = await query(
    `SELECT events.*, ${EFFECTIVE_STATUS_CASE},
       (SELECT COUNT(*)::int FROM likes l WHERE l.content_type = 'event' AND l.content_id = events.id) AS like_count,
       (SELECT EXISTS(SELECT 1 FROM likes l WHERE l.content_type = 'event' AND l.content_id = events.id AND l.profile_id = $2::uuid)) AS liked_by_me,
       (SELECT COUNT(*)::int FROM comments c WHERE c.content_type = 'event' AND c.content_id = events.id AND c.is_deleted = FALSE) AS comment_count,
       (SELECT EXISTS(SELECT 1 FROM businesses b WHERE b.id = events.business_id AND b.profile_id = $2::uuid)) AS is_owner,
       (SELECT EXISTS(SELECT 1 FROM saved_events se WHERE se.event_id = events.id AND se.profile_id = $2::uuid)) AS is_saved
     FROM events
     WHERE id = $1`,
    [eventId, profileId ?? null]
  );
  return rows[0] ?? null;
}

// An update changes ONLY what the request contains; every other column keeps its value. (ends_at used to be
// overwritten with NULL whenever a request left it out, and description, location and image_url could never be
// emptied because null meant "keep".)
//  - clearable: changed whenever the request has the field; sending null empties it.
//  - required:  changed only by a real value; null is ignored.
// price follows is_free as before: it is only written together with is_free = false. Column names come from fixed lists.
const EVENT_CLEARABLE = ['description', 'location', 'ends_at', 'image_url'];
const EVENT_REQUIRED = ['title', 'starts_at', 'event_type', 'category', 'is_free', 'tags', 'is_hot'];

async function updateEvent(eventId, data) {
  const sets = [];
  const params = [eventId];
  for (const col of EVENT_CLEARABLE) {
    if (data[col] !== undefined) {
      params.push(data[col]);
      sets.push(`${col} = $${params.length}`);
    }
  }
  for (const col of EVENT_REQUIRED) {
    if (data[col] !== undefined && data[col] !== null) {
      params.push(data[col]);
      sets.push(`${col} = $${params.length}`);
    }
  }
  if (data.is_free === false && data.price !== undefined) {
    params.push(data.price);
    sets.push(`price = $${params.length}`);
  }
  sets.push('updated_at = NOW()');

  const { rows } = await query(
    `UPDATE events SET ${sets.join(', ')} WHERE id = $1 RETURNING *, ${EFFECTIVE_STATUS_CASE}`,
    params
  );
  return rows[0] ?? null;
}

async function cancelEvent(eventId) {
  const { rows } = await query(
    `UPDATE events
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1
     RETURNING *, ${EFFECTIVE_STATUS_CASE}`,
    [eventId]
  );
  return rows[0] ?? null;
}

async function restoreEvent(eventId) {
  const { rows } = await query(
    `UPDATE events
     SET status = 'upcoming', updated_at = NOW()
     WHERE id = $1 AND starts_at > NOW()
     RETURNING *, ${EFFECTIVE_STATUS_CASE}`,
    [eventId]
  );
  return rows[0] ?? null;
}

async function updateEventImageUrl(eventId, imageUrl) {
  const { rows } = await query(
    `UPDATE events SET image_url = $1, updated_at = NOW() WHERE id = $2 RETURNING *, ${EFFECTIVE_STATUS_CASE}`,
    [imageUrl, eventId]
  );
  return rows[0] ?? null;
}

async function deleteEvent(eventId) {
  const { rows } = await query(
    `DELETE FROM events WHERE id = $1 RETURNING id`,
    [eventId]
  );
  return rows[0] ?? null;
}

module.exports = {
  getBusinessIdByUserId,
  getBusinessNameById,
  isBusinessOwnedByProfile,
  insertEvent,
  getEventsByBusiness,
  getEventById,
  updateEvent,
  cancelEvent,
  restoreEvent,
  updateEventImageUrl,
  deleteEvent,
};
