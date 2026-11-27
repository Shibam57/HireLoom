import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

const ProtectedRoute = ({ role }) => {
  const { isAuthenticated, role: userRole } = useSelector((s) => s.auth);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (role && userRole !== role) return <Navigate to={"/" + userRole + "/dashboard"} replace />;

  // wrapping the outlet gives every protected page a soft entrance
  // instead of popping in the instant auth resolves
  return (
    <div className="anim-fade-up">
      <Outlet />
    </div>
  );
};

export default ProtectedRoute;
