
const cloudinary = require('../config/cloudinary');

const uploadToCloudinary = async (file) => {
    let resourceType;

    if (file.mimetype.startsWith('image/')) {
        resourceType = 'image';
    } else if (file.mimetype.startsWith('video/') || file.mimetype.startsWith('audio/')) {
        resourceType = 'video';
    } else if (file.mimetype === 'application/pdf') {
        resourceType = 'raw';
    } else {
        throw new Error('Unsupported file type');
    }

    const result = await cloudinary.uploader.upload(file.path, {
        resource_type: resourceType,
        folder: 'taceni'
    });

    return result;
};

module.exports = uploadToCloudinary;
