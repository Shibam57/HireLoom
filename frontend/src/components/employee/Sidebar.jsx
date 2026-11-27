import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { BriefcaseBusiness } from "lucide-react";
import {
  LayoutDashboard,
  Search,
  FileText,
  Bookmark,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { logoutUser } from "../../redux/slices/authSlice";
import { toast } from "react-toastify";

const navItems = [
  { path: "/employee/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/employee/jobs", icon: Search, label: "Find Jobs" },
  { path: "/employee/applications", icon: FileText, label: "Applications" },
  { path: "/employee/saved-jobs", icon: Bookmark, label: "Saved Jobs" },
  { path: "/employee/profile", icon: User, label: "Profile" },
];

const EmployeeSidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);

  const handleLogout = async () => {
    const result = await dispatch(logoutUser());
    if (result.payload) toast.success("Logged out");
    else toast.warning("Signed out locally; server logout could not be confirmed.");
    navigate("/login");
  };

  return (
    <aside
      className={`sidebar transition-all duration-300 ${collapsed ? "sidebar-collapsed w-16" : "w-64"}`}
    >
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        {!collapsed && (
          <div className="flex items-center gap-2">
            {/* <Briefcase className="w-7 h-7 text-purple-400" /> */}
            <BriefcaseBusiness className="w-7 h-7 text-purple-400" />
            <span className="font-bold text-lg">HireLoom</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand menu" : "Collapse menu"} aria-expanded={!collapsed}
          className="p-1.5 rounded-lg hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>
      {!collapsed && user && (
        <div className="p-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-purple-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
              {user.fullName?.[0] || "U"}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user.fullName}</p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
            </div>
          </div>
        </div>
      )}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(({ path, icon: Icon, label }) => {
          const active = location.pathname === path;
          return (
            <Link
              key={path}
              to={path}
              title={label} aria-label={label} aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm font-medium ${active ? "bg-purple-600 text-white" : "text-gray-400 hover:bg-gray-700 hover:text-white"}`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-gray-700">
        <button
          onClick={handleLogout} aria-label="Logout"
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-gray-400 hover:bg-red-900/50 hover:text-red-400 transition-colors text-sm font-medium"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};
export default EmployeeSidebar;
