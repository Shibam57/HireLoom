// import { io } from "socket.io-client";
// let socket = null;
// export const connectSocket = (userId, role) => {
//   // if (socket?.connected) return socket;
//   if (socket && !socket.connected) {
//     socket.connect();
//     return socket;
//   }
//   socket = io(process.env.REACT_APP_SOCKET_URL || "http://localhost:5000", {
//     withCredentials: true,
//     reconnection: true,
//     reconnectionAttempts: 5,
//     reconnectionDelay: 1000,
//   });
//   socket.on("connect", () => socket.emit("join", { userId, role }));
//   return socket;
// };
// export const disconnectSocket = () => {
//   if (socket) {
//     socket.disconnect();
//     socket = null;
//   }
// };
// export const getSocket = () => socket;


import { io } from 'socket.io-client';

let socket = null;

export const connectSocket = (userId, role) => {

  if (socket && socket.connected) {
    return socket;
  }

  if (socket && !socket.connected) {
    socket.connect();
    return socket;
  }

  socket = io(
    process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000',
    {
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    }
  );

  socket.off('connect');

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);

    socket.emit('join', {
      userId,
      role,
    });
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;
