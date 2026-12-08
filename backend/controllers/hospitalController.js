const bcrypt = require('bcrypt');
const db = require('../config/db');
const cfg = require('../config/env');
const Hospital = require('../models/Hospital');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const { log } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { paging, checkLocation } = require('./helpers');

// Public list for donors choosing where to book (approved hospitals, no contact details)
exports.publicList = async (req, res) => {
  const [rows] = await db.query(
    `SELECT h.id, h.name, r.name AS region, c.name AS city FROM hospitals h
       JOIN regions r ON r.id = h.region_id JOIN cities c ON c.id = h.city_id
      WHERE h.status = 'approved' ORDER BY r.name, h.name`);
  res.json({ success: true, data: rows });
};

exports.list = async (req, res) => {
  const { page, limit, offset } = paging(req);
  const where = ['1=1']; const p = [];
  if (req.query.status) { where.push('h.status = ?'); p.push(req.query.status); }
  if (req.query.q) { where.push('(h.name LIKE ? OR h.email LIKE ?)'); p.push(`%${req.query.q}%`, `%${req.query.q}%`); }
  if (req.query.region_id) { where.push('h.region_id = ?'); p.push(req.query.region_id); }
  const from = `FROM hospitals h JOIN regions r ON r.id = h.region_id JOIN cities c ON c.id = h.city_id WHERE ${where.join(' AND ')}`;
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${from}`, p);
  const [rows] = await db.query(
    `SELECT h.id, h.name, h.license_number, h.phone, h.email, h.address, h.status, h.created_at, r.name AS region, c.name AS city,
            (SELECT COUNT(*) FROM blood_requests br WHERE br.hospital_id = h.id) AS requests_count
       ${from} ORDER BY h.created_at DESC LIMIT ? OFFSET ?`, [...p, limit, offset]);
  res.json({ success: true, data: rows, pagination: { page, limit, total } });
};

exports.setStatus = async (req, res) => {
  const h = await Hospital.findById(req.params.id);
  if (!h) throw new AppError('Hospital not found.', 404);
  await db.query('UPDATE hospitals SET status = ? WHERE id = ?', [req.body.status, h.id]);
  await log(req, 'hospital_' + req.body.status, 'hospital', h.id, h.name);
  await notify(await Hospital.userIds(h.id), {
    type: 'hospital_status', title: 'Hospital status changed',
    message: `Your hospital "${h.name}" is now ${req.body.status}.`, related_type: 'hospital', related_id: h.id,
  });
  res.json({ success: true, message: 'Hospital status updated.' });
};

exports.getMine = async (req, res) => {
  const [rows] = await db.query(
    `SELECT h.id, h.name, h.license_number, h.region_id, h.city_id, h.address, h.phone, h.email, h.status,
            r.name AS region, c.name AS city
       FROM hospitals h JOIN regions r ON r.id = h.region_id JOIN cities c ON c.id = h.city_id WHERE h.id = ?`, [req.user.hospital_id]);
  if (!rows.length) throw new AppError('Hospital not found.', 404);
  res.json({ success: true, data: rows[0] });
};

exports.updateMine = async (req, res) => {
  const b = req.body;
  await checkLocation(b.region_id, b.city_id);
  await db.query(
    'UPDATE hospitals SET name = ?, region_id = ?, city_id = ?, address = ?, phone = ?, email = ? WHERE id = ?',
    [b.name, b.region_id, b.city_id, b.address, b.phone, b.email || null, req.user.hospital_id]
  );
  await log(req, 'hospital_profile_update', 'hospital', req.user.hospital_id);
  res.json({ success: true, message: 'Hospital profile updated.' });
};

exports.listStaff = async (req, res) => {
  const [rows] = await db.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, hs.position, hs.created_at
       FROM hospital_staff hs JOIN users u ON u.id = hs.user_id WHERE hs.hospital_id = ? ORDER BY u.role, u.full_name`,
    [req.user.hospital_id]);
  res.json({ success: true, data: rows });
};

exports.addStaff = async (req, res) => {
  const b = req.body;
  if (await User.findByEmail(b.email)) throw new AppError('This email is already registered.', 409);
  const hash = await bcrypt.hash(b.password, cfg.BCRYPT_ROUNDS);
  const id = await db.withTransaction(async (conn) => {
    const uid = await User.create(conn, { full_name: b.full_name, email: b.email, phone: b.phone, password_hash: hash, role: 'hospital_staff' });
    await conn.query('INSERT INTO hospital_staff (user_id, hospital_id, position) VALUES (?, ?, ?)', [uid, req.user.hospital_id, b.position || 'Staff']);
    return uid;
  });
  await log(req, 'staff_added', 'user', id);
  res.status(201).json({ success: true, message: 'Staff member added.' });
};

// Staff are deactivated (not deleted) so their past work stays in the records.
exports.setStaffActive = async (req, res) => {
  const [rows] = await db.query(
    `SELECT u.id FROM hospital_staff hs JOIN users u ON u.id = hs.user_id
      WHERE u.id = ? AND hs.hospital_id = ? AND u.role = 'hospital_staff'`, [req.params.userId, req.user.hospital_id]);
  if (!rows.length) throw new AppError('Staff member not found.', 404);
  await db.query('UPDATE users SET is_active = ? WHERE id = ?', [req.body.is_active ? 1 : 0, req.params.userId]);
  await log(req, req.body.is_active ? 'staff_activated' : 'staff_deactivated', 'user', Number(req.params.userId));
  res.json({ success: true, message: 'Staff account updated.' });
};
