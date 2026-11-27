const mongoose = require("mongoose");
const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employer",
      required: true,
    },
    applicantDetails: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      mobile: String,
      currentAddress: String,
      dateOfBirth: Date,
    },
    resume: { url: { type: String, required: true }, publicId: String },
    status: {
      type: String,
      enum: ["Pending", "Shortlisted", "Hired", "Rejected"],
      default: "Pending",
    },
    analysisSource: {type:String,enum:['resumeText','profile'],default:'profile'},
    analysisStatus: {type:String,enum:['pending','completed','failed'],default:'pending'},
    atsScore: { type: Number, default: 0 },
    semanticScore: { type: Number, default: 0 },
    skillsMatchScore: { type: Number, default: 0 },
    experienceMatchScore: { type: Number, default: 0 },
    analysisResult: {
      extractedSkills: [String],
      extractedExperience: String,
      extractedEducation: String,
      missingSkills: [String],
      recommendations: String,
      keywords: [String],
    },
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        note: String,
      },
    ],
  },
  { timestamps: true },
);
applicationSchema.index({ job: 1, employee: 1 }, { unique: true });
applicationSchema.index({ employer: 1, status: 1 });
module.exports = mongoose.model("Application", applicationSchema);
