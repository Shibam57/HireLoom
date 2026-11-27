const Employee = require('../models/Employee.model');
const Job = require('../models/Job.model');
const V = require('../utils/validation');
const { clearRefreshTokenCookie } = require('../utils/jwt.utils');
exports.getProfile = (req, res) => res.json({ success: true, employee: req.user });
exports.updateProfile = async (req, res, next) => { try {
    const emp = await Employee.findById(req.user._id);
    if (!emp)
        throw V.bad('Not found', 404);
    const b = req.body;
    for (const f of ['fullName', 'currentAddress'])
        if (b[f] !== undefined)
            emp[f] = V.text(b[f], f, { required: f === 'fullName', max: f === 'fullName' ? 100 : 1000 });
    if (b.mobile !== undefined)
        emp.mobile = V.mobile(b.mobile);
    if (b.dateOfBirth !== undefined)
        emp.dateOfBirth = b.dateOfBirth || null;
    for (const f of ['skills', 'interestDomains', 'certifications', 'portfolioLinks'])
        if (b[f] !== undefined)
            emp[f] = V.list(b[f], { lower: f === 'skills' });
    if (b.experience !== undefined)
        emp.experience = V.jsonArray(b.experience, 'experience', ['title', 'company', 'duration', 'description']);
    if (b.education !== undefined)
        emp.education = V.jsonArray(b.education, 'education', ['degree', 'institution', 'year', 'grade']);
    if (req.file)
        emp.profileImage = req.file.path;
    await emp.save();
    res.json({ success: true, employee: emp });
}
catch (e) {
    next(e);
} };
exports.uploadResume = async (req, res, next) => { try {
    if (!req.file)
        throw V.bad('No file');
    const emp = await Employee.findById(req.user._id);
    if (!emp)
        throw V.bad('Not found', 404);
    emp.resume = { url: req.file.path, publicId: req.file.filename, uploadedAt: new Date() };
    await emp.save();
    res.json({ success: true, resume: emp.resume });
}
catch (e) {
    next(e);
} };
exports.saveJob = async (req, res, next) => { try {
    const jobId = V.id(req.params.jobId);
    const emp = await Employee.findById(req.user._id);
    if (!emp)
        throw V.bad('Not found', 404);
    const saved = emp.savedJobs.some(v => String(v) === jobId);
    if (!saved && !await Job.exists({ _id: jobId }))
        throw V.bad('Job not found', 404);
    const updated = await Employee.findByIdAndUpdate(emp._id, saved ? { $pull: { savedJobs: jobId } } : { $addToSet: { savedJobs: jobId } }, { new: true });
    res.json({ success: true, savedJobs: updated.savedJobs });
}
catch (e) {
    next(e);
} };
exports.getSavedJobs = async (req, res, next) => { try {
    const emp = await Employee.findById(req.user._id).populate('savedJobs');
    if (!emp)
        throw V.bad('Not found', 404);
    res.json({ success: true, savedJobs: emp.savedJobs });
}
catch (e) {
    next(e);
} };
exports.changePassword = async (req, res, next) => { try {
    const emp = await Employee.findById(req.user._id).select('+password');
    if (!emp || typeof req.body.currentPassword !== 'string' || !await emp.comparePassword(req.body.currentPassword))
        throw V.bad('Incorrect password');
    emp.password = V.password(req.body.newPassword);
    emp.refreshToken = null;
    await emp.save();
    clearRefreshTokenCookie(res);
    res.json({ success: true, message: 'Password changed' });
}
catch (e) {
    next(e);
} };
exports.deleteAccount = async (req, res, next) => { try {
    await Employee.updateOne({ _id: req.user._id }, { $set: { isActive: false, refreshToken: null } });
    clearRefreshTokenCookie(res);
    res.json({ success: true, message: 'Account deactivated' });
}
catch (e) {
    next(e);
} };
