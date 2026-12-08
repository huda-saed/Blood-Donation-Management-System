const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const { asyncHandler: ah } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const R = require('./rules');

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again in 15 minutes.' } });
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many registrations from this address. Try again later.' } });

router.post('/register/donor', registerLimiter,
  [R.name('full_name', 'Full name'), R.email(), R.phone(), R.password(), R.bloodGroup(), ...R.donorFields], validate, ah(c.registerDonor));

router.post('/register/hospital', registerLimiter, [
  R.body('hospital_name').trim().isLength({ min: 3, max: 150 }).withMessage('Hospital name must be 3-150 characters.'),
  R.body('license_number').optional({ values: 'falsy' }).trim().isLength({ max: 60 }),
  R.id('region_id'), R.id('city_id'),
  R.body('address').trim().isLength({ min: 3, max: 255 }).withMessage('Enter the hospital address.'),
  R.phone('hospital_phone'),
  R.body('hospital_email').optional({ values: 'falsy' }).trim().toLowerCase().isEmail().withMessage('Hospital email is invalid.'),
  R.name('full_name', 'Administrator name'), R.email(), R.phone(), R.password(),
], validate, ah(c.registerHospital));

router.post('/login', loginLimiter, [R.email(), R.body('password').isString().notEmpty().withMessage('Enter your password.')], validate, ah(c.login));
router.get('/me', authenticate, ah(c.me));
router.post('/logout', authenticate, ah(c.logout));
router.post('/change-password', authenticate,
  [R.body('current_password').isString().notEmpty().withMessage('Enter your current password.'), R.password('new_password')], validate, ah(c.changePassword));
router.put('/profile', authenticate, [R.name('full_name', 'Full name'), R.phone()], validate, ah(c.updateProfile));
router.patch('/language', authenticate, [R.body('lang').isIn(['en', 'so'])], validate, ah(c.setLanguage));

module.exports = router;
