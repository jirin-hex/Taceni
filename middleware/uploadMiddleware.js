const multer = require('multer');
const path = require('path');
const crypto = require('crypto')

const storage = multer.diskStorage({
    destination: (req,file,cb) => {
        cb(null,path.join(__dirname, '../uploads'));
    },

    filename: (req,file,cb) => {
        const uniqueName = crypto.randomUUID();
        const extension = path.extname(file.originalname);
        
        cb(null, `${uniqueName}${extension}`);
    }
})

const acceptedMimes = ['image/jpeg','image/png','video/mp4','application/pdf','audio/mpeg','video/quicktime'];
const upload = multer({
    storage: storage,
    limits:{
        fileSize: 25 * 1024 * 1024,
        files: 5
    },
    fileFilter: (req, file, cb) => {
    if (acceptedMimes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Unsupported file type'));
    }
}
});

module.exports = {upload}