const router = require('express').Router();

router.get('/health', (req, res) => res.json({ success: true, status: 'ok' }));
router.use('/auth', require('./auth.routes'));
router.use('/meta', require('./meta.routes'));
router.use('/donors', require('./donor.routes'));
router.use('/hospitals', require('./hospital.routes'));
router.use('/requests', require('./request.routes'));
router.use('/appointments', require('./appointment.routes'));
router.use('/donations', require('./donation.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/', require('./report.routes')); // /dashboard, /reports/*, /activity

module.exports = router;
