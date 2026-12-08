const db = require('../config/db');

// Write an audit record. A logging problem must never break the real request.
async function log(req, action, entityType = null, entityId = null, details = null) {
  try {
    const userId = req && req.user ? req.user.id : null;
    await db.query(
      'INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, action, entityType, entityId, details ? String(details).slice(0, 255) : null, req && req.ip ? req.ip : null]
    );
  } catch (e) {
    console.error('[activity log failed]', e.message);
  }
}

// Same as log(), but when the user is not on req.user yet (login/register)
async function logFor(userId, req, action, entityType = null, entityId = null, details = null) {
  return log({ user: { id: userId }, ip: req && req.ip }, action, entityType, entityId, details);
}

module.exports = { log, logFor };
