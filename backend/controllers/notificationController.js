const db = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { paging } = require('./helpers');

exports.list = async (req, res) => {
  const { page, limit, offset } = paging(req, 20);
  const where = ['user_id = ?']; const p = [req.user.id];
  if (req.query.unread === '1') where.push('is_read = 0');
  const w = where.join(' AND ');
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM notifications WHERE ${w}`, p);
  const [rows] = await db.query(
    `SELECT id, type, title, message, related_type, related_id, is_read, created_at FROM notifications WHERE ${w}
      ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`, [...p, limit, offset]);
  res.json({ success: true, data: rows, pagination: { page, limit, total } });
};

exports.unreadCount = async (req, res) => {
  const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0', [req.user.id]);
  res.json({ success: true, data: { count: n } });
};

exports.markRead = async (req, res) => {
  const [r] = await db.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!r.affectedRows) throw new AppError('Notification not found.', 404);
  res.json({ success: true });
};

exports.markAllRead = async (req, res) => {
  await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
  res.json({ success: true });
};

exports.remove = async (req, res) => {
  const [r] = await db.query('DELETE FROM notifications WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!r.affectedRows) throw new AppError('Notification not found.', 404);
  res.json({ success: true });
};
