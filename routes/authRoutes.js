const express = require('express');
const {loginAdmin,logoutAdmin} = require('../controller/authController');

const router = express.Router();

router.post('/login',loginAdmin);
router.post('/logout',logoutAdmin);

module.exports = router;