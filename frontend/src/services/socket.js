import { io } from 'socket.io-client';
import { API_URL, refreshAccessToken } from './api';
import { getToken, tokenExpiresSoon } from './session';
let socket = null;
let retryTimer;
const socketURL = (process.env.REACT_APP_SOCKET_URL || API_URL.replace(/\/api$/, '')).replace(/\/+$/, '');
function reconnectWithToken() {
  if (!socket || !getToken()) return;
  socket.disconnect();
  socket.connect();
}
function recover(connection) {
  if (socket !== connection || !getToken() || !tokenExpiresSoon(getToken())) return;
  clearTimeout(retryTimer);
  refreshAccessToken().catch(error => {
    if (socket === connection && !error.response) retryTimer = setTimeout(() => recover(connection), 10000);
  });
}
export function connectSocket() {
  if (socket || !getToken()) return socket;
  const connection = io(socketURL, {
    autoConnect: false,
    auth: callback => callback({ token: getToken() }),
    withCredentials: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
  });
  socket = connection;
  connection.on('disconnect', reason => { if (reason === 'io server disconnect') recover(connection); });
  connection.on('connect_error', () => recover(connection));
  window.addEventListener('hireloom:token', reconnectWithToken);
  window.addEventListener('hireloom:session-ended', disconnectSocket);
  connection.connect();
  return connection;
}
export function disconnectSocket() {
  clearTimeout(retryTimer);
  window.removeEventListener('hireloom:token', reconnectWithToken);
  window.removeEventListener('hireloom:session-ended', disconnectSocket);
  if (socket) { socket.removeAllListeners(); socket.disconnect(); socket = null; }
}
export const getSocket = () => socket;
