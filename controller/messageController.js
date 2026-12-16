// const express = require('express');
// const Message = require('../model/messageModel');
// const uploadToCloudinary = require('../services/cloudinaryServices');

// const sendMessage = async (req,res) =>{
//     const uploadedAssets = [];
//     try{
//         const {content,media} = req.body
//         if(!content && !media?.length){
//             return res.status(400).json({
//                 message: 'Missing Field(s)'
//             })
//         }
//         const message = await Message.create({
//             content,
//             media
//         })
//         return res.status(201).json({
//             message: 'message sent successfully',
//             data:{
//                 content: message.content,
//                 media: message.media,
//                 createdAt: message.createdAt
//             }
//         })

//     }
//     catch(error){
//         console.error(error)
//        return res.status(500).json({
//             message: 'Unable to send message,Try again Later',
            
//         });
//     }
// }

// module.exports = sendMessage;


const Message = require('../model/messageModel');
const uploadToCloudinary = require('../services/cloudinaryServices');
const cloudinary = require('../config/cloudinary');
const fs = require('fs');

const sendMessage = async (req, res) => {
    const uploadedAssets = [];

    try {
        const { content } = req.body;
        const files = req.files || [];

        if ((!content || !content.trim()) && files.length === 0) {
            return res.status(400).json({
                message: 'A message or attachment is required'
            });
        }

        const media = [];

        for (const file of files) {
            const result = await uploadToCloudinary(file);

            uploadedAssets.push({
                publicId: result.public_id,
                resourceType: result.resource_type
            });

            media.push({
                url: result.secure_url,
                publicId: result.public_id,
                resourceType: result.resource_type,
                format: result.format,
                originalName: file.originalname,
                size: result.bytes
            });
        }

        const message = await Message.create({
            content: content?.trim() || '',
            media
        });

        return res.status(201).json({
            message: 'Message sent successfully',
            data: {
                content: message.content,
                media: message.media,
                createdAt: message.createdAt
            }
        });

    } catch (error) {
        console.error(error);

        for (const asset of uploadedAssets) {
            try {
                await cloudinary.uploader.destroy(asset.publicId, {
                    resource_type: asset.resourceType
                });
            } catch (cleanupError) {
                console.error('Cloudinary cleanup failed:', cleanupError.message);
            }
        }

        return res.status(500).json({
            message: 'Unable to send message. Try again later.'
        });
    }
    finally {
    const files = req.files || [];

    for (const file of files) {
        try {
            await fs.promises.unlink(file.path);
        } catch (error) {
            console.error('Temporary file cleanup failed:', error.message);
        }
    }
}
};

module.exports = sendMessage;
