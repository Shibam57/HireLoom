const Employer = require('../models/Employer.model');
const Employee = require('../models/Employee.model');
const V = require('../utils/validation');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken, hashToken, setRefreshTokenCookie, clearRefreshTokenCookie } = require('../utils/jwt.utils');
const models = { employer: Employer, employee: Employee };
const issueTokens = async (user, role, res, previous) => {
    const payload = { id: String(user._id), role };
    const accessToken = generateAccessToken(payload), refreshToken = generateRefreshToken(payload);
    const filter = { _id: user._id, isActive: true };
    if (previous !== undefined)
        filter.refreshToken = previous;
    const result = await models[role].updateOne(filter, { $set: { refreshToken: hashToken(refreshToken) } });
    if (!result.matchedCount)
        throw V.bad('Invalid refresh token or inactive account', 401);
    setRefreshTokenCookie(res, refreshToken);
    return accessToken;
};
const register = role => async (req, res, next) => {
    try {
        const b = req.body;
        const fullName = V.text(b.fullName, 'full name', { required: true, max: 100 });
        if (fullName.length < 3)
            throw V.bad('Full name must be at least 3 characters long');
        const email = V.email(b.email), mobile = V.mobile(b.mobile), password = V.password(b.password);
        if ((role === 'employer' || b.confirmPassword !== undefined) && password !== b.confirmPassword)
            throw V.bad('Password and confirm password do not match');
        if (role === 'employer' && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).+$/.test(password))
            throw V.bad('Password must contain uppercase, lowercase, number and special character');
        const Model = models[role];
        if (await Model.exists({ email }))
            throw V.bad('Email already registered', 409);
        const data = { fullName, email, mobile, password };
        if (role === 'employer') {
            const name = V.text(b.companyName, 'company name', { required: true, max: 200 });
            if (name.length < 2)
                throw V.bad('Company name must be at least 2 characters long');
            data.companyNameLower = name.toLowerCase();
            if (await Model.exists({ companyNameLower: data.companyNameLower }))
                throw V.bad('Company already registered', 409);
            data.company = { name, website: V.text(b.companyWebsite, 'website'), description: V.text(b.companyDescription, 'description', { max: 5000 }), location: V.text(b.companyLocation, 'location'), logo: req.file?.path || null };
        }
        else
            Object.assign(data, { currentAddress: V.text(b.currentAddress, 'address'), dateOfBirth: b.dateOfBirth || undefined, skills: V.list(b.skills, { lower: true }), interestDomains: V.list(b.interestDomains) });
        const user = await Model.create(data);
        if (req.file)
            req.file.committed = true;
        const accessToken = await issueTokens(user, role, res);
        res.status(201).json({ success: true, message: role === 'employer' ? 'Registered successfully' : 'Account created', accessToken, user, role });
    }
    catch (e) {
        next(e);
    }
};
const login = role => async (req, res, next) => {
    try {
        const email = V.email(req.body.email);
        const password = req.body.password;
        if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 72)
            throw V.bad('Invalid credentials', 401);
        const user = await models[role].findOne({ email }).select('+password');
        if (!user || !await user.comparePassword(password))
            throw V.bad('Invalid credentials', 401);
        if (!user.isActive)
            throw V.bad('Account deactivated', 403);
        const accessToken = await issueTokens(user, role, res);
        res.json({ success: true, message: 'Login successful', accessToken, user, role });
    }
    catch (e) {
        next(e);
    }
};
exports.registerEmployer = register('employer');
exports.registerEmployee = register('employee');
exports.loginEmployer = login('employer');
exports.loginEmployee = login('employee');
exports.refreshToken = async (req, res, next) => {
    try {
        const token = req.cookies.refreshToken;
        if (!token)
            throw V.bad('No refresh token', 401);
        let decoded;
        try {
            decoded = verifyRefreshToken(token);
        }
        catch {
            throw V.bad('Invalid refresh token', 401);
        }
        const hash = hashToken(token);
        const user = await models[decoded.role].findOne({ _id: decoded.id, isActive: true, refreshToken: hash });
        if (!user)
            throw V.bad('Invalid refresh token', 401);
        const accessToken = await issueTokens(user, decoded.role, res, hash);
        res.json({ success: true, accessToken, role: decoded.role });
    }
    catch (e) {
        next(e);
    }
};
exports.logout = async (req, res, next) => { try {
    await models[req.userRole].updateOne({ _id: req.user._id }, { $set: { refreshToken: null } });
    clearRefreshTokenCookie(res);
    res.json({ success: true, message: 'Logged out' });
}
catch (e) {
    next(e);
} };
exports.getMe = (req, res) => res.json({ success: true, user: req.user, role: req.userRole });
