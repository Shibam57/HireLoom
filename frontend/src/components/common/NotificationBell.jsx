import React, { useState, useEffect, useRef } from "react";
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

  const fetch = async () => {
    try {
      const res = await notificationsAPI.getAll({ limit: 10 });
      setNotifications(res.data.notifications);
      setUnread(res.data.unreadCount);
    } catch (err) {
      console.error("Notification fetch failed:", err);
    }
  };

  useEffect(() => {
    fetch();

    const socket = getSocket();
    if (!socket) return;

    const handler = ({ notification }) => {
      setNotifications((prev) => {
        const exists = prev.some((n) => n._id === notification._id);
        if (exists) return prev;
        return [notification, ...prev.slice(0, 9)];
      });

      setUnread((prev) => prev + 1);

      // bell shake + badge pop whenever a fresh notification lands
      setRinging(true);
      setBadgePop(true);
      setTimeout(() => setRinging(false), 700);
      setTimeout(() => setBadgePop(false), 400);
    };

    socket.off("notification", handler);
    socket.on("notification", handler);

    return () => {
      socket.off("notification", handler);
    };
  }, []);

  useEffect(() => {
    const h = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const markAll = async () => {
    await notificationsAPI.markAllRead();
    setUnread(0);
    setNotifications((p) => p.map((n) => ({ ...n, isRead: true })));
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
        onClick={() => setOpen(!open)}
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
        className={`absolute right-0 top-12 w-80 bg-white rounded-xl shadow-xl border border-gray-200 z-50
          origin-top-right transition-all duration-150 ease-out
          ${open ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"}`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold text-sm">Notifications</h3>
          {unread > 0 && (
            <button onClick={markAll} className="text-xs text-blue-600 hover:underline transition-opacity hover:opacity-70">
              Mark all read
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">No notifications</div>
          ) : (
            notifications.map((n, i) => (
              <div
                key={n._id}
                className={`anim-fade-up px-4 py-3 border-b border-gray-50 transition-colors duration-150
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
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationBell;
