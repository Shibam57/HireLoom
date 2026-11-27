const { verifyAccessToken } = require('../utils/jwt.utils');
const models = { employer: require('../models/Employer.model'), employee: require('../models/Employee.model') };
exports.authenticate = async (token) => { const decoded = verifyAccessToken(token); const user = await models[decoded.role].findOne({ _id: decoded.id, isActive: true }).lean(); return user ? { user, role: decoded.role, exp: decoded.exp } : null; };
exports.protect = async (req, res, next) => { try {
    const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || '');
    if (!match)
        return res.status(401).json({ success: false, message: 'Not authorized' });
    const auth = await exports.authenticate(match[1]);
    if (!auth)
        return res.status(401).json({ success: false, message: 'User not found' });
    req.user = auth.user;
    req.userRole = auth.role;
    next();
}
catch (e) {
    if (e.name === 'TokenExpiredError')
        return res.status(401).json({ success: false, message: 'Token expired', code: 'TOKEN_EXPIRED' });
    if (e.name === 'JsonWebTokenError' || e.name === 'NotBeforeError')
        return res.status(401).json({ success: false, message: 'Invalid token' });
    next(e);
} };
exports.requireRole = (...roles) => (req, res, next) => roles.includes(req.userRole) ? next() : res.status(403).json({ success: false, message: 'Access denied' });
