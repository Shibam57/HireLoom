import React, { useState, useEffect, useCallback } from "react";
import { Search, Filter, X } from "lucide-react";
import EmployeeSidebar from "../../components/employee/Sidebar";
import JobCard from "../../components/common/JobCard";
import { jobsAPI, employeeAPI } from "../../services/api";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";

const JobSearch = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedJobs, setSavedJobs] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    search: "",
    location: "",
    workMode: "",
    employmentType: "",
    skills: "",
    salaryMin: "",
    salaryMax: "",
  });

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 10,
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      };
      const res = await jobsAPI.getJobs(params);
      setJobs(res.data.jobs);
      setPagination(res.data.pagination);
    } catch {
      toast.error("Failed to load");
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);
  useEffect(() => {
    employeeAPI
      .getSavedJobs()
      .then((r) => setSavedJobs(r.data.savedJobs.map((j) => j._id)))
      .catch(() => {});
  }, []);

  const handleSave = async (id) => {
    try {
      await employeeAPI.saveJob(id);
      setSavedJobs((p) =>
        p.includes(id) ? p.filter((x) => x !== id) : [...p, id],
      );
    } catch {
      toast.error("Failed to save");
    }
  };

  const hf = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setPage(1);
  };
  const clearFilters = () => {
    setFilters({
      search: "",
      location: "",
      workMode: "",
      employmentType: "",
      skills: "",
      salaryMin: "",
      salaryMax: "",
    });
    setPage(1);
  };
  const hasFilters = Object.values(filters).some((v) => v);

  return (
    <div className="flex">
      <EmployeeSidebar />
      <main className="page-wrapper flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">Find Jobs</h1>
        <div className="card mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                name="search"
                value={filters.search}
                onChange={hf}
                className="input-field pl-9"
                placeholder="Search jobs by title (e.g. Software Engineer)"
              />
            </div>
            <input
              name="location"
              value={filters.location}
              onChange={hf}
              className="input-field"
              placeholder="Location"
            />
            <select
              name="workMode"
              value={filters.workMode}
              onChange={hf}
              className="input-field"
            >
              <option value="">All Work Modes</option>
              {["Remote", "Hybrid", "Onsite"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <select
              name="employmentType"
              value={filters.employmentType}
              onChange={hf}
              className="input-field"
            >
              <option value="">All Types</option>
              {[
                "Full-time",
                "Part-time",
                "Contract",
                "Internship",
                "Freelance",
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <input
              name="skills"
              value={filters.skills}
              onChange={hf}
              className="input-field"
              placeholder="Skills (comma-separated)"
            />
            <input
              name="salaryMin"
              type="number"
              value={filters.salaryMin}
              onChange={hf}
              className="input-field"
              placeholder="Min Salary ($)"
            />
            <div className="flex gap-2">
              <input
                name="salaryMax"
                type="number"
                value={filters.salaryMax}
                onChange={hf}
                className="input-field"
                placeholder="Max Salary ($)"
              />
              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
          </div>
        ) : jobs.length === 0 ? (
          <div className="card text-center py-12 text-gray-400">
            No jobs found. Try different filters.
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-4">
              {pagination.total} job{pagination.total !== 1 ? "s" : ""} found
            </p>
            <div className="space-y-4">
              {jobs.map((j) => (
                <JobCard
                  key={j._id}
                  job={j}
                  onSave={handleSave}
                  isSaved={savedJobs.includes(j._id)}
                />
              ))}
            </div>
            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  {page} / {pagination.pages}
                </span>
                <button
                  onClick={() =>
                    setPage((p) => Math.min(pagination.pages, p + 1))
                  }
                  disabled={page === pagination.pages}
                  className="btn-secondary disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
export default JobSearch;
