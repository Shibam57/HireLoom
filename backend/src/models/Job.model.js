const mongoose = require("mongoose");
const jobSchema = new mongoose.Schema(
  {
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employer",
      required: true,
    },
    companyName: { type: String, required: true },
    title: { type: String, required: true },
    employmentType: {
      type: String,
      enum: ["Full-time", "Part-time", "Contract", "Internship", "Freelance"],
      required: true,
    },
    experienceRequired: String,
    salaryRange: {
      min: Number,
      max: Number,
      currency: { type: String, default: "USD" },
    },
    skills: [String],
    description: { type: String, required: true },
    responsibilities: [String],
    qualifications: [String],
    location: { type: String, required: true },
    workMode: {
      type: String,
      enum: ["Remote", "Hybrid", "Onsite"],
      required: true,
    },
    deadline: Date,
    status: { type: String, enum: ["Active", "Closed"], default: "Active" },
    applicantCount: { type: Number, default: 0 },
    embedding: { type: [Number], select: false },
  },
  { timestamps: true },
);
jobSchema.index({ title: "text", description: "text", skills: "text" });
jobSchema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.model("Job", jobSchema);
