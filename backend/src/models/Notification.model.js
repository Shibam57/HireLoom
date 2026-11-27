const mongoose = require("mongoose");
const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "recipientModel",
    },
    recipientModel: {
      type: String,
      required: true,
      enum: ["Employer", "Employee"],
    },
    type: {
      type: String,
      enum: [
        "NEW_APPLICATION",
        "STATUS_CHANGED",
        "JOB_MATCH",
        "SHORTLISTED",
        "HIRED",
        "REJECTED",
        "NEW_JOB_POSTED",
      ],
      required: true,
    },
    title: { 
      type: String, 
      required: true 
    },
    message: { 
      type: String, 
      required: true 
    },
    data: mongoose.Schema.Types.Mixed,
    isRead: { 
      type: Boolean, 
      default: false 
    },
    link: String,
  },
  { timestamps: true },
);
notificationSchema.index({ recipient: 1, recipientModel:1, isRead: 1, createdAt: -1 });
module.exports = mongoose.model("Notification", notificationSchema);
