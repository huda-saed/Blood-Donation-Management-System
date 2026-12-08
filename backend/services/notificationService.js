const db = require('../config/db');

// Send the same notification to one or many users.
async function notify(userIds, { type, title, message, related_type = null, related_id = null }) {
  const ids = [...new Set([].concat(userIds).filter(Boolean))];
  if (!ids.length) return;
  const values = ids.map((id) => [id, type, String(title).slice(0, 150), String(message).slice(0, 500), related_type, related_id]);
  await db.query(
    'INSERT INTO notifications (user_id, type, title, message, related_type, related_id) VALUES ?',
    [values]
  );
}

module.exports = { notify };
