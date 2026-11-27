import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

const ProtectedRoute = ({ role }) => {
  const { isAuthenticated, role: userRole } = useSelector((s) => s.auth);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (role && userRole !== role) return <Navigate to={"/" + userRole + "/dashboard"} replace />;

  // Avoid a transformed wrapper around the fixed sidebar.
  return <Outlet />;
};

export default ProtectedRoute;
