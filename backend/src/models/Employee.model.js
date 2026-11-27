const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const employeeSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim:true },
    mobile: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false, minlength: 6 },
    role: { type: String, enum:["employee"], default: "employee" },
    currentAddress: String,
    dateOfBirth: Date,
    profileImage: String,
    skills: [String],
    experience: [
      { title: String, company: String, duration: String, description: String },
    ],
    education: [
      { degree: String, institution: String, year: String, grade: String },
    ],
    certifications: [String],
    portfolioLinks: [String],
    interestDomains: [String],
    resume: { url: String, publicId: String, uploadedAt: Date },
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],
    refreshToken: { type: String, select: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
employeeSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
employeeSchema.methods.comparePassword = function (p) {
  return bcrypt.compare(p, this.password);
};
employeeSchema.methods.toJSON = function () {
  const o = this.toObject();
  delete o.password;
  delete o.refreshToken;
  return o;
};
module.exports = mongoose.model("Employee", employeeSchema);
