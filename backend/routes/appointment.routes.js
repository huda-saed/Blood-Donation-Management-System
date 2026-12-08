const router = require('express').Router();
const c = require('../controllers/appointmentController');
const { asyncHandler: ah } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize, requireApprovedHospital, HOSPITAL_ROLES } = require('../middleware/auth');
const R = require('./rules');

const isDonor = (v, { req }) => req.user.role === 'donor';
const notDonor = (v, { req }) => req.user.role !== 'donor';

router.use(authenticate);
router.get('/', ah(c.list));
router.post('/', authorize('donor', ...HOSPITAL_ROLES), requireApprovedHospital, [
  R.body('scheduled_at').isString().notEmpty().withMessage('Choose date and time.'),
  R.body('hospital_id').if(isDonor).isInt({ min: 1 }).withMessage('Choose a hospital.').toInt(),
  R.body('donor_id').if(notDonor).isInt({ min: 1 }).withMessage('Donor is required.').toInt(),
  R.body('request_id').optional({ values: 'falsy' }).isInt({ min: 1 }).toInt(),
  R.text('note', 255, 'Note'),
], validate, ah(c.create));

router.patch('/:id', authorize('donor', ...HOSPITAL_ROLES), requireApprovedHospital, [
  R.id('id', R.param),
  R.body('action').isIn(['confirm', 'reschedule', 'cancel', 'complete']).withMessage('Invalid action.'),
  R.body('scheduled_at').if(R.body('action').equals('reschedule')).isString().notEmpty().withMessage('Choose the new date and time.'),
  R.body('screening_status').optional({ values: 'falsy' }).isIn(['cleared', 'deferred']).withMessage('Invalid screening result.'),
  R.body('units').optional({ values: 'falsy' }).isInt({ min: 1, max: 5 }).toInt(),
  R.text('notes', 255, 'Notes'),
], validate, ah(c.act));

module.exports = router;
