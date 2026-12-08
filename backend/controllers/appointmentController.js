const db = require('../config/db');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const { AppError } = require('../middleware/errorHandler');
const { log } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { paging, toSqlDateTime } = require('./helpers');

const isHospitalRole = (u) => u.role === 'hospital_admin' || u.role === 'hospital_staff';
const OPEN = ['scheduled', 'confirmed', 'rescheduled'];

function futureDate(value) {
  const dt = toSqlDateTime(value);
  if (!dt) throw new AppError('Please enter a valid date and time.', 422);
  if (dt.date.getTime() < Date.now()) throw new AppError('The appointment must be in the future.', 422);
  return dt.sql;
}

const SELECT = `SELECT a.id, a.hospital_id, a.donor_id, a.request_id, a.type, a.scheduled_at, a.status, a.awaiting, a.note, a.created_at,
    h.name AS hospital_name, u.full_name AS donor_full_name, d.blood_group
  FROM appointments a JOIN hospitals h ON h.id = a.hospital_id
  JOIN donors d ON d.id = a.donor_id JOIN users u ON u.id = d.user_id`;

exports.list = async (req, res) => {
  const { page, limit, offset } = paging(req);
  const where = ['1=1']; const p = [];
  if (req.user.role === 'donor') {
    where.push('d.user_id = ?'); p.push(req.user.id);
  } else if (isHospitalRole(req.user)) {
    where.push('a.hospital_id = ?'); p.push(req.user.hospital_id);
  }
  if (req.query.status) { where.push('a.status = ?'); p.push(req.query.status); }
  const w = where.join(' AND ');
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM appointments a JOIN donors d ON d.id = a.donor_id WHERE ${w}`, p);
  const [rows] = await db.query(`${SELECT} WHERE ${w} ORDER BY a.scheduled_at DESC LIMIT ? OFFSET ?`, [...p, limit, offset]);
  // Hospitals and admins only see a shortened donor name.
  const data = rows.map(({ donor_full_name, ...rest }) => ({ ...rest, donor_name: Donor.maskName(donor_full_name) }));
  res.json({ success: true, data, pagination: { page, limit, total } });
};

exports.create = async (req, res) => {
  const b = req.body;
  const when = futureDate(b.scheduled_at);

  if (req.user.role === 'donor') {
    const donor = await Donor.findByUserId(req.user.id);
    const hospital = await Hospital.findById(b.hospital_id);
    if (!hospital || hospital.status !== 'approved') throw new AppError('Hospital not found.', 404);
    const [open] = await db.query(
      `SELECT id FROM appointments WHERE donor_id = ? AND hospital_id = ? AND status IN ('scheduled','confirmed','rescheduled')`, [donor.id, hospital.id]);
    if (open.length) throw new AppError('You already have an open appointment with this hospital.', 409);
    const type = donor.screening_status === 'cleared' ? 'donation' : 'screening';
    const [r] = await db.query(
      `INSERT INTO appointments (hospital_id, donor_id, type, scheduled_at, status, awaiting, note, created_by)
       VALUES (?, ?, ?, ?, 'scheduled', 'hospital', ?, ?)`, [hospital.id, donor.id, type, when, b.note || null, req.user.id]);
    await notify(await Hospital.userIds(hospital.id), {
      type: 'appointment', title: 'New appointment request',
      message: `A donor (${donor.blood_group}) asked for a ${type} appointment on ${when.slice(0, 16)}. Please confirm or reschedule.`,
      related_type: 'appointment', related_id: r.insertId,
    });
    await log(req, 'appointment_create', 'appointment', r.insertId);
    return res.status(201).json({ success: true, message: 'Appointment requested. The hospital will confirm.', data: { id: r.insertId } });
  }

  // Hospital creates an appointment for a screened donor
  const donor = await Donor.findById(b.donor_id);
  if (!donor || !donor.is_active || donor.screening_status !== 'cleared') throw new AppError('Donor not found.', 404);
  if (b.request_id) {
    const [rq] = await db.query('SELECT id FROM blood_requests WHERE id = ? AND hospital_id = ?', [b.request_id, req.user.hospital_id]);
    if (!rq.length) throw new AppError('Blood request not found.', 404);
  }
  const [r] = await db.query(
    `INSERT INTO appointments (hospital_id, donor_id, request_id, type, scheduled_at, status, awaiting, note, created_by)
     VALUES (?, ?, ?, 'donation', ?, 'scheduled', 'donor', ?, ?)`,
    [req.user.hospital_id, donor.id, b.request_id || null, when, b.note || null, req.user.id]);
  await notify(donor.user_id, {
    type: 'appointment', title: 'Appointment invitation',
    message: `${req.user.hospital_name} invited you for ${when.slice(0, 16)}. Please confirm or reschedule.`,
    related_type: 'appointment', related_id: r.insertId,
  });
  await log(req, 'appointment_create', 'appointment', r.insertId);
  res.status(201).json({ success: true, message: 'Appointment created.', data: { id: r.insertId } });
};

exports.act = async (req, res) => {
  if (req.user.role === 'super_admin') throw new AppError('Super administrators can view appointments only.', 403);
  const [rows] = await db.query(`${SELECT} WHERE a.id = ?`, [req.params.id]);
  const a = rows[0];
  const [[donorRow]] = a ? await db.query('SELECT user_id FROM donors WHERE id = ?', [a.donor_id]) : [[null]];
  const side = req.user.role === 'donor' ? 'donor' : 'hospital';
  const allowed = a && (side === 'donor' ? donorRow.user_id === req.user.id : a.hospital_id === req.user.hospital_id);
  if (!allowed) throw new AppError('Appointment not found.', 404);
  if (!OPEN.includes(a.status)) throw new AppError(`This appointment is already ${a.status}.`, 409);

  const other = side === 'donor' ? 'hospital' : 'donor';
  const tell = async (title, message) => {
    const ids = other === 'donor' ? [donorRow.user_id] : await Hospital.userIds(a.hospital_id);
    await notify(ids, { type: 'appointment', title, message, related_type: 'appointment', related_id: a.id });
  };
  const { action } = req.body;

  if (action === 'confirm') {
    if (a.awaiting !== side) throw new AppError('You are waiting for the other side to answer. You cannot confirm this one.', 409);
    await db.query("UPDATE appointments SET status = 'confirmed', awaiting = NULL WHERE id = ?", [a.id]);
    await tell('Appointment confirmed', `The appointment on ${a.scheduled_at.slice(0, 16)} was confirmed.`);
  } else if (action === 'reschedule') {
    const when = futureDate(req.body.scheduled_at);
    await db.query("UPDATE appointments SET status = 'rescheduled', awaiting = ?, scheduled_at = ? WHERE id = ?", [other, when, a.id]);
    await tell('Appointment rescheduled', `A new time was proposed: ${when.slice(0, 16)}. Please confirm or change it.`);
  } else if (action === 'cancel') {
    await db.query("UPDATE appointments SET status = 'cancelled', awaiting = NULL WHERE id = ?", [a.id]);
    await tell('Appointment cancelled', `The appointment on ${a.scheduled_at.slice(0, 16)} was cancelled.`);
  } else if (action === 'complete') {
    if (side !== 'hospital') throw new AppError('Only hospital staff can complete an appointment.', 403);
    if (a.status !== 'confirmed') throw new AppError('Only confirmed appointments can be completed.', 409);
    await db.withTransaction(async (conn) => {
      if (a.type === 'screening') {
        // Staff record the result of the REAL medical screening. The system does not decide it.
        await conn.query(
          'UPDATE donors SET screening_status = ?, screened_at = NOW(), screened_by_hospital_id = ? WHERE id = ?',
          [req.body.screening_status, a.hospital_id, a.donor_id]);
      } else {
        const units = req.body.units || 1;
        await conn.query(
          `INSERT INTO donations (donor_id, hospital_id, request_id, appointment_id, donation_date, units, notes, recorded_by)
           VALUES (?, ?, ?, ?, CURDATE(), ?, ?, ?)`,
          [a.donor_id, a.hospital_id, a.request_id, a.id, units, req.body.notes || null, req.user.id]);
        await conn.query('UPDATE donors SET last_donation_date = CURDATE() WHERE id = ?', [a.donor_id]);
        if (a.request_id) await conn.query('UPDATE blood_requests SET units_fulfilled = LEAST(units_fulfilled + ?, 255) WHERE id = ?', [units, a.request_id]);
      }
      await conn.query("UPDATE appointments SET status = 'completed', awaiting = NULL WHERE id = ?", [a.id]);
    });
    await tell('Appointment completed', a.type === 'screening' ? 'Your screening visit was recorded. Thank you.' : 'Your donation was recorded. Thank you for saving lives!');
  }
  await log(req, 'appointment_' + action, 'appointment', a.id);
  res.json({ success: true, message: 'Appointment updated.' });
};
