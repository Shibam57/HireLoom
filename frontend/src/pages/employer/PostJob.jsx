import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Save, ArrowLeft } from "lucide-react";
import EmployerSidebar from "../../components/employer/Sidebar";
import { jobsAPI } from "../../services/api";
import { toast } from "react-toastify";

const PostJob = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    employmentType: "Full-time",
    experienceRequired: "",
    salaryMin: "",
    salaryMax: "",
    skills: "",
    description: "",
    responsibilities: "",
    qualifications: "",
    location: "",
    workMode: "Remote",
    deadline: "",
  });

//   useEffect(() => {
//     if (isEdit) {
//       jobsAPI
//         .getJob(id)
//         .then((res) => {
//           const j = res.data.job;
//           setForm({
//             title: j.title || "",
//             employmentType: j.employmentType || "Full-time",
//             experienceRequired: j.experienceRequired || "",
//             salaryMin: j.salaryRange?.min || "",
//             salaryMax: j.salaryRange?.max || "",
//             skills: j.skills?.join(", ") || "",
//             description: j.description || "",
//             responsibilities: j.responsibilities?.join("\n") || "",
//             qualifications: j.qualifications?.join("\n") || "",
//             location: j.location || "",
//             workMode: j.workMode || "Remote",
//             deadline: j.deadline
//               ? new Date(j.deadline).toISOString().split("T")[0]
//               : "",
//           });
//         })
//         .catch(() => toast.error("Failed to load job"));
//     }
//   }, [id]);

//   const hc = (e) => setForm({ ...form, [e.target.name]: e.target.value });

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     try {
//       if (isEdit) {
//         await jobsAPI.updateJob(id, form);
//         toast.success("Job updated!");
//       } else {
//         await jobsAPI.createJob(form);
//         toast.success("Job posted!");
//       }
//       navigate("/employer/jobs");
//     } catch (err) {
//       toast.error(err.response?.data?.message || "Failed to save job");
//     } finally {
//       setLoading(false);
//     }
//   };
  useEffect(() => {
  if (isEdit) {
    jobsAPI
      .getJob(id)
      .then((res) => {

        const j = res.data.job;

        // safer array normalization
        const normalizeToString = (value, separator = ", ") => {

          if (!value) return "";

          if (Array.isArray(value)) {

            return value
              .flatMap((item) => String(item).split(","))
              .map((item) => item.trim())
              .filter(Boolean)
              .join(separator);
          }

          return String(value);
        };

        setForm({
          title: j.title || "",
          employmentType: j.employmentType || "Full-time",
          experienceRequired: j.experienceRequired || "",
          salaryMin: j.salaryRange?.min || "",
          salaryMax: j.salaryRange?.max || "",

          // FIXED
          skills: normalizeToString(j.skills),

          description: j.description || "",

          responsibilities: normalizeToString(
            j.responsibilities,
            "\n"
          ),

          qualifications: normalizeToString(
            j.qualifications,
            "\n"
          ),

          location: j.location || "",
          workMode: j.workMode || "Remote",

          deadline: j.deadline
            ? new Date(j.deadline)
                .toISOString()
                .split("T")[0]
            : "",
        });
      })
      .catch((err) => {
        console.error(err);
        toast.error("Failed to load job");
      });
  }
}, [id, isEdit]);

const hc = (e) => {
  setForm((prev) => ({
    ...prev,
    [e.target.name]: e.target.value,
  }));
};

const handleSubmit = async (e) => {

  e.preventDefault();

  setLoading(true);

  try {

    const payload = {
      ...form,

      // IMPORTANT FIX
      skills: form.skills.trim(),

      responsibilities: form.responsibilities.trim(),

      qualifications: form.qualifications.trim(),
    };

    if (isEdit) {

      await jobsAPI.updateJob(id, payload);

      toast.success("Job updated!");

    } else {

      await jobsAPI.createJob(payload);

      toast.success("Job posted!");
    }

    navigate("/employer/jobs");

  } catch (err) {

    console.error(err);

    toast.error(
      err.response?.data?.message ||
      "Failed to save job"
    );

  } finally {

    setLoading(false);
  }
};
  const ic = "input-field";
  const lc = "block text-sm font-medium text-gray-700 mb-1.5";

  return (
    <div className="flex">
      <EmployerSidebar />
      <main className="page-wrapper flex-1 p-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate("/employer/jobs")}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">
              {isEdit ? "Edit Job" : "Post New Job"}
            </h1>
            <p className="text-gray-500 text-sm mt-0.5">
              Fill in the details below
            </p>
          </div>
        </div>
        <div className="max-w-3xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="card">
              <h2 className="text-base font-semibold mb-4">
                Basic Information
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className={lc}>Job Title *</label>
                  <input
                    name="title"
                    value={form.title}
                    onChange={hc}
                    className={ic}
                    placeholder="e.g. Senior React Developer"
                    required
                  />
                </div>
                <div>
                  <label className={lc}>Employment Type *</label>
                  <select
                    name="employmentType"
                    value={form.employmentType}
                    onChange={hc}
                    className={ic}
                  >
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
                </div>
                <div>
                  <label className={lc}>Work Mode *</label>
                  <select
                    name="workMode"
                    value={form.workMode}
                    onChange={hc}
                    className={ic}
                  >
                    {["Remote", "Hybrid", "Onsite"].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={lc}>Location *</label>
                  <input
                    name="location"
                    value={form.location}
                    onChange={hc}
                    className={ic}
                    placeholder="City, Country"
                    required
                  />
                </div>
                <div>
                  <label className={lc}>Experience Required</label>
                  <input
                    name="experienceRequired"
                    value={form.experienceRequired}
                    onChange={hc}
                    className={ic}
                    placeholder="e.g. 2-4 or 0 for freshers"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    For freshers, enter 0 or leave blank. You can also specify a range like 2-4.
                  </p>
                </div>
                <div>
                  <label className={lc}>Min Salary(INR)</label>
                  <input
                    name="salaryMin"
                    type="number"
                    value={form.salaryMin}
                    onChange={hc}
                    className={ic}
                    placeholder="Per Month"
                    required={!!form.salaryMax}
                    min={8000}
                  />
                </div>
                <div>
                  <label className={lc}>Max Salary (INR)</label>
                  <input
                    name="salaryMax"
                    type="number"
                    value={form.salaryMax}
                    onChange={hc}
                    className={ic}
                    placeholder="Per Month"
                    required={!!form.salaryMin}
                    min={form.salaryMin ? Number(form.salaryMin) + 1000 : 9000}
                  />
                </div>
                <div className="col-span-2">
                  <label className={lc}>Application Deadline</label>
                  <input
                    name="deadline"
                    type="date"
                    value={form.deadline}
                    onChange={hc}
                    className={ic}
                  />
                </div>
              </div>
            </div>
            <div className="card">
              <h2 className="text-base font-semibold mb-4">Job Details</h2>
              <div className="space-y-4">
                <div>
                  <label className={lc}>
                    Required Skills (comma-separated) *
                  </label>
                  <input
                    name="skills"
                    value={form.skills}
                    onChange={hc}
                    className={ic}
                    placeholder="React, Node.js, TypeScript..."
                    required
                  />
                </div>
                <div>
                  <label className={lc}>Job Description *</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={hc}
                    className={ic}
                    rows={5}
                    placeholder="Describe the role and company..."
                    required
                  />
                </div>
                <div>
                  <label className={lc}>Responsibilities (one per line)</label>
                  <textarea
                    name="responsibilities"
                    value={form.responsibilities}
                    onChange={hc}
                    className={ic}
                    rows={4}
                    placeholder="Build scalable applications, Review code, Collaborate with team"
                  />
                </div>
                <div>
                  <label className={lc}>Qualifications (one per line)</label>
                  <textarea
                    name="qualifications"
                    value={form.qualifications}
                    onChange={hc}
                    className={ic}
                    rows={3}
                    placeholder="Bachelor degree in CS\n2+ years experience"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isEdit ? "Save Changes" : "Post Job"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/employer/jobs")}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
export default PostJob;
