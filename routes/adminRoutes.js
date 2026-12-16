const express = require('express');

const {getOneMessage,getAllMessages,deleteMessage} = require('../controller/adminController');
const {protect} = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect)
router.get('/',getAllMessages);
router.get('/:id',getOneMessage);
router.delete('/:id',deleteMessage);

module.exports = router;