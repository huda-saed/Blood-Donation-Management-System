const router = require('express').Router();
const c = require('../controllers/notificationController');
const { asyncHandler: ah } = require('../middleware/errorHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const R = require('./rules');

router.use(authenticate);
router.get('/', ah(c.list));
router.get('/unread-count', ah(c.unreadCount));
router.patch('/read-all', ah(c.markAllRead));
router.patch('/:id/read', [R.id('id', R.param)], validate, ah(c.markRead));
router.delete('/:id', [R.id('id', R.param)], validate, ah(c.remove));

module.exports = router;
