const { Server } = require('socket.io');
const { authenticate } = require('../middlewares/auth.middleware');
let io;
exports.initSocket = server => { io = new Server(server, { cors: { origin: (process.env.CLIENT_URL || 'http://localhost:3000').split(',').map(s => s.trim()), credentials: true } }); io.use(async (socket, next) => { try {
    const token = socket.handshake.auth?.token || socket.handshake.auth?.accessToken || socket.handshake.headers.authorization?.replace(/^Bearer /i, '');
    const auth = await authenticate(token);
    if (!auth)
        return next(new Error('Not authorized'));
    socket.data.auth = auth;
    next();
}
catch {
    next(new Error('Not authorized'));
} }); io.on('connection', socket => { const { user, role, exp } = socket.data.auth; socket.join(`user:${role}:${user._id}`); socket.join(`role:${role}`); socket.on('join', () => { }); const timer = setTimeout(() => socket.disconnect(true), Math.min(2147483647, Math.max(0, exp * 1000 - Date.now()))); socket.on('disconnect', () => clearTimeout(timer)); }); return io; };
exports.emitToUser = (id, event, data, role) => { if (io && role)
    io.to(`user:${role}:${id}`).emit(event, data); };
exports.getIO = () => io;
