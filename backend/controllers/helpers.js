const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');

// Reads ?page=&limit= safely
function paging(req, defLimit = 15) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || defLimit, 1), 100);
  return { page, limit, offset: (page - 1) * limit };
}

// A city must belong to the chosen region
async function checkLocation(regionId, cityId) {
  const [rows] = await db.query('SELECT id FROM cities WHERE id = ? AND region_id = ?', [cityId, regionId]);
  if (!rows.length) throw new AppError('The city does not belong to the selected region.', 422);
}

// "2026-12-05T10:30" or "2026-12-05 10:30" -> "2026-12-05 10:30:00" (or null if invalid)
function toSqlDateTime(value) {
  const m = String(value || '').match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::\d{2})?$/);
  if (!m) return null;
  const d = new Date(`${m[1]}T${m[2]}:00`);
  return Number.isNaN(d.getTime()) ? null : { sql: `${m[1]} ${m[2]}:00`, date: d };
}

module.exports = { paging, checkLocation, toSqlDateTime };
