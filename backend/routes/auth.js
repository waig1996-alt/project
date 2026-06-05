const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

/* V04: CWE-307 - Отсутствие rate limiting */
router.post('/login', authController.login);
router.post('/register', authController.register);

module.exports = router;
