import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Calendar,
  Send,
  Upload,
  CheckCircle,
} from "lucide-react";
import EmployeeSidebar from "../../components/employee/Sidebar";
import { jobsAPI, applicationsAPI } from "../../services/api";
import { formatSalary, isJobOpen, resumeError } from "../../utils/format";
import { toast } from "react-toastify";

const JobDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [resume, setResume] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    currentAddress: "",
    dateOfBirth: "",
  });
  const [alreadyApplied, setAlreadyApplied] = useState(false);


  useEffect(() => {
    let active = true;
    setLoading(true); setJob(null); setAlreadyApplied(false); setShowForm(false); setResume(null); setResumeText("");
    const fetchJobData = async () => {
      try {
        const res = await jobsAPI.getJob(id);

        if (!active) return;
        setJob(res.data.job);

        if (user) {
          setForm({
            fullName: user.fullName || "",
            email: user.email || "",
            mobile: user.mobile || "",
            currentAddress: user.currentAddress || "",
            dateOfBirth: user.dateOfBirth
              ? new Date(user.dateOfBirth).toISOString().split("T")[0]
              : "",
          });

          const appliedRes = await applicationsAPI.checkApplied(id);

          if (active) setAlreadyApplied(appliedRes.data.applied);
        }
      } catch (err) {
        if (active) { setJob(null); toast.error(err.response?.data?.message || "Unable to load job"); }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchJobData();
    return () => { active = false; };
  }, [id, user]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!resume && !user?.resume?.url) {
      toast.error("Please upload a resume");
      return;
    }
    const validation = resumeError(resume);
    if (validation) { toast.error(validation); return; }
    if (!isJobOpen(job) || alreadyApplied || applying) return;
    setApplying(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (resume) fd.append("resume", resume);
      if (resumeText.trim()) fd.append("resumeText", resumeText.trim());

      await applicationsAPI.apply(id, fd);
      toast.success("Application submitted!");
      setShowForm(false);
      navigate("/employee/applications");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to apply");
    } finally {
      setApplying(false);
    }
  };

  const salary = formatSalary(job?.salaryRange);

  if (loading)
    return (
      <div className="flex">
        <EmployeeSidebar />
        <main className="page-wrapper flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
        </main>
      </div>
    );
  if (!job)
    return (
      <div className="flex">
        <EmployeeSidebar />
        <main className="page-wrapper flex-1 p-8">
          <p>Job not found.</p>
        </main>
      </div>
    );

  return (
    <div className="flex">
      <EmployeeSidebar />
      <main className="page-wrapper flex-1 p-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="max-w-3xl">
          <div className="card mb-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold mb-1">{job.title}</h1>
                <p className="text-lg text-blue-600 font-medium mb-3">
                  {job.companyName}
                </p>
                <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    {job.location}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {job.employmentType}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    Experience: {job.experienceRequired && job.experienceRequired !== "0" ? job.experienceRequired : "Freshers welcome"}
                  </span>
                  {salary && (
                    <span className="flex items-center gap-1.5">
                      {/* <DollarSign className="w-4 h-4" /> */}
                      {salary}
                    </span>
                  )}
                  {job.deadline && (
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      Deadline: {new Date(job.deadline).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span
                  className={`badge ${job.workMode === "Remote" ? "badge-green" : job.workMode === "Hybrid" ? "badge-purple" : "badge-gray"}`}
                >
                  {job.workMode}
                </span>
                <span
                  className={`badge ${isJobOpen(job) ? "badge-green" : "badge-red"}`}
                >
                  {isJobOpen(job) ? "Active" : "Closed"}
                </span>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {job.skills?.map((s) => (
                <span key={s} className="badge badge-blue">
                  {s}
                </span>
              ))}
            </div>
            {
              isJobOpen(job) &&
                !showForm &&
                (alreadyApplied ? (
                  <button
                    disabled
                    className="mt-4 px-4 py-2 rounded-lg bg-green-100 text-green-700 cursor-not-allowed flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Already Applied
                  </button>
                ) : (
                  <button
                    onClick={() => setShowForm(true)}
                    className="mt-4 btn-primary flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Apply Now
                  </button>
                ))
            }
          </div>
          {showForm && (
            <div className="card mb-6">
              <h2 className="text-base font-semibold mb-4">
                Submit Application
              </h2>
              <form onSubmit={handleApply} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      value={form.fullName}
                      onChange={(e) =>
                        setForm({ ...form, fullName: e.target.value })
                      }
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mobile *
                    </label>
                    <input
                      value={form.mobile}
                      onChange={(e) =>
                        setForm({ ...form, mobile: e.target.value })
                      }
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={form.dateOfBirth}
                      onChange={(e) =>
                        setForm({ ...form, dateOfBirth: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address
                    </label>
                    <input
                      value={form.currentAddress}
                      onChange={(e) =>
                        setForm({ ...form, currentAddress: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Resume *
                  </label>
                  {user?.resume?.url ? (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 text-green-600 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        {resume ? resume.name : "Resume on file"}
                      </div>
                      <label className="btn-secondary text-xs cursor-pointer">
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={(e) => setResume(e.target.files[0])}
                          className="hidden"
                        />
                        Upload New
                      </label>
                    </div>
                  ) : (
                    <label
                      className={`flex items-center justify-center gap-2 border-2 border-dashed rounded-lg p-4 cursor-pointer transition-colors ${resume ? "border-green-400 bg-green-50" : "border-gray-300 hover:border-blue-400"}`}
                    >
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={(e) => setResume(e.target.files[0])}
                        className="hidden"
                        required
                      />
                      <Upload className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-500">
                        {resume ? resume.name : "Upload PDF or Word doc"}
                      </span>
                    </label>
                  )}
                </div>
                <div>
                  <label htmlFor="resume-text" className="block text-sm font-medium text-gray-700 mb-1">Resume text (optional)</label>
                  <textarea id="resume-text" className="input-field" rows={4} maxLength={50000} value={resumeText} onChange={e => setResumeText(e.target.value)} placeholder="Paste relevant resume text for matching" />
                  <p className="text-xs text-gray-500 mt-1">The backend does not extract text from uploaded documents automatically. If omitted, matching uses your profile. Include only information you want processed for this application.</p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={applying}
                    className="btn-primary flex items-center gap-2"
                  >
                    {applying ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {applying ? "Submitting..." : "Submit Application"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)} disabled={applying}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
          <div className="card mb-4">
            <h2 className="text-base font-semibold mb-3">Job Description</h2>
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
              {job.description}
            </p>
          </div>
          {job.responsibilities?.length > 0 && (
            <div className="card mb-4">
              <h2 className="text-base font-semibold mb-3">Responsibilities</h2>
              <ul className="space-y-2">
                {job.responsibilities.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-gray-700"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {job.qualifications?.length > 0 && (
            <div className="card">
              <h2 className="text-base font-semibold mb-3">Qualifications</h2>
              <ul className="space-y-2">
                {job.qualifications.map((q, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-gray-700"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-2 flex-shrink-0" />
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
export default JobDetail;
