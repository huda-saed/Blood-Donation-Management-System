const db = require('../config/db');
const Hospital = require('../models/Hospital');
const { AppError } = require('../middleware/errorHandler');
const { log } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { paging } = require('./helpers');

const isHospitalRole = (u) => u.role === 'hospital_admin' || u.role === 'hospital_staff';

// Allowed status changes. Super admin decides approval; hospitals run the work after approval.
const ADMIN_FLOW = { pending: ['approved', 'rejected'], approved: ['in_progress', 'fulfilled', 'rejected'], in_progress: ['fulfilled', 'rejected'], fulfilled: [], rejected: [] };
const HOSPITAL_FLOW = { approved: ['in_progress'], in_progress: ['fulfilled'] };

const SELECT = `SELECT br.id, br.hospital_id, br.blood_group, br.units_needed, br.units_fulfilled, br.urgency, br.needed_by,
    br.description, br.status, br.admin_note, br.created_at, br.updated_at,
    h.name AS hospital_name, h.phone AS hospital_phone, h.address AS hospital_address, r.name AS region, c.name AS city,
    u.full_name AS requested_by_name
  FROM blood_requests br JOIN hospitals h ON h.id = br.hospital_id
  JOIN regions r ON r.id = h.region_id JOIN cities c ON c.id = h.city_id
  JOIN users u ON u.id = br.requested_by`;

async function loadScoped(req) {
  const [rows] = await db.query(`${SELECT} WHERE br.id = ?`, [req.params.id]);
  const row = rows[0];
  if (!row) throw new AppError('Blood request not found.', 404);
  if (isHospitalRole(req.user) && row.hospital_id !== req.user.hospital_id) throw new AppError('Blood request not found.', 404);
  return row;
}

exports.list = async (req, res) => {
  const { page, limit, offset } = paging(req);
  const where = ['1=1']; const p = [];
  if (isHospitalRole(req.user)) { where.push('br.hospital_id = ?'); p.push(req.user.hospital_id); }
  if (req.query.status) { where.push('br.status = ?'); p.push(req.query.status); }
  if (req.query.blood_group) { where.push('br.blood_group = ?'); p.push(req.query.blood_group); }
  if (req.query.urgency) { where.push('br.urgency = ?'); p.push(req.query.urgency); }
  if (req.query.q) { where.push('(h.name LIKE ? OR br.description LIKE ?)'); p.push(`%${req.query.q}%`, `%${req.query.q}%`); }
  const w = where.join(' AND ');
  const [[{ total }]] = await db.query(
    `SELECT COUNT(*) AS total FROM blood_requests br JOIN hospitals h ON h.id = br.hospital_id WHERE ${w}`, p);
  const [rows] = await db.query(`${SELECT} WHERE ${w} ORDER BY FIELD(br.status,'pending','approved','in_progress','fulfilled','rejected'),
      FIELD(br.urgency,'critical','high','medium','low'), br.created_at DESC LIMIT ? OFFSET ?`, [...p, limit, offset]);
  res.json({ success: true, data: rows, pagination: { page, limit, total } });
};

// Donors: approved / in-progress requests for their own blood group (no patient data exists in requests)
exports.openForDonor = async (req, res) => {
  const [rows] = await db.query(
    `${SELECT} WHERE br.status IN ('approved','in_progress') AND br.blood_group =
        (SELECT blood_group FROM donors WHERE user_id = ?) ORDER BY FIELD(br.urgency,'critical','high','medium','low'), br.created_at DESC LIMIT 100`,
    [req.user.id]);
  const data = rows.map(({ requested_by_name, hospital_phone, ...rest }) => rest);
  res.json({ success: true, data, pagination: { page: 1, limit: 100, total: data.length } });
};

exports.getOne = async (req, res) => {
  res.json({ success: true, data: await loadScoped(req) });
};

exports.create = async (req, res) => {
  const b = req.body;
  const [r] = await db.query(
    `INSERT INTO blood_requests (hospital_id, requested_by, blood_group, units_needed, urgency, needed_by, description)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.user.hospital_id, req.user.id, b.blood_group, b.units_needed, b.urgency, b.needed_by || null, b.description || null]);
  await log(req, 'request_create', 'blood_request', r.insertId);
  const User = require('../models/User');
  await notify(await User.superAdminIds(), {
    type: 'request_new', title: 'New blood request',
    message: `${req.user.hospital_name} requested ${b.units_needed} unit(s) of ${b.blood_group} (${b.urgency}).`,
    related_type: 'request', related_id: r.insertId,
  });
  res.status(201).json({ success: true, message: 'Blood request submitted.', data: { id: r.insertId } });
};

// Hospital can edit only its own request while it is still pending
exports.update = async (req, res) => {
  const row = await loadScoped(req);
  if (row.status !== 'pending') throw new AppError('Only pending requests can be edited.', 409);
  const b = req.body;
  await db.query(
    'UPDATE blood_requests SET blood_group = ?, units_needed = ?, urgency = ?, needed_by = ?, description = ? WHERE id = ?',
    [b.blood_group, b.units_needed, b.urgency, b.needed_by || null, b.description || null, row.id]);
  await log(req, 'request_update', 'blood_request', row.id);
  res.json({ success: true, message: 'Request updated.' });
};

exports.remove = async (req, res) => {
  const row = await loadScoped(req);
  if (isHospitalRole(req.user) && row.status !== 'pending') throw new AppError('Only pending requests can be deleted.', 409);
  await db.query('DELETE FROM blood_requests WHERE id = ?', [row.id]);
  await log(req, 'request_delete', 'blood_request', row.id);
  res.json({ success: true, message: 'Request deleted.' });
};

exports.setStatus = async (req, res) => {
  const row = await loadScoped(req);
  const { status, admin_note } = req.body;
  const flow = req.user.role === 'super_admin' ? ADMIN_FLOW : HOSPITAL_FLOW;
  if (!(flow[row.status] || []).includes(status)) {
    throw new AppError(`You cannot change a request from "${row.status}" to "${status}".`, 409);
  }
  await db.query('UPDATE blood_requests SET status = ?, admin_note = COALESCE(?, admin_note) WHERE id = ?', [status, admin_note || null, row.id]);
  await log(req, 'request_' + status, 'blood_request', row.id);

  const label = status.replace('_', ' ');
  await notify(await Hospital.userIds(row.hospital_id), {
    type: 'request_update', title: 'Blood request update',
    message: `Request #${row.id} (${row.blood_group}) is now ${label}.${admin_note ? ' Note: ' + admin_note : ''}`,
    related_type: 'request', related_id: row.id,
  });

  // When approved: tell available donors of the same blood group in the same region (not deferred ones).
  if (status === 'approved') {
    const [hosp] = await db.query('SELECT region_id FROM hospitals WHERE id = ?', [row.hospital_id]);
    const [donors] = await db.query(
      `SELECT u.id FROM donors d JOIN users u ON u.id = d.user_id
        WHERE d.blood_group = ? AND d.region_id = ? AND d.is_available = 1 AND u.is_active = 1
          AND d.screening_status <> 'deferred' LIMIT 500`, [row.blood_group, hosp[0].region_id]);
    await notify(donors.map((d) => d.id), {
      type: 'blood_request', title: `Blood needed: ${row.blood_group}`,
      message: `${row.hospital_name} (${row.city}) needs ${row.blood_group} blood (${row.urgency} urgency). Open Appointments to book a visit. Final medical screening is done by hospital staff.`,
      related_type: 'request', related_id: row.id,
    });
  }
  res.json({ success: true, message: 'Status updated.' });
};
