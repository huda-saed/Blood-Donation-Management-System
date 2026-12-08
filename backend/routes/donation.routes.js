const router = require('express').Router();
const c = require('../controllers/donationController');
const { asyncHandler: ah } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize, requireApprovedHospital, HOSPITAL_ROLES } = require('../middleware/auth');
const R = require('./rules');

router.use(authenticate);
router.get('/', ah(c.list));
router.post('/', authorize(...HOSPITAL_ROLES), requireApprovedHospital, [
  R.id('donor_id'),
  R.body('donation_date').isISO8601({ strict: true }).withMessage('Enter a valid date.')
    .custom((v) => new Date(v) <= new Date()).withMessage('The donation date cannot be in the future.'),
  R.body('units').isInt({ min: 1, max: 5 }).withMessage('Units must be 1-5.').toInt(),
  R.body('request_id').optional({ values: 'falsy' }).isInt({ min: 1 }).toInt(),
  R.text('notes', 255, 'Notes'),
], validate, ah(c.create));

module.exports = router;
