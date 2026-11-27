import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Briefcase,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Plus,
} from "lucide-react";
import EmployerSidebar from "../../components/employer/Sidebar";
import NotificationBell from "../../components/common/NotificationBell";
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
      <p className="text-2xl font-bold">{value ?? "—"}</p>
      <p className="text-sm text-gray-500">{label}</p>
    </div>
  </div>
);

const COLORS = ["#3b82f6", "#10b981", "#8b5cf6", "#ef4444"];

const EmployerDashboard = () => {
  const { user } = useSelector((s) => s.auth);
  const [analytics, setAnalytics] = useState(null);
  const [recentJobs, setRecentJobs] = useState([]);
  const [recentApps, setRecentApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      jobsAPI.getAnalytics(),
      jobsAPI.getMyJobs({ limit: 5 }),
      applicationsAPI.getEmployerApplications({ limit: 5 }),
    ])
      .then(([a, j, ap]) => {
        setAnalytics(a.data.analytics);
        setRecentJobs(j.data.jobs);
        setRecentApps(ap.data.applications);
      })
      .catch(() => toast.error("Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  // const pieData = analytics
  //   ? [
  //       { name: "Pending", value: analytics.Pending || 0 },
  //       { name: "Hired", value: analytics.Hired || 0 },
  //       { name: "Shortlisted", value: analytics.Shortlisted || 0 },
  //       { name: "Rejected", value: analytics.Rejected || 0 },
  //     ]
  //   : [];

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
      <EmployerSidebar />
      <main className="page-wrapper flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">
              Welcome back, {user?.fullName?.split(" ")[0]}!
            </h1>
            <p className="text-gray-500 mt-1">
              {user?.company?.name} · Dashboard
            </p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <Link
              to="/employer/jobs/post"
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Post Job
            </Link>
          </div>
        </div>
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
              <StatCard
                icon={Briefcase}
                label="Active Jobs"
                value={analytics?.activeJobs}
                color="text-blue-600"
                bg="bg-blue-50"
              />
              <StatCard
                icon={Users}
                label="Total Applicants"
                value={analytics?.totalApplicants}
                color="text-purple-600"
                bg="bg-purple-50"
              />
              <StatCard
                icon={Clock}
                label="Shortlisted"
                value={analytics?.Shortlisted}
                color="text-yellow-600"
                bg="bg-yellow-50"
              />
              <StatCard
                icon={CheckCircle}
                label="Hired"
                value={analytics?.Hired}
                color="text-green-600"
                bg="bg-green-50"
              />
              <StatCard
                icon={XCircle}
                label="Rejected"
                value={analytics?.Rejected}
                color="text-red-600"
                bg="bg-red-50"
              />
            </div>
            {/* <div className="grid lg:grid-cols-2 gap-6 mb-8"> */}
              {/* <div className="card">
                <h2 className="text-base font-semibold mb-4">Job Status</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    data={[
                      { name: "Active", jobs: analytics?.activeJobs || 0 },
                      { name: "Closed", jobs: analytics?.closedJobs || 0 },
                    ]}
                    barSize={40}
                  >
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="jobs" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div> */}
              {/* <div className="card">
                <h2 className="text-base font-semibold mb-4">
                  Applicant Breakdown
                </h2>
                {analytics?.totalApplicants > 0 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        dataKey="value"
                        label={({ name, value }) => name + ": " + value}
                        labelLine={false}
                      >
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
                    No applicants yet
                  </div>
                )}
              </div> */}
            {/* </div> */}
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold">Recent Jobs</h2>
                  <Link
                    to="/employer/jobs"
                    className="text-blue-600 text-sm hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentJobs.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    No jobs yet.{" "}
                    <Link
                      to="/employer/jobs/post"
                      className="text-blue-600 hover:underline"
                    >
                      Post one
                    </Link>
                  </div>
                ) : (
                  recentJobs.map((j) => (
                    <div
                      key={j._id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg mb-2"
                    >
                      <div>
                        <p className="text-sm font-medium">{j.title}</p>
                        <p className="text-xs text-gray-500">
                          {j.location} · {j.employmentType}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500">
                          {j.applicantCount} apps
                        </span>
                        <span
                          className={`badge ${j.status === "Active" ? "badge-green" : "badge-gray"}`}
                        >
                          {j.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold">
                    Recent Applications
                  </h2>
                  <Link
                    to="/employer/applications"
                    className="text-blue-600 text-sm hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {recentApps.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    No applications yet.
                  </div>
                ) : (
                  recentApps.map((a) => (
                    <div
                      key={a._id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg mb-2"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {a.employee?.fullName}
                        </p>
                        <p className="text-xs text-gray-500">{a.job?.title}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {a.atsScore > 0 && (
                          <span className="text-xs font-medium text-blue-600">
                            ATS: {a.atsScore}%
                          </span>
                        )}
                        {sb(a.status)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
export default EmployerDashboard;
