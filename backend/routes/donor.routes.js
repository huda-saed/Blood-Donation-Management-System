const router = require('express').Router();
const c = require('../controllers/donorController');
const { asyncHandler: ah } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize, requireApprovedHospital, HOSPITAL_ROLES } = require('../middleware/auth');
const R = require('./rules');

router.use(authenticate);

router.get('/me', authorize('donor'), ah(c.getMe));
router.put('/me', authorize('donor'),
  [R.name('full_name', 'Full name'), R.phone(), ...R.donorFields, R.body('is_available').isBoolean().withMessage('Availability is invalid.')], validate, ah(c.updateMe));

router.get('/', authorize('super_admin'), ah(c.list));
router.patch('/:id/active', authorize('super_admin'), [R.id('id', R.param), R.body('is_active').isBoolean()], validate, ah(c.setActive));

router.get('/search', authorize(...HOSPITAL_ROLES), requireApprovedHospital, ah(c.search));
router.post('/:id/invite', authorize(...HOSPITAL_ROLES), requireApprovedHospital,
  [R.id('id', R.param), R.body('request_id').optional({ values: 'falsy' }).isInt({ min: 1 }).toInt()], validate, ah(c.invite));

module.exports = router;
