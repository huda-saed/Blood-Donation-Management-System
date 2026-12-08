const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const cfg = require('../config/env');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');
const { logFor } = require('../services/activityService');
const { notify } = require('../services/notificationService');
const { checkLocation } = require('./helpers');

const signToken = (u) => jwt.sign({ id: u.id, role: u.role }, cfg.JWT_SECRET, { expiresIn: cfg.JWT_EXPIRES_IN });
// Used to waste the same time when the email does not exist (prevents guessing which emails exist)
const DUMMY_HASH = '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW';

async function session(userId) {
  const user = await User.loadContext(userId);
  return { token: signToken(user), user };
}

exports.registerDonor = async (req, res) => {
  const b = req.body;
  await checkLocation(b.region_id, b.city_id);
  if (await User.findByEmail(b.email)) throw new AppError('This email is already registered.', 409);
  const hash = await bcrypt.hash(b.password, cfg.BCRYPT_ROUNDS);

  const userId = await db.withTransaction(async (conn) => {
    const id = await User.create(conn, { full_name: b.full_name, email: b.email, phone: b.phone, password_hash: hash, role: 'donor' });
    await conn.query(
      'INSERT INTO donors (user_id, gender, age, blood_group, region_id, city_id) VALUES (?, ?, ?, ?, ?, ?)',
      [id, b.gender, b.age, b.blood_group, b.region_id, b.city_id]
    );
    return id;
  });
  await logFor(userId, req, 'register_donor', 'user', userId);
  res.status(201).json({ success: true, message: 'Registration successful.', data: await session(userId) });
};

exports.registerHospital = async (req, res) => {
  const b = req.body;
  await checkLocation(b.region_id, b.city_id);
  if (await User.findByEmail(b.email)) throw new AppError('This email is already registered.', 409);
  const hash = await bcrypt.hash(b.password, cfg.BCRYPT_ROUNDS);

  const { userId, hospitalId } = await db.withTransaction(async (conn) => {
    const [h] = await conn.query(
      `INSERT INTO hospitals (name, license_number, region_id, city_id, address, phone, email, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [b.hospital_name, b.license_number || null, b.region_id, b.city_id, b.address, b.hospital_phone, b.hospital_email || null]
    );
    const id = await User.create(conn, { full_name: b.full_name, email: b.email, phone: b.phone, password_hash: hash, role: 'hospital_admin' });
    await conn.query('INSERT INTO hospital_staff (user_id, hospital_id, position) VALUES (?, ?, ?)', [id, h.insertId, 'Hospital Administrator']);
    return { userId: id, hospitalId: h.insertId };
  });
  await logFor(userId, req, 'register_hospital', 'hospital', hospitalId, b.hospital_name);
  await notify(await User.superAdminIds(), {
    type: 'hospital_new', title: 'New hospital registration',
    message: `${b.hospital_name} registered and is waiting for approval.`, related_type: 'hospital', related_id: hospitalId,
  });
  res.status(201).json({ success: true, message: 'Hospital registered. Please wait for approval.', data: await session(userId) });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const row = await User.findByEmail(email);
  const ok = await bcrypt.compare(password, row ? row.password_hash : DUMMY_HASH);
  if (!row || !ok) throw new AppError('Invalid email or password.', 401);
  if (!row.is_active) throw new AppError('This account has been deactivated. Contact the administrator.', 403);

  await db.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [row.id]);
  await logFor(row.id, req, 'login', 'user', row.id);
  res.json({ success: true, message: 'Login successful.', data: await session(row.id) });
};

exports.me = async (req, res) => {
  res.json({ success: true, data: req.user });
};

exports.logout = async (req, res) => {
  // JWTs are stateless: the browser deletes the token. We only record the event.
  await logFor(req.user.id, req, 'logout', 'user', req.user.id);
  res.json({ success: true, message: 'Logged out.' });
};

exports.changePassword = async (req, res) => {
  const row = await User.findByEmail(req.user.email);
  if (!(await bcrypt.compare(req.body.current_password, row.password_hash))) {
    throw new AppError('Current password is incorrect.', 400);
  }
  const hash = await bcrypt.hash(req.body.new_password, cfg.BCRYPT_ROUNDS);
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  await logFor(req.user.id, req, 'password_change', 'user', req.user.id);
  res.json({ success: true, message: 'Password changed.' });
};

exports.setLanguage = async (req, res) => {
  await db.query('UPDATE users SET preferred_lang = ? WHERE id = ?', [req.body.lang, req.user.id]);
  res.json({ success: true });
};

exports.updateProfile = async (req, res) => {
  await db.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [req.body.full_name, req.body.phone, req.user.id]);
  await logFor(req.user.id, req, 'profile_update', 'user', req.user.id);
  res.json({ success: true, message: 'Profile updated.', data: await User.loadContext(req.user.id) });
};
