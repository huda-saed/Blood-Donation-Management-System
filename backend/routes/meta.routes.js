const router = require('express').Router();
const { asyncHandler: ah } = require('../middleware/errorHandler');
router.get('/regions', ah(require('../controllers/metaController').regions));
module.exports = router;
