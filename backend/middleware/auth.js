const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');
const User = require('../models/User');

const HOSPITAL_ROLES = ['hospital_admin', 'hospital_staff'];

// Checks the JWT, then loads the CURRENT user from the database
// (so a deactivated user is blocked immediately, even with a valid token).
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ success: false, message: 'Please log in first.' });

    let payload;
    try {
      payload = jwt.verify(token, JWT_SECRET);
    } catch (e) {
      return res.status(401).json({ success: false, message: 'Your session has expired. Please log in again.' });
    }
    const user = await User.loadContext(payload.id);
    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: 'This account is not active.' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Role-based access control
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'You do not have permission for this action.' });
  }
  next();
};

// Hospital users can use hospital features only after the Super Admin approves the hospital.
function requireApprovedHospital(req, res, next) {
  if (HOSPITAL_ROLES.includes(req.user.role) && req.user.hospital_status !== 'approved') {
    return res.status(403).json({
      success: false,
      message: 'Your hospital is not approved yet. Please wait for the Super Administrator.',
    });
  }
  next();
}

module.exports = { authenticate, authorize, requireApprovedHospital, HOSPITAL_ROLES };
