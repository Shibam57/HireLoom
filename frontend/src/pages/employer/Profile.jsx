import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  Lock,
  Save,
} from "lucide-react";
import EmployerSidebar from "../../components/employer/Sidebar";
import { employerAPI } from "../../services/api";
import { setUser, logoutUser } from "../../redux/slices/authSlice";
import { toast } from "react-toastify";

const EmployerProfile = () => {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [tab, setTab] = useState("profile");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    companyName: "",
    companyWebsite: "",
    companyDescription: "",
    companyLocation: "",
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
        companyName: user.company?.name || "",
        companyWebsite: user.company?.website || "",
        companyDescription: user.company?.description || "",
        companyLocation: user.company?.location || "",
      });
  }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await employerAPI.updateProfile(form);
      dispatch(setUser({ user: res.data.employer, role: "employer" }));
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update");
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
      await employerAPI.changePassword(passForm);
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

  const ic = "input-field";
  const lc = "block text-sm font-medium text-gray-700 mb-1.5";

  return (
    <div className="flex">
      <EmployerSidebar />
      <main className="page-wrapper flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">My Profile</h1>
        <div className="max-w-2xl">
          <div className="flex gap-2 mb-6">
            {["profile", "password"].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === "profile" ? (
            <form onSubmit={saveProfile} className="card space-y-4">
              <h2 className="text-base font-semibold">Personal Information</h2>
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
                <div className="col-span-2">
                  <label className={lc}>Mobile</label>
                  <input
                    value={form.mobile}
                    onChange={(e) =>
                      setForm({ ...form, mobile: e.target.value })
                    }
                    className={ic}
                  />
                </div>
              </div>
              <div className="border-t border-gray-100 pt-4">
                <h2 className="text-base font-semibold mb-4">
                  Company Information
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={lc}>Company Name</label>
                    <input
                      value={form.companyName}
                      onChange={(e) =>
                        setForm({ ...form, companyName: e.target.value })
                      }
                      className={ic}
                    />
                  </div>
                  <div>
                    <label className={lc}>Website</label>
                    <input
                      value={form.companyWebsite}
                      onChange={(e) =>
                        setForm({ ...form, companyWebsite: e.target.value })
                      }
                      className={ic}
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <label className={lc}>Location</label>
                    <input
                      value={form.companyLocation}
                      onChange={(e) =>
                        setForm({ ...form, companyLocation: e.target.value })
                      }
                      className={ic}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className={lc}>Description</label>
                    <textarea
                      value={form.companyDescription}
                      onChange={(e) =>
                        setForm({ ...form, companyDescription: e.target.value })
                      }
                      className={ic}
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </form>
          ) : (
            <form onSubmit={savePassword} className="card space-y-4">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Change Password
              </h2>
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
                <label className={lc}>Confirm New Password</label>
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
export default EmployerProfile;
