import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { registerUser, clearError } from "../../redux/slices/authSlice";
import { toast } from "react-toastify";
import { BriefcaseBusiness } from "lucide-react";

const RegisterPage = () => {
  const [sp] = useSearchParams();

  const [role, setRole] = useState(sp.get("role") === "employer" ? "employer" : "employee");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",

    companyName: "",
    companyWebsite: "",
    companyDescription: "",
    companyLocation: "",

    currentAddress: "",
    dateOfBirth: "",
    skills: "",
    interestDomains: "",
  });

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { loading, error } = useSelector((s) => s.auth);


  useEffect(() => {
    if (error) {
      toast.error(error);

      dispatch(clearError());
    }
  }, [error, dispatch]);


  const hc = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };


  const calculateAge = (dob) => {
    const birthDate = new Date(dob);

    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();

    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (
      monthDifference < 0 ||
      (monthDifference === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const fullNameRegex = /^[\p{L}\p{M} .’'-]+$/u;

    if (form.fullName.trim().length < 3 || !fullNameRegex.test(form.fullName.trim())) {
      toast.error("Enter a valid full name (at least 3 characters)");

      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(form.email)) {
      toast.error("Invalid email address");

      return;
    }

    const mobileRegex = /^[6-9]\d{9}$/;

    if (!mobileRegex.test(form.mobile)) {
      toast.error("Invalid mobile number");

      return;
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).+$/;

    if (form.password.length < 6 || new TextEncoder().encode(form.password).length > 72 || (role === "employer" && !passwordRegex.test(form.password))) {
      toast.error(
        "Use at least 6 characters (max 72 bytes); employers also need uppercase, lowercase, number and special character",
      );

      return;
    }

    if (form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");

      return;
    }

    if (role === "employee" && form.dateOfBirth) {
      const age = calculateAge(form.dateOfBirth);

      if (!Number.isFinite(age) || age < 18) {
        toast.error("You must be at least 18 years old");

        return;
      }
    }

    if (role === "employer" && form.companyName.trim().length < 2) {
      toast.error("Company name must be at least 2 characters");

      return;
    }

    const r = await dispatch(
      registerUser({
        role,
        data: form,
      }),
    );

    if (!r.error) {
      toast.success("Account created!");

      navigate("/" + role + "/dashboard");
    }
  };

  const ic =
    "w-full px-3 py-2.5 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm";

  const lc = "block text-sm font-medium text-gray-300 mb-1.5";

  return (
    <div className="min-h-screen bg-gray-900 py-12 px-4">
      <div className="max-w-xl mx-auto">
        {/* HEADER */}

        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4"
          onClick={()=> navigate('/')} style={{cursor:"pointer"}}
          >
            <BriefcaseBusiness className="w-7 h-7 text-blue-400" />

            <span className="text-2xl font-bold text-white">HireLoom</span>
          </div>

          <h1 className="text-2xl font-bold text-white">Create Account</h1>
        </div>

        {/* CARD */}

        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-8">
          {/* ROLE SWITCH */}

          <div className="flex bg-gray-700 rounded-lg p-1 mb-6">
            {["employee", "employer"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${
                  role === r
                    ? "bg-blue-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {r === "employee" ? "Job Seeker" : "Employer"}
              </button>
            ))}
          </div>

          {/* FORM */}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* COMMON FIELDS */}

            <div className="grid grid-cols-2 gap-4">
              {/* FULL NAME */}

              <div className="col-span-2">
                <label className={lc}>Full Name *</label>

                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={hc}
                  className={ic}
                  placeholder="Enter your full name"
                  required
                  maxLength={50}
                />
              </div>

              {/* EMAIL */}

              <div>
                <label className={lc}>Email *</label>

                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={hc}
                  className={ic}
                  placeholder="Enter your valid email address"
                  required
                />
              </div>

              {/* MOBILE */}

              <div>
                <label className={lc}>Mobile *</label>

                <input
                  name="mobile"
                  value={form.mobile}
                  onChange={hc}
                  className={ic}
                  placeholder="Enter your 10 digit mobile number"
                  required
                  maxLength={10}
                />
              </div>

              {/* PASSWORD */}

              <div>
                <label className={lc}>Password *</label>

                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={hc}
                  className={ic}
                  placeholder="••••••••"
                  required
                />

                <p className="text-xs text-gray-400 mt-1">At least 6 characters. {role === "employer" ? "Include uppercase, lowercase, a number and a special character." : "Choose a strong, unique password."}</p>
              </div>

              {/* CONFIRM PASSWORD */}

              <div>
                <label className={lc}>Confirm Password *</label>

                <input
                  name="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={hc}
                  className={ic}
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {/* EMPLOYER SECTION */}

            {role === "employer" && (
              <div className="space-y-4 pt-2 border-t border-gray-700">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                  Company Details
                </p>

                {/* COMPANY NAME */}

                <div>
                  <label className={lc}>Company Name *</label>

                  <input
                    name="companyName"
                    value={form.companyName}
                    onChange={hc}
                    className={ic}
                    placeholder="e.g. HireLoom"
                    required
                    maxLength={100}
                  />
                </div>

                {/* WEBSITE + LOCATION */}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={lc}>Website</label>

                    <input
                      name="companyWebsite"
                      value={form.companyWebsite}
                      onChange={hc}
                      className={ic}
                      placeholder="https://..."
                    />
                  </div>

                  <div>
                    <label className={lc}>Location</label>

                    <input
                      name="companyLocation"
                      value={form.companyLocation}
                      onChange={hc}
                      className={ic}
                      placeholder="City, Country"
                    />
                  </div>
                </div>

                {/* DESCRIPTION */}

                <div>
                  <label className={lc}>Description</label>

                  <textarea
                    name="companyDescription"
                    value={form.companyDescription}
                    onChange={hc}
                    className={ic}
                    rows={3}
                    placeholder="About your company..."
                  />
                </div>
              </div>
            )}

            {/* EMPLOYEE SECTION */}

            {role === "employee" && (
              <div className="space-y-4 pt-2 border-t border-gray-700">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                  Profile Details
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={lc}>Date of Birth</label>

                    <input
                      name="dateOfBirth"
                      type="date"
                      required
                      value={form.dateOfBirth}
                      onChange={hc}
                      className={ic}
                      max={
                        new Date(new Date().setDate(new Date().getDate() - 1))
                          .toISOString()
                          .split("T")[0]
                      }
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      You must be at least 18 years old
                    </p>
                  </div>

                  <div>
                    <label className={lc}>Current Address</label>

                    <input
                      name="currentAddress"
                      value={form.currentAddress}
                      onChange={hc}
                      className={ic}
                      placeholder="City, Country"
                    />
                  </div>
                </div>

                <div>
                  <label className={lc}>Skills (comma-separated)</label>

                  <input
                    name="skills"
                    value={form.skills}
                    onChange={hc}
                    className={ic}
                  />
                </div>

                <div>
                  <label className={lc}>Interest Domains</label>

                  <input
                    name="interestDomains"
                    value={form.interestDomains}
                    onChange={hc}
                    className={ic}
                  />
                </div>
              </div>
            )}

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold text-sm disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          {/* LOGIN */}

          <p className="text-center text-sm text-gray-400 mt-5">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-blue-400 hover:text-blue-300 font-medium"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
