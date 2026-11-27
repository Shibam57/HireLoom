import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Bell } from "lucide-react";
import { notificationsAPI } from "../../services/api";
import { getSocket } from "../../services/socket";

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [ringing, setRinging] = useState(false);
  const [badgePop, setBadgePop] = useState(false);
  const ref = useRef(null);

  const navigate = useNavigate();
  const requestId = useRef(0);
  const mounted = useRef(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const { data } = await notificationsAPI.getAll({ limit: 10 });
      if (mounted.current && id === requestId.current) {
        setNotifications(data.notifications || []);
        setUnread(data.unreadCount || 0);
      }
    } catch { /* Notifications are optional; reconnect or opening retries. */ }
  }, []);
  useEffect(() => {
    mounted.current = true;
    load();
    const socket = getSocket();
    let timer, fetchTimer;
    const handler = () => {
      setRinging(true); setBadgePop(true);
      clearTimeout(timer);
      timer = setTimeout(() => { setRinging(false); setBadgePop(false); }, 700);
      // The server count is authoritative, including duplicate socket events.
      clearTimeout(fetchTimer); fetchTimer = setTimeout(load, 250);
    };
    socket?.on('notification', handler);
    socket?.on('connect', load);
    const poll = setInterval(() => { if (!socket?.connected && !document.hidden) load(); }, 30000);
    return () => {
      mounted.current = false;
      clearTimeout(timer); clearTimeout(fetchTimer); clearInterval(poll);
      socket?.off('notification', handler); socket?.off('connect', load);
    };
  }, [load]);
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const key = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', h); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', key); };
  }, []);
  const markAll = async () => {
    setBusy(true);
    try { await notificationsAPI.markAllRead(); await load(); }
    catch { toast.error('Could not mark notifications as read'); }
    finally { setBusy(false); }
  };
  const openNotification = async n => {
    if (busy) return;
    setBusy(true);
    try {
      if (!n.isRead) await notificationsAPI.markRead(n._id);
      await load();
      if (typeof n.link === 'string' && /^\/(employee|employer)\//.test(n.link)) { setOpen(false); navigate(n.link); }
    } catch { toast.error('Could not open notification'); }
    finally { setBusy(false); }
  };

  const timeAgo = (d) => {
    const m = Math.floor((Date.now() - new Date(d)) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return m + "m ago";
    const h = Math.floor(m / 60);
    if (h < 24) return h + "h ago";
    return Math.floor(h / 24) + "d ago";
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => { if (!open) load(); setOpen(!open); }} aria-expanded={open}
        aria-label="Notifications"
        className={`relative p-2 rounded-lg transition-colors duration-200
          ${open ? "bg-blue-50" : "bg-gray-100 hover:bg-gray-200"}`}
      >
        <Bell
          className={`w-5 h-5 transition-colors duration-200 origin-top
            ${open ? "text-blue-600" : "text-gray-600"} ${ringing ? "anim-bell-ring" : ""}`}
        />
        {unread > 0 && (
          <span
            className={`absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full
                        flex items-center justify-center font-bold ${badgePop ? "anim-pop-in" : ""}`}
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {/* always mounted so open/close both get to animate; pointer-events
          gated so the invisible state can't be clicked/tabbed into */}
      <div
        hidden={!open} className={`notification-popover absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-gray-200 z-50
          origin-top-right transition-all duration-150 ease-out
          ${open ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"}`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold text-sm">Notifications</h3>
          {unread > 0 && (
            <button onClick={markAll} disabled={busy} className="text-xs text-blue-600 hover:underline transition-opacity hover:opacity-70">
              Mark all read
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No notifications</div>
          ) : (
            notifications.map((n, i) => (
              <button type="button" disabled={busy} onClick={() => openNotification(n)}
                key={n._id}
                className={`w-full text-left anim-fade-up px-4 py-3 border-b border-gray-50 transition-colors duration-150
                            hover:bg-gray-50 ${!n.isRead ? "bg-blue-50/50" : ""}`}
                style={{ animationDelay: open ? `${Math.min(i, 6) * 40}ms` : "0ms" }}
              >
                <div className="flex items-start gap-2">
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0 anim-soft-pulse" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{n.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-xs text-gray-400 mt-1">{timeAgo(n.createdAt)}</p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationBell;
