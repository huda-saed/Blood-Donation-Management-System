const db = require('../config/db');
const { paging } = require('./helpers');

exports.list = async (req, res) => {
  const { page, limit, offset } = paging(req, 20);
  const where = ['1=1']; const p = [];
  if (req.query.action) { where.push('l.action LIKE ?'); p.push(`%${req.query.action}%`); }
  const w = where.join(' AND ');
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM activity_logs l WHERE ${w}`, p);
  const [rows] = await db.query(
    `SELECT l.id, l.action, l.entity_type, l.entity_id, l.details, l.ip_address, l.created_at, u.full_name AS user_name, u.role
       FROM activity_logs l LEFT JOIN users u ON u.id = l.user_id WHERE ${w} ORDER BY l.id DESC LIMIT ? OFFSET ?`, [...p, limit, offset]);
  res.json({ success: true, data: rows, pagination: { page, limit, total } });
};
