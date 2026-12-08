const db = require('../config/db');
const Donor = require('../models/Donor');
const { AppError } = require('../middleware/errorHandler');
const { log } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { paging } = require('./helpers');

exports.list = async (req, res) => {
  const { page, limit, offset } = paging(req);
  const where = ['1=1']; const p = [];
  if (req.user.role === 'donor') { where.push('d.user_id = ?'); p.push(req.user.id); }
  else if (req.user.role !== 'super_admin') { where.push('dn.hospital_id = ?'); p.push(req.user.hospital_id); }
  const w = where.join(' AND ');
  const from = `FROM donations dn JOIN donors d ON d.id = dn.donor_id JOIN users u ON u.id = d.user_id JOIN hospitals h ON h.id = dn.hospital_id WHERE ${w}`;
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${from}`, p);
  const [rows] = await db.query(
    `SELECT dn.id, dn.donation_date, dn.units, dn.notes, dn.request_id, d.blood_group, h.name AS hospital_name, u.full_name AS donor_full_name
       ${from} ORDER BY dn.donation_date DESC, dn.id DESC LIMIT ? OFFSET ?`, [...p, limit, offset]);
  const data = rows.map(({ donor_full_name, ...rest }) => ({
    ...rest, donor_name: req.user.role === 'donor' ? donor_full_name : Donor.maskName(donor_full_name),
  }));
  res.json({ success: true, data, pagination: { page, limit, total } });
};

// Hospital records a donation (for example a walk-in donor found through the search page)
exports.create = async (req, res) => {
  const b = req.body;
  const donor = await Donor.findById(b.donor_id);
  if (!donor || !donor.is_active) throw new AppError('Donor not found.', 404);
  if (b.request_id) {
    const [rq] = await db.query('SELECT id FROM blood_requests WHERE id = ? AND hospital_id = ?', [b.request_id, req.user.hospital_id]);
    if (!rq.length) throw new AppError('Blood request not found.', 404);
  }
  const id = await db.withTransaction(async (conn) => {
    const [r] = await conn.query(
      `INSERT INTO donations (donor_id, hospital_id, request_id, donation_date, units, notes, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [donor.id, req.user.hospital_id, b.request_id || null, b.donation_date, b.units, b.notes || null, req.user.id]);
    await conn.query('UPDATE donors SET last_donation_date = GREATEST(COALESCE(last_donation_date, ?), ?) WHERE id = ?', [b.donation_date, b.donation_date, donor.id]);
    if (b.request_id) await conn.query('UPDATE blood_requests SET units_fulfilled = LEAST(units_fulfilled + ?, 255) WHERE id = ?', [b.units, b.request_id]);
    return r.insertId;
  });
  await notify(donor.user_id, { type: 'donation', title: 'Donation recorded', message: `${req.user.hospital_name} recorded your donation. Thank you!`, related_type: 'donation', related_id: id });
  await log(req, 'donation_create', 'donation', id);
  res.status(201).json({ success: true, message: 'Donation recorded.', data: { id } });
};
