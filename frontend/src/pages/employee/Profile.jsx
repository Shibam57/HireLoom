import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Save, Upload, Plus, Trash2 } from "lucide-react";
import EmployeeSidebar from "../../components/employee/Sidebar";
import { employeeAPI } from "../../services/api";
import { setUser, logoutUser } from "../../redux/slices/authSlice";
import { resumeError } from "../../utils/format";
import { toast } from "react-toastify";

const EmployeeProfile = () => {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [tab, setTab] = useState("basic");
  const [saving, setSaving] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    currentAddress: "",
    dateOfBirth: "",
    skills: "",
    interestDomains: "",
    certifications: "",
    experience: [],
    education: [],
  });
  const [passForm, setPassForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (user)
      setForm({
        fullName: user.fullName || "",
        mobile: user.mobile || "",
        currentAddress: user.currentAddress || "",
        dateOfBirth: user.dateOfBirth
          ? new Date(user.dateOfBirth).toISOString().split("T")[0]
          : "",
        skills: user.skills?.join(", ") || "",
        interestDomains: user.interestDomains?.join(", ") || "",
        certifications: user.certifications?.join(", ") || "",
        experience: user.experience?.length ? user.experience : [],
        education: user.education?.length ? user.education : [],
      });
  }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...form,
        experience: JSON.stringify(form.experience),
        education: JSON.stringify(form.education),
      };
      const res = await employeeAPI.updateProfile(data);
      dispatch(setUser({ user: res.data.employee, role: "employee" }));
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const uploadResume = async () => {
    if (!resumeFile) {
      toast.error("Select a file first");
      return;
    }
    const validation = resumeError(resumeFile);
    if (validation) { toast.error(validation); return; }
    setSaving(true);
    const fd = new FormData();
    fd.append("resume", resumeFile);
    try {
      const res = await employeeAPI.uploadResume(fd);
      dispatch(setUser({ user: { ...user, resume: res.data.resume }, role: "employee" }));
      toast.success("Resume uploaded");
      setResumeFile(null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    try {
      await employeeAPI.changePassword(passForm);
      toast.success("Password changed. Please sign in again.");
      await dispatch(logoutUser());
      setPassForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const addExp = () =>
    setForm({
      ...form,
      experience: [
        ...form.experience,
        { title: "", company: "", duration: "", description: "" },
      ],
    });
  const removeExp = (i) =>
    setForm({
      ...form,
      experience: form.experience.filter((_, idx) => idx !== i),
    });
  const updateExp = (i, k, v) => {
    const e = [...form.experience];
    e[i] = { ...e[i], [k]: v };
    setForm({ ...form, experience: e });
  };

  const addEdu = () =>
    setForm({
      ...form,
      education: [
        ...form.education,
        { degree: "", institution: "", year: "", grade: "" },
      ],
    });
  const removeEdu = (i) =>
    setForm({
      ...form,
      education: form.education.filter((_, idx) => idx !== i),
    });
  const updateEdu = (i, k, v) => {
    const e = [...form.education];
    e[i] = { ...e[i], [k]: v };
    setForm({ ...form, education: e });
  };

  const ic = "input-field";
  const lc = "block text-sm font-medium text-gray-700 mb-1.5";

  return (
    <div className="flex">
      <EmployeeSidebar />
      <main className="page-wrapper flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">My Profile</h1>
        <div className="max-w-3xl">
          <div className="flex gap-2 mb-6 flex-wrap">
            {["basic", "experience", "education", "resume", "password"].map(
              (t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? "bg-purple-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
                >
                  {t}
                </button>
              ),
            )}
          </div>

          {tab === "basic" && (
            <form onSubmit={saveProfile} className="card space-y-4">
              <h2 className="text-base font-semibold">Basic Information</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className={lc}>Full Name</label>
                  <input
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    className={ic}
                  />
                </div>
                <div>
                  <label className={lc}>Mobile</label>
                  <input
                    value={form.mobile}
                    onChange={(e) =>
                      setForm({ ...form, mobile: e.target.value })
                    }
                    className={ic}
                  />
                </div>
                <div>
                  <label className={lc}>Date of Birth</label>
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) =>
                      setForm({ ...form, dateOfBirth: e.target.value })
                    }
                    className={ic}
                  />
                </div>
                <div className="col-span-2">
                  <label className={lc}>Address</label>
                  <input
                    value={form.currentAddress}
                    onChange={(e) =>
                      setForm({ ...form, currentAddress: e.target.value })
                    }
                    className={ic}
                  />
                </div>
                <div className="col-span-2">
                  <label className={lc}>Skills (comma-separated)</label>
                  <input
                    value={form.skills}
                    onChange={(e) =>
                      setForm({ ...form, skills: e.target.value })
                    }
                    className={ic}
                    placeholder="React, Node.js, Python..."
                  />
                </div>
                <div className="col-span-2">
                  <label className={lc}>Interest Domains</label>
                  <input
                    value={form.interestDomains}
                    onChange={(e) =>
                      setForm({ ...form, interestDomains: e.target.value })
                    }
                    className={ic}
                    placeholder="Web Dev, AI, DevOps..."
                  />
                </div>
                <div className="col-span-2">
                  <label className={lc}>Certifications</label>
                  <input
                    value={form.certifications}
                    onChange={(e) =>
                      setForm({ ...form, certifications: e.target.value })
                    }
                    className={ic}
                    placeholder="AWS Certified, PMP..."
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save"}
              </button>
            </form>
          )}

          {tab === "experience" && (
            <form onSubmit={saveProfile} className="card space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Experience</h2>
                <button
                  type="button"
                  onClick={addExp}
                  className="btn-primary text-sm flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
              {form.experience.length === 0 && (
                <p className="text-gray-400 text-sm text-center py-4">
                  No experience added. Click + Add to start.
                </p>
              )}
              {form.experience.map((exp, i) => (
                <div key={i} className="p-4 bg-gray-50 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">
                      Experience #{i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeExp(i)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={lc}>Job Title</label>
                      <input
                        value={exp.title}
                        onChange={(e) => updateExp(i, "title", e.target.value)}
                        className={ic}
                        placeholder="Frontend Developer"
                      />
                    </div>
                    <div>
                      <label className={lc}>Company</label>
                      <input
                        value={exp.company}
                        onChange={(e) =>
                          updateExp(i, "company", e.target.value)
                        }
                        className={ic}
                        placeholder="TechCorp"
                      />
                    </div>
                    <div>
                      <label className={lc}>Duration</label>
                      <input
                        value={exp.duration}
                        onChange={(e) =>
                          updateExp(i, "duration", e.target.value)
                        }
                        className={ic}
                        placeholder="2 years"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className={lc}>Description</label>
                      <textarea
                        value={exp.description}
                        onChange={(e) =>
                          updateExp(i, "description", e.target.value)
                        }
                        className={ic}
                        rows={2}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save"}
              </button>
            </form>
          )}

          {tab === "education" && (
            <form onSubmit={saveProfile} className="card space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Education</h2>
                <button
                  type="button"
                  onClick={addEdu}
                  className="btn-primary text-sm flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
              {form.education.length === 0 && (
                <p className="text-gray-400 text-sm text-center py-4">
                  No education added.
                </p>
              )}
              {form.education.map((edu, i) => (
                <div key={i} className="p-4 bg-gray-50 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">
                      Education #{i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeEdu(i)}
                      className="text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={lc}>Degree</label>
                      <input
                        value={edu.degree}
                        onChange={(e) => updateEdu(i, "degree", e.target.value)}
                        className={ic}
                        placeholder="B.Tech CS"
                      />
                    </div>
                    <div>
                      <label className={lc}>Institution</label>
                      <input
                        value={edu.institution}
                        onChange={(e) =>
                          updateEdu(i, "institution", e.target.value)
                        }
                        className={ic}
                        placeholder="State University"
                      />
                    </div>
                    <div>
                      <label className={lc}>Year</label>
                      <input
                        value={edu.year}
                        onChange={(e) => updateEdu(i, "year", e.target.value)}
                        className={ic}
                        placeholder="2020"
                      />
                    </div>
                    <div>
                      <label className={lc}>Grade/GPA</label>
                      <input
                        value={edu.grade}
                        onChange={(e) => updateEdu(i, "grade", e.target.value)}
                        className={ic}
                        placeholder="3.8 GPA"
                      />
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save"}
              </button>
            </form>
          )}

          {tab === "resume" && (
            <div className="card space-y-4">
              <h2 className="text-base font-semibold">Resume</h2>
              {user?.resume?.url && (
                <div className="p-3 bg-green-50 rounded-lg flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-800">
                      Current Resume
                    </p>
                    <p className="text-xs text-green-600">
                      Uploaded{" "}
                      {user.resume.uploadedAt
                        ? new Date(user.resume.uploadedAt).toLocaleDateString()
                        : "previously"}
                    </p>
                  </div>
                  <a
                    href={user.resume.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs"
                  >
                    View
                  </a>
                </div>
              )}
              <label
                className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 cursor-pointer transition-colors ${resumeFile ? "border-green-400 bg-green-50" : "border-gray-300 hover:border-purple-400 hover:bg-purple-50"}`}
              >
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setResumeFile(e.target.files[0])}
                  className="hidden"
                />
                <Upload
                  className={`w-8 h-8 mb-2 ${resumeFile ? "text-green-500" : "text-gray-400"}`}
                />
                <span className="text-sm font-medium text-gray-600">
                  {resumeFile ? resumeFile.name : "Click to upload resume"}
                </span>
                <span className="text-xs text-gray-400 mt-1">
                  PDF, DOC, DOCX up to 5MB
                </span>
              </label>
              <button
                onClick={uploadResume}
                disabled={!resumeFile || saving}
                className="btn-primary flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                {saving ? "Uploading..." : "Upload Resume"}
              </button>
            </div>
          )}

          {tab === "password" && (
            <form onSubmit={savePassword} className="card space-y-4">
              <h2 className="text-base font-semibold">Change Password</h2>
              <div>
                <label className={lc}>Current Password</label>
                <input
                  type="password"
                  value={passForm.currentPassword}
                  onChange={(e) =>
                    setPassForm({
                      ...passForm,
                      currentPassword: e.target.value,
                    })
                  }
                  className={ic}
                  required
                />
              </div>
              <div>
                <label className={lc}>New Password</label>
                <input
                  type="password"
                  value={passForm.newPassword}
                  onChange={(e) =>
                    setPassForm({ ...passForm, newPassword: e.target.value })
                  }
                  className={ic}
                  required
                  minLength={6}
                />
              </div>
              <div>
                <label className={lc}>Confirm Password</label>
                <input
                  type="password"
                  value={passForm.confirmPassword}
                  onChange={(e) =>
                    setPassForm({
                      ...passForm,
                      confirmPassword: e.target.value,
                    })
                  }
                  className={ic}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Changing..." : "Change Password"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
export default EmployeeProfile;
