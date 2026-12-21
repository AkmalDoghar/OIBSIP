const mongoose = require('mongoose');
const { Schema } = mongoose;

const contactMessageSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 140 },
    subject: { type: String, trim: true, default: 'General Inquiry', maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    status: { type: String, enum: ['Unread', 'Replied', 'Resolved'], default: 'Unread' },
    adminNote: { type: String, trim: true, default: '', maxlength: 400 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
