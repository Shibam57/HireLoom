const { Server } = require('socket.io');
let io;
const connectedUsers = new Map();

exports.initSocket = (server) => {
  io = new Server(server, { cors: { origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true } });
  io.on('connection', (socket) => {
    socket.on('join', ({ userId, role }) => {
      connectedUsers.set(userId, socket.id);
      socket.join('user:' + userId);
      socket.join('role:' + role);
    });
    socket.on('disconnect', () => {
      for (const [uid, sid] of connectedUsers.entries()) {
        if (sid === socket.id) { connectedUsers.delete(uid); break; }
      }
    });
  });
  return io;
};

exports.emitToUser = (userId, event, data) => { if (io) io.to('user:' + userId).emit(event, data); };
exports.getIO = () => io;
