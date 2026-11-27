// The refresh cookie is HttpOnly; only the short-lived access token is stored here.
let revision = 0;
export const getToken = () => localStorage.getItem('accessToken');
export const sessionRevision = () => revision;
export function setToken(token) {
  if (typeof token !== 'string' || !token) throw new Error('Missing access token');
  localStorage.setItem('accessToken', token);
  window.dispatchEvent(new Event('hireloom:token'));
}
export function startSession(token) { revision++; setToken(token); }
export function clearSession() {
  revision++;
  localStorage.removeItem('accessToken');
  window.dispatchEvent(new Event('hireloom:session-ended'));
}
export function tokenExpiresSoon(token, seconds = 30) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).exp * 1000 <= Date.now() + seconds * 1000;
  } catch { return false; }
}
