import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { loginUser, clearError } from "../../redux/slices/authSlice";
import { toast } from "react-toastify";
import { Zap, Eye, EyeOff } from "lucide-react";
import { BriefcaseBusiness } from "lucide-react";

const LoginPage = () => {
  const [role, setRole] = useState("employee");
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    loading,
    error,
    isAuthenticated,
    role: userRole,
  } = useSelector((s) => s.auth);

  useEffect(() => {
    if (isAuthenticated)
      navigate("/" + userRole + "/dashboard", { replace: true });
  }, [isAuthenticated]);
  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const r = await dispatch(loginUser({ role, data: form }));
    if (!r.error) {
      toast.success("Welcome back!");
      navigate("/" + role + "/dashboard");
    }
  };

  const ic =
    "w-full px-3 py-2.5 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm";
  const lc = "block text-sm font-medium text-gray-300 mb-1.5";

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4"
          onClick={()=> navigate('/')}
          style={{cursor:"pointer"}}
          >
            <BriefcaseBusiness className="w-7 h-7 text-blue-400" />
            <span className="text-2xl font-bold text-white">HireLoom</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Sign In</h1>
        </div>
        <div className="bg-gray-800 rounded-2xl border border-gray-700 p-8">
          <div className="flex bg-gray-700 rounded-lg p-1 mb-6">
            {["employee", "employer"].map((r) => (
              <button
                key={r}
                onClick={() => setRole(r)}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-all capitalize ${role === r ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"}`}
              >
                {r}
              </button>
            ))}
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={lc}>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={ic}
                placeholder="Enter your registered email"
                required
              />
            </div>
            <div>
              <label className={lc}>Password</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className={ic + " pr-10"}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <div className="flex justify-end">
                  <p
                    to="/forgot-password"
                    className="text-blue-400 hover:text-blue-300 text-sm font-medium ml-40"
                  >
                    Forgot password?{" "}
                  </p>
                </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-semibold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <p className="text-center text-sm text-gray-400 mt-5">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="text-blue-400 hover:text-blue-300 font-medium"
            >
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
export default LoginPage;
