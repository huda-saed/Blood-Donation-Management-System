const router = require('express').Router();
const c = require('../controllers/hospitalController');
const { asyncHandler: ah } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize, HOSPITAL_ROLES } = require('../middleware/auth');
const R = require('./rules');

router.get('/public', ah(c.publicList)); // no login needed, no private data

router.use(authenticate);
router.get('/', authorize('super_admin'), ah(c.list));

router.get('/me', authorize(...HOSPITAL_ROLES), ah(c.getMine));
router.put('/me', authorize('hospital_admin'), [
  R.body('name').trim().isLength({ min: 3, max: 150 }).withMessage('Hospital name must be 3-150 characters.'),
  R.id('region_id'), R.id('city_id'),
  R.body('address').trim().isLength({ min: 3, max: 255 }).withMessage('Enter the hospital address.'),
  R.phone(), R.body('email').optional({ values: 'falsy' }).trim().toLowerCase().isEmail().withMessage('Hospital email is invalid.'),
], validate, ah(c.updateMine));

router.get('/me/staff', authorize('hospital_admin'), ah(c.listStaff));
router.post('/me/staff', authorize('hospital_admin'),
  [R.name('full_name', 'Staff name'), R.email(), R.phone(), R.password(), R.text('position', 80, 'Position')], validate, ah(c.addStaff));
router.patch('/me/staff/:userId/active', authorize('hospital_admin'),
  [R.id('userId', R.param), R.body('is_active').isBoolean()], validate, ah(c.setStaffActive));

router.patch('/:id/status', authorize('super_admin'),
  [R.id('id', R.param), R.body('status').isIn(['pending', 'approved', 'suspended']).withMessage('Invalid status.')], validate, ah(c.setStatus));

module.exports = router;
