const express = require('express');
const router = express.Router();

router.use('/auth', require('./v1/auth'));
router.use('/tasks', require('./v1/tasks'));

module.exports = router;
