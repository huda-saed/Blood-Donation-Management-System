const router = require('express').Router();
const { asyncHandler: ah } = require('../middleware/errorHandler');
const { authenticate, authorize, HOSPITAL_ROLES } = require('../middleware/auth');
const validate = require('../middleware/validate');
const R = require('./rules');
const reports = require('../controllers/reportController');
const dashboard = require('../controllers/dashboardController');
const activity = require('../controllers/activityController');

router.get('/dashboard', authenticate, ah(dashboard.get));
router.get('/reports/summary', authenticate, authorize('super_admin', ...HOSPITAL_ROLES), ah(reports.summary));
router.get('/reports/export/:report', authenticate, authorize('super_admin', ...HOSPITAL_ROLES),
  [R.param('report').isIn(['donations', 'requests', 'hospitals', 'donors'])], validate, ah(reports.export));
router.get('/activity', authenticate, authorize('super_admin'), ah(activity.list));

module.exports = router;
