const express = require('express');
// const Message = require('../controller/messageController');
const sendMessage = require('../controller/messageController');
const { upload } = require('../middleware/uploadMiddleware');
const router = express.Router();
const multer = require('multer');

router.post('/', (req, res, next) => {
    upload.array('attachments', 5)(req, res, (error) => {
        if (error) {
            if (error instanceof multer.MulterError) {
                if (error.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).json({
                        message: 'File exceeds the maximum allowed size of 25 MB.'
                    });
                }

                if (error.code === 'LIMIT_FILE_COUNT') {
                    return res.status(400).json({
                        message: 'You can upload a maximum of 5 attachments.'
                    });
                }

                return res.status(400).json({
                    message: error.message
                });
            }

            return res.status(400).json({
                message: error.message
            });
        }

        next();
    });
}, sendMessage);


module.exports = router;
