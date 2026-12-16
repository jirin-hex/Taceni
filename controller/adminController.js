
const mongoose = require('mongoose');
const Message = require('../model/messageModel');
const cloudinary = require('../config/cloudinary');

const getOneMessage = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Id is not valid'
            });
        }

        const message = await Message.findById(req.params.id);

        if (!message) {
            return res.status(404).json({
                message: 'Message not found!'
            });
        }

        return res.status(200).json({
            message
        });

    } catch (error) {
        console.error('An error occurred:', error);

        return res.status(500).json({
            message: 'An error occurred. Try again later.'
        });
    }
};


const getAllMessages = async (req, res) => {
    try {
        const messages = await Message.find();

        return res.status(200).json({
            messages,
            count: messages.length
        });

    } catch (error) {
        console.error('An error occurred:', error);

        return res.status(500).json({
            message: 'An error occurred. Try again later.'
        });
    }
};


const deleteMessage = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Id is not valid'
            });
        }


        const messageDelete = await Message.findById(req.params.id);

        if (!messageDelete) {
            return res.status(404).json({
                message: 'Message not found'
            });
        }


        const failedDeletions = [];


        for (const file of messageDelete.media) {
            try {
                const result = await cloudinary.uploader.destroy(
                    file.publicId,
                    {
                        resource_type: file.resourceType
                    }
                );

                if (
                    result.result !== 'ok' &&
                    result.result !== 'not found'
                ) {
                    failedDeletions.push(file.publicId);
                }

            } catch (error) {
                console.error(
                    `Failed to delete Cloudinary asset ${file.publicId}:`,
                    error.message
                );

                failedDeletions.push(file.publicId);
            }
        }

        if (failedDeletions.length > 0) {
            return res.status(502).json({
                message: 'Some attachments could not be deleted. Message was not removed.',
                failedCount: failedDeletions.length
            });
        }

        await Message.findByIdAndDelete(messageDelete._id);

        return res.status(200).json({
            message: 'Message and attachments successfully deleted'
        });

    } catch (error) {
        console.error('An error occurred:', error);

        return res.status(500).json({
            message: 'Unable to delete message. Try again later.'
        });
    }
};


module.exports = {
    getOneMessage,
    getAllMessages,
    deleteMessage
};
