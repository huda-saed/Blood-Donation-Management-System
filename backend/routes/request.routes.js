const router = require('express').Router();
const c = require('../controllers/requestController');
const { asyncHandler: ah } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize, requireApprovedHospital, HOSPITAL_ROLES } = require('../middleware/auth');
const R = require('./rules');

const fields = [
  R.bloodGroup(),
  R.body('units_needed').isInt({ min: 1, max: 50 }).withMessage('Units must be between 1 and 50.').toInt(),
  R.body('urgency').isIn(['low', 'medium', 'high', 'critical']).withMessage('Choose urgency.'),
  R.body('needed_by').optional({ values: 'falsy' }).isISO8601({ strict: true }).withMessage('Enter a valid date.'),
  R.text('description', 1000, 'Description'),
];
const both = [...HOSPITAL_ROLES, 'super_admin'];

router.use(authenticate);
router.get('/open', authorize('donor'), ah(c.openForDonor));
router.get('/', authorize(...both), ah(c.list));
router.get('/:id', authorize(...both), [R.id('id', R.param)], validate, ah(c.getOne));
router.post('/', authorize(...HOSPITAL_ROLES), requireApprovedHospital, fields, validate, ah(c.create));
router.put('/:id', authorize(...HOSPITAL_ROLES), requireApprovedHospital, [R.id('id', R.param), ...fields], validate, ah(c.update));
router.delete('/:id', authorize(...both), [R.id('id', R.param)], validate, ah(c.remove));
router.patch('/:id/status', authorize(...both), requireApprovedHospital, [
  R.id('id', R.param),
  R.body('status').isIn(['approved', 'in_progress', 'fulfilled', 'rejected']).withMessage('Invalid status.'),
  R.text('admin_note', 255, 'Note'),
], validate, ah(c.setStatus));

module.exports = router;
