const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const employerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim:true },
    mobile: { type: String, required: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum:["employer"], default: "employer" },
    company: {
      name: { type: String, required: true },
      website: String,
      description: String,
      logo: String,
      location: String,
    },
    companyNameLower: {
      type: String,
      lowercase: true,
      required: true,
      trim: true,
      unique: true,
    },
    profileImage: String,
    refreshToken: { type: String, select: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
employerSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
employerSchema.methods.comparePassword = function (p) {
  return bcrypt.compare(p, this.password);
};
employerSchema.methods.toJSON = function () {
  const o = this.toObject();
  delete o.password;
  delete o.refreshToken;
  return o;
};
module.exports = mongoose.model("Employer", employerSchema);
