require('dotenv').config();
const express = require('express'), http = require('http'), cors = require('cors'), helmet = require('helmet'), morgan = require('morgan'), cookieParser = require('cookie-parser'), mongoSanitize = require('express-mongo-sanitize'), rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { initSocket } = require('./sockets/socket');
const errorHandler = require('./middlewares/errorHandler');
const app = express();
const server = http.createServer(app);
const origins = (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map(s => s.trim()).filter(Boolean);
const validateConfig = () => { for (const key of ['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'])
    if (!process.env[key])
        throw new Error(`${key} is required`); if (process.env.JWT_SECRET.length < 32 || process.env.JWT_REFRESH_SECRET.length < 32 || process.env.JWT_SECRET === process.env.JWT_REFRESH_SECRET)
    throw new Error('JWT secrets must be different and at least 32 characters long'); if (!['lax', 'strict', 'none'].includes(process.env.COOKIE_SAME_SITE || 'lax'))
    throw new Error('Invalid COOKIE_SAME_SITE'); if (process.env.COOKIE_SAME_SITE === 'none' && process.env.NODE_ENV !== 'production')
    throw new Error('SameSite=None requires secure production HTTPS'); if (!Number.isInteger(Number(process.env.PORT || 5000)) || Number(process.env.PORT || 5000) < 1 || Number(process.env.PORT || 5000) > 65535)
    throw new Error('Invalid PORT'); };
if (process.env.TRUST_PROXY)
    app.set('trust proxy', Number(process.env.TRUST_PROXY));
app.disable('x-powered-by');
app.set('query parser', 'simple');
app.use(helmet());
app.use(cors({ origin: (origin, cb) => cb(null, !origin || origins.includes(origin)), credentials: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 200, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many requests; try again later' } }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use((req, res, next) => { if (req.body === undefined)
    req.body = {}; if (req.body === null || typeof req.body !== 'object' || Array.isArray(req.body))
    return res.status(400).json({ success: false, message: 'Invalid request body' }); next(); });
if (process.env.NODE_ENV === 'development')
    app.use(morgan('dev'));
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many authentication attempts' } });
app.use('/api/auth', (req, res, next) => { const origin = req.get('origin'); if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && !origins.includes(origin))
    return res.status(403).json({ success: false, message: 'Origin not allowed' }); next(); });
app.use('/api/resume/analyze', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many analysis requests' } }));
app.use(['/api/auth/employer/login', '/api/auth/employee/login', '/api/auth/employer/register', '/api/auth/employee/register'], authLimit);
for (const name of ['auth', 'employer', 'employee', 'job', 'application', 'notification', 'resume']) {
    const path = { job: 'jobs', application: 'applications', notification: 'notifications' }[name] || name;
    app.use(`/api/${path}`, require(`./routes/${name}.routes`));
}
app.get('/api/health', (req, res) => { const ready = mongoose.connection.readyState === 1; res.status(ready ? 200 : 503).json({ success: ready, message: ready ? 'Running' : 'Database unavailable' }); });
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);
const start = async () => { validateConfig(); await connectDB(); await Promise.all(['Employer', 'Employee', 'Job', 'Application', 'Notification'].map(name => require(`./models/${name}.model`).init())); const io = initSocket(server); const port = Number(process.env.PORT || 5000); await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, resolve); }); console.log(`Server running on http://localhost:${port}`); const shutdown = () => { io.close(() => mongoose.disconnect().finally(() => process.exit(0))); setTimeout(() => process.exit(1), 10000).unref(); }; process.once('SIGTERM', shutdown); process.once('SIGINT', shutdown); return server; };
if (require.main === module)
    start().catch(async (e) => { console.error('Startup failed:', e.name, e.code || '', e.message?.startsWith('JWT') || e.message?.startsWith('MONGO_URI') ? e.message : 'Check configuration, database connectivity and indexes.'); await mongoose.disconnect().catch(() => { }); process.exit(1); });
module.exports = { app, server, start, validateConfig };
