const Employer = require('../models/Employer.model');
const Job = require('../models/Job.model');
const V = require('../utils/validation');
const { clearRefreshTokenCookie } = require('../utils/jwt.utils');
exports.getProfile = (req, res) => res.json({ success: true, employer: req.user });
exports.updateProfile = async (req, res, next) => { try {
    const b = req.body;
    const emp = await Employer.findById(req.user._id);
    if (!emp)
        throw V.bad('Not found', 404);
    if (b.fullName !== undefined)
        emp.fullName = V.text(b.fullName, 'full name', { required: true, max: 100 });
    if (b.mobile !== undefined)
        emp.mobile = V.mobile(b.mobile);
    if (b.companyName !== undefined) {
        const name = V.text(b.companyName, 'company name', { required: true, max: 200 });
        if (name.length < 2)
            throw V.bad('Company name must be at least 2 characters long');
        emp.company.name = name;
        emp.companyNameLower = name.toLowerCase();
    }
    for (const [field, key] of Object.entries({ companyWebsite: 'website', companyDescription: 'description', companyLocation: 'location' }))
        if (b[field] !== undefined)
            emp.company[key] = V.text(b[field], field, { max: 5000 });
    if (req.file)
        emp.profileImage = req.file.path;
    await emp.save();
    if (req.file)
        req.file.committed = true;
    if (b.companyName !== undefined)
        await Job.updateMany({ employer: emp._id }, { $set: { companyName: emp.company.name } });
    res.json({ success: true, employer: emp });
}
catch (e) {
    next(e);
} };
exports.changePassword = async (req, res, next) => { try {
    const emp = await Employer.findById(req.user._id).select('+password');
    if (!emp || typeof req.body.currentPassword !== 'string' || !await emp.comparePassword(req.body.currentPassword))
        throw V.bad('Incorrect password');
    const password = V.password(req.body.newPassword);
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).+$/.test(password))
        throw V.bad('Password must contain uppercase, lowercase, number and special character');
    emp.password = password;
    emp.refreshToken = null;
    await emp.save();
    clearRefreshTokenCookie(res);
    res.json({ success: true, message: 'Password changed' });
}
catch (e) {
    next(e);
} };
exports.deleteAccount = async (req, res, next) => { try {
    await Employer.updateOne({ _id: req.user._id }, { $set: { isActive: false, refreshToken: null } });
    await Job.updateMany({ employer: req.user._id }, { $set: { status: 'Closed' } });
    clearRefreshTokenCookie(res);
    res.json({ success: true, message: 'Account deactivated' });
}
catch (e) {
    next(e);
} };
