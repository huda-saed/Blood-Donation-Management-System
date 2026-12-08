const db = require('../config/db');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const { AppError } = require('../middleware/errorHandler');
const { log } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { paging, checkLocation } = require('./helpers');

exports.getMe = async (req, res) => {
  const [rows] = await db.query(
    `SELECT d.id, d.gender, d.age, d.blood_group, d.region_id, d.city_id, d.is_available, d.screening_status,
            d.screened_at, d.last_donation_date, u.full_name, u.email, u.phone, r.name AS region, c.name AS city
       FROM donors d JOIN users u ON u.id = d.user_id
       JOIN regions r ON r.id = d.region_id JOIN cities c ON c.id = d.city_id
      WHERE d.user_id = ?`, [req.user.id]);
  if (!rows.length) throw new AppError('Donor profile not found.', 404);
  res.json({ success: true, data: rows[0] });
};

exports.updateMe = async (req, res) => {
  const b = req.body;
  await checkLocation(b.region_id, b.city_id);
  await db.withTransaction(async (conn) => {
    await conn.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [b.full_name, b.phone, req.user.id]);
    await conn.query(
      'UPDATE donors SET gender = ?, age = ?, region_id = ?, city_id = ?, is_available = ? WHERE user_id = ?',
      [b.gender, b.age, b.region_id, b.city_id, b.is_available ? 1 : 0, req.user.id]
    );
  });
  await log(req, 'donor_profile_update', 'user', req.user.id);
  res.json({ success: true, message: 'Profile updated.' });
};

// Super admin: full donor list
exports.list = async (req, res) => {
  const { page, limit, offset } = paging(req);
  const where = ['1=1']; const p = [];
  if (req.query.q) { where.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)'); const q = `%${req.query.q}%`; p.push(q, q, q); }
  if (req.query.blood_group) { where.push('d.blood_group = ?'); p.push(req.query.blood_group); }
  if (req.query.region_id) { where.push('d.region_id = ?'); p.push(req.query.region_id); }
  if (req.query.city_id) { where.push('d.city_id = ?'); p.push(req.query.city_id); }
  if (req.query.available === '1' || req.query.available === '0') { where.push('d.is_available = ?'); p.push(req.query.available); }
  const from = `FROM donors d JOIN users u ON u.id = d.user_id JOIN regions r ON r.id = d.region_id JOIN cities c ON c.id = d.city_id WHERE ${where.join(' AND ')}`;
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${from}`, p);
  const [rows] = await db.query(
    `SELECT d.id, u.id AS user_id, u.full_name, u.email, u.phone, u.is_active, d.blood_group, d.gender, d.age,
            d.is_available, d.screening_status, d.last_donation_date, r.name AS region, c.name AS city, d.created_at
       ${from} ORDER BY d.created_at DESC LIMIT ? OFFSET ?`, [...p, limit, offset]);
  res.json({ success: true, data: rows, pagination: { page, limit, total } });
};

exports.setActive = async (req, res) => {
  const donor = await Donor.findById(req.params.id);
  if (!donor) throw new AppError('Donor not found.', 404);
  await db.query('UPDATE users SET is_active = ? WHERE id = ?', [req.body.is_active ? 1 : 0, donor.user_id]);
  await log(req, req.body.is_active ? 'donor_activated' : 'donor_deactivated', 'donor', donor.id);
  res.json({ success: true, message: 'Donor account updated.' });
};

// Hospital users: privacy-safe search. Only donors that a hospital marked as "cleared" after screening.
exports.search = async (req, res) => {
  const { page, limit, offset } = paging(req);
  const where = ["d.screening_status = 'cleared'", 'u.is_active = 1']; const p = [];
  if (req.query.blood_group) { where.push('d.blood_group = ?'); p.push(req.query.blood_group); }
  if (req.query.region_id) { where.push('d.region_id = ?'); p.push(req.query.region_id); }
  if (req.query.city_id) { where.push('d.city_id = ?'); p.push(req.query.city_id); }
  if (req.query.available !== '0') { where.push('d.is_available = 1'); } // default: available only
  const from = `FROM donors d JOIN users u ON u.id = d.user_id JOIN regions r ON r.id = d.region_id JOIN cities c ON c.id = d.city_id WHERE ${where.join(' AND ')}`;
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${from}`, p);
  const [rows] = await db.query(
    `SELECT d.id, u.full_name, d.blood_group, d.is_available, d.last_donation_date, r.name AS region, c.name AS city
       ${from} ORDER BY d.blood_group, c.name LIMIT ? OFFSET ?`, [...p, limit, offset]);
  // No email, phone, age or address is returned, and the name is shortened.
  const data = rows.map(({ full_name, ...rest }) => ({ ...rest, display_name: Donor.maskName(full_name) }));
  await log(req, 'donor_search', 'donor', null, JSON.stringify({ g: req.query.blood_group || null, r: req.query.region_id || null, n: data.length }));
  res.json({ success: true, data, pagination: { page, limit, total } });
};

// Hospital users: invite a donor (donor gets an in-app notification, no contact details are shared)
exports.invite = async (req, res) => {
  const donor = await Donor.findById(req.params.id);
  if (!donor || !donor.is_active || donor.screening_status !== 'cleared') throw new AppError('Donor not found.', 404);

  const [recent] = await db.query(
    `SELECT id FROM notifications WHERE user_id = ? AND type = 'donor_invite' AND related_id = ?
        AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)`, [donor.user_id, req.user.hospital_id]);
  if (recent.length) throw new AppError('This donor was already invited by your hospital in the last 24 hours.', 429);

  let text = `${req.user.hospital_name} would like to invite you to donate blood. Open "Appointments" to book a visit. Final medical screening is always done by hospital staff.`;
  let relType = 'hospital'; let relId = req.user.hospital_id;
  if (req.body.request_id) {
    const [rq] = await db.query('SELECT id, blood_group FROM blood_requests WHERE id = ? AND hospital_id = ?', [req.body.request_id, req.user.hospital_id]);
    if (!rq.length) throw new AppError('Blood request not found.', 404);
    text = `${req.user.hospital_name} needs ${rq[0].blood_group} blood. Open "Appointments" to book a visit. Final medical screening is always done by hospital staff.`;
  }
  await notify(donor.user_id, { type: 'donor_invite', title: `Invitation from ${req.user.hospital_name}`, message: text, related_type: relType, related_id: relId });
  await log(req, 'donor_invited', 'donor', donor.id);
  res.json({ success: true, message: 'Invitation sent.' });
};
