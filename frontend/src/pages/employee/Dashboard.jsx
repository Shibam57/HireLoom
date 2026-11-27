import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Zap,
  Search,
  FileText,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";
import EmployeeSidebar from "../../components/employee/Sidebar";
import NotificationBell from "../../components/common/NotificationBell";
import JobCard from "../../components/common/JobCard";
import { jobsAPI, applicationsAPI } from "../../services/api";
import { toast } from "react-toastify";

const StatCard = ({ icon: Icon, label, value, color, bg }) => (
  <div className="card flex items-center gap-4">
    <div
      className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center flex-shrink-0`}
    >
      <Icon className={`w-6 h-6 ${color}`} />
    </div>
    <div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-gray-500">{label}</p>
    </div>
  </div>
);

const EmployeeDashboard = () => {
  const { user } = useSelector((s) => s.auth);
  const [recommended, setRecommended] = useState([]);
  const [recentApps, setRecentApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [appStats, setAppStats] = useState({
    total: 0,
    pending: 0,
    shortlisted: 0,
    hired: 0,
  });

  useEffect(() => {
    Promise.all([
      jobsAPI.getRecommendations(),
      applicationsAPI.getMyApplications({ limit: 5 }),
    ])
      .then(([rRes, aRes]) => {
        setRecommended(rRes.data.jobs);
        setRecentApps(aRes.data.applications);
        const apps = aRes.data.applications;
        setAppStats({
          total: aRes.data.pagination?.total || apps.length,
          pending: apps.filter((a) => a.status === "Pending").length,
          shortlisted: apps.filter((a) => a.status === "Shortlisted").length,
          hired: apps.filter((a) => a.status === "Hired").length,
        });
      })
      .catch(() => toast.error("Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  const sb = (s) => {
    const m = {
      Pending: "badge-yellow",
      Shortlisted: "badge-blue",
      Hired: "badge-green",
      Rejected: "badge-red",
    };
    return <span className={`badge ${m[s] || "badge-gray"}`}>{s}</span>;
  };

  return (
    <div className="flex">
      <EmployeeSidebar />
      <main className="page-wrapper flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">
              Welcome, {user?.fullName?.split(" ")[0]}!
            </h1>
            <p className="text-gray-500 mt-1">Here's your career overview</p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <Link
              to="/employee/jobs"
              className="btn-primary flex items-center gap-2"
            >
              <Search className="w-4 h-4" />
              Find Jobs
            </Link>
          </div>
        </div>
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard
                icon={FileText}
                label="Total Applied"
                value={appStats.total}
                color="text-blue-600"
                bg="bg-blue-50"
              />
              <StatCard
                icon={Clock}
                label="Pending"
                value={appStats.pending}
                color="text-yellow-600"
                bg="bg-yellow-50"
              />
              <StatCard
                icon={TrendingUp}
                label="Shortlisted"
                value={appStats.shortlisted}
                color="text-purple-600"
                bg="bg-purple-50"
              />
              <StatCard
                icon={CheckCircle}
                label="Hired"
                value={appStats.hired}
                color="text-green-600"
                bg="bg-green-50"
              />
            </div>
            <div className="grid lg:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    {/* <Zap className="w-4 h-4 text-purple-600" /> */}
                    Recommended Jobs
                  </h2>
                  <Link
                    to="/employee/jobs"
                    className="text-blue-600 text-sm hover:underline"
                  >
                    Browse all
                  </Link>
                </div>
                {recommended.length === 0 ? (
                  <div className="card text-center py-8 text-gray-400 text-sm">
                    <p className="mb-2">No recommendations yet.</p>
                    <Link
                      to="/employee/profile"
                      className="text-blue-600 hover:underline"
                    >
                      Complete your profile
                    </Link>{" "}
                    to get matches.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recommended.slice(0, 4).map((job) => (
                      <JobCard key={job._id} job={job} showMatch />
                    ))}
                  </div>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold">
                    Recent Applications
                  </h2>
                  <Link
                    to="/employee/applications"
                    className="text-blue-600 text-sm hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentApps.length === 0 ? (
                  <div className="card text-center py-8 text-gray-400 text-sm">
                    <p className="mb-2">No applications yet.</p>
                    <Link
                      to="/employee/jobs"
                      className="text-blue-600 hover:underline"
                    >
                      Find your first job
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentApps.map((a) => (
                      <div key={a._id} className="card p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-sm">
                              {a.job?.title}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {a.job?.companyName} · {a.job?.location}
                            </p>
                          </div>
                          {sb(a.status)}
                        </div>
                        <p className="text-xs text-gray-400 mt-2">
                          {new Date(a.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
export default EmployeeDashboard;
