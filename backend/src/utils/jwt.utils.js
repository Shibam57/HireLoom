const jwt = require('jsonwebtoken');
const { randomUUID, createHash } = require('node:crypto');
const sign = (payload, secret, expiresIn, type) => jwt.sign({ ...payload, type }, secret, { algorithm: 'HS256', expiresIn, jwtid: randomUUID() });
const verify = (token, secret, type) => { const p = jwt.verify(token, secret, { algorithms: ['HS256'] }); if (p.type !== type || !['employee', 'employer'].includes(p.role) || typeof p.id !== 'string' || !/^[a-f\d]{24}$/i.test(p.id))
    throw new jwt.JsonWebTokenError('Invalid token claims'); return p; };
exports.generateAccessToken = payload => sign(payload, process.env.JWT_SECRET, process.env.JWT_EXPIRES_IN || '15m', 'access');
exports.generateRefreshToken = payload => sign(payload, process.env.JWT_REFRESH_SECRET, process.env.JWT_REFRESH_EXPIRES_IN || '7d', 'refresh');
exports.verifyAccessToken = token => verify(token, process.env.JWT_SECRET, 'access');
exports.verifyRefreshToken = token => verify(token, process.env.JWT_REFRESH_SECRET, 'refresh');
exports.hashToken = token => createHash('sha256').update(token).digest('hex');
const options = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.COOKIE_SAME_SITE || 'lax', path: '/api/auth' });
exports.setRefreshTokenCookie = (res, token) => { res.clearCookie('refreshToken', { ...options(), path: '/' }); res.cookie('refreshToken', token, { ...options(), maxAge: Math.max(0, jwt.decode(token).exp * 1000 - Date.now()) }); };
exports.clearRefreshTokenCookie = res => { res.clearCookie('refreshToken', options()); res.clearCookie('refreshToken', { ...options(), path: '/' }); };
