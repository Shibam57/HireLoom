const Employer = require('../models/Employer.model');
exports.getProfile = (req, res) => res.json({ success: true, employer: req.user });
exports.updateProfile = async (req, res, next) => {
  try {
    const { fullName, mobile, companyName, companyWebsite, companyDescription, companyLocation } = req.body;
    const emp = await Employer.findById(req.user._id);
    if (fullName) emp.fullName = fullName;
    if (mobile) emp.mobile = mobile;
    if (companyName) emp.company.name = companyName;
    if (companyWebsite) emp.company.website = companyWebsite;
    if (companyDescription) emp.company.description = companyDescription;
    if (companyLocation) emp.company.location = companyLocation;
    if (req.file) emp.profileImage = req.file.path;
    await emp.save({ validateBeforeSave: false });
    res.json({ success: true, employer: emp });
  } catch(err) { next(err); }
};
exports.changePassword = async (req, res, next) => {
  try {
    const emp = await Employer.findById(req.user._id).select('+password');
    if (!(await emp.comparePassword(req.body.currentPassword))) return res.status(400).json({ success: false, message: 'Incorrect password' });
    emp.password = req.body.newPassword;
    await emp.save();
    res.json({ success: true, message: 'Password changed' });
  } catch(err) { next(err); }
};
exports.deleteAccount = async (req, res, next) => {
  try {
    await Employer.findByIdAndUpdate(req.user._id, { isActive: false });
    res.json({ success: true, message: 'Account deactivated' });
  } catch(err) { next(err); }
};
