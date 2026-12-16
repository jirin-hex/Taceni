const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
    url:{
        type: String,
        required: true
    },
    publicId: {
        type: String,
        required: true
    },
    resourceType: {
        type: String,
        required: true
    },
    format:{
        type: String,
        required: true
    },
    originalName: {
        type:String,
        required: true
    },
    size: {
        type: Number,
        required: true
    }

});


const messageModel = new mongoose.Schema({
    content: {
        type: String,
        required: false
    },
    media: {
        type: [attachmentSchema],
        required: false
    },
    isRead: {
        type: Boolean,
        default: false
    }
},{
    timestamps: true
});

const Message = mongoose.model('Message',messageModel);
module.exports = Message;