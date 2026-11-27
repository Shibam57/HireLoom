const Employee = require("../models/Employee.model");
exports.getProfile = (req, res) =>
  res.json({ success: true, employee: req.user });
exports.updateProfile = async (req, res, next) => {
  try {
    const emp = await Employee.findById(req.user._id);
    const fields = ["fullName", "mobile", "currentAddress", "dateOfBirth"];
    fields.forEach((f) => {
      if (req.body[f]) emp[f] = req.body[f];
    });
    if (req.body.skills)
      emp.skills = Array.isArray(req.body.skills)
        ? req.body.skills
        : req.body.skills.split(",").map((s) => s.trim());
    if (req.body.interestDomains)
      emp.interestDomains = Array.isArray(req.body.interestDomains)
        ? req.body.interestDomains
        : req.body.interestDomains.split(",").map((s) => s.trim());
    if (req.body.experience)
      emp.experience =
        typeof req.body.experience === "string"
          ? JSON.parse(req.body.experience)
          : req.body.experience;
    if (req.body.education)
      emp.education =
        typeof req.body.education === "string"
          ? JSON.parse(req.body.education)
          : req.body.education;
    if (req.file) emp.profileImage = req.file.path;
    await emp.save({ validateBeforeSave: false });
    res.json({ success: true, employee: emp });
  } catch (err) {
    next(err);
  }
};

exports.uploadResume = async (req, res, next) => {
  try {
    if (!req.file)
      return res.status(400).json({ success: false, message: "No file" });
    const emp = await Employee.findById(req.user._id);
    emp.resume = {
      url: req.file.path,
      publicId: req.file.filename,
      uploadedAt: new Date(),
    };
    await emp.save({ validateBeforeSave: false });
    res.json({ success: true, resume: emp.resume });
  } catch (err) {
    next(err);
  }
};

exports.saveJob = async (req, res, next) => {
  try {
    const emp = await Employee.findById(req.user._id);
    const idx = emp.savedJobs.indexOf(req.params.jobId);
    if (idx === -1) emp.savedJobs.push(req.params.jobId);
    else emp.savedJobs.splice(idx, 1);
    await emp.save({ validateBeforeSave: false });
    res.json({ success: true, savedJobs: emp.savedJobs });
  } catch (err) {
    next(err);
  }
};
exports.getSavedJobs = async (req, res, next) => {
  try {
    const emp = await Employee.findById(req.user._id).populate("savedJobs");
    res.json({ success: true, savedJobs: emp.savedJobs });
  } catch (err) {
    next(err);
  }
};
exports.changePassword = async (req, res, next) => {
  try {
    const emp = await Employee.findById(req.user._id).select("+password");
    if (!(await emp.comparePassword(req.body.currentPassword)))
      return res
        .status(400)
        .json({ success: false, message: "Incorrect password" });
    emp.password = req.body.newPassword;
    await emp.save();
    res.json({ success: true, message: "Password changed" });
  } catch (err) {
    next(err);
  }
};
exports.deleteAccount = async (req, res, next) => {
  try {
    await Employee.findByIdAndUpdate(req.user._id, { isActive: false });
    res.json({ success: true, message: "Account deactivated" });
  } catch (err) {
    next(err);
  }
};
