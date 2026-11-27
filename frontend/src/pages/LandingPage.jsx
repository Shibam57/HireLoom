import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Zap, Brain, Shield, ChevronRight, Briefcase } from "lucide-react";
import { BriefcaseBusiness } from "lucide-react";
const LandingPage = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <nav className="border-b border-gray-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div
            className="flex items-center gap-2"
            onClick={() => navigate("/")}
            style={{ cursor: "pointer" }}
          >
            <BriefcaseBusiness className="w-7 h-7 text-blue-400" />
            <span className="text-xl font-bold">HireLoom</span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="text-gray-300 hover:text-white text-sm font-medium"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>
      <section className="py-24 px-6 text-center">
        <div className="max-w-4xl mx-auto">
          {/* <span className="inline-flex items-center gap-2 bg-blue-900/40 border border-blue-700 text-blue-300 px-4 py-1.5 rounded-full text-sm mb-6">
          <Brain className="w-4 h-4" /> AI-Powered Semantic Matching
        </span> */}
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            Find Your Perfect
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
              {" "}
              Career Match
            </span>
          </h1>
          <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto">
            Smart semantic matching that connects the right talent with the
            right opportunities.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/register"
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 px-8 py-3.5 rounded-xl font-semibold text-lg transition-colors"
            >
              Get Started <ChevronRight className="w-5 h-5" />
            </Link>
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 px-8 py-3.5 rounded-xl font-semibold text-lg transition-colors"
            >
              Sign In <Briefcase className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>
      {/* <section className="py-12 px-6 border-y border-gray-700">
      <div className="max-w-4xl mx-auto grid grid-cols-3 gap-8 text-center">
        {[
          ["10K+", "Active Jobs"],
          ["50K+", "Professionals"],
          ["95%", "Match Accuracy"],
        ].map(([v, l]) => (
          <div key={l}>
            <p className="text-3xl font-bold text-blue-400">{v}</p>
            <p className="text-gray-400 mt-1 text-sm">{l}</p>
          </div>
        ))}
      </div>
    </section> */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">
            Why HireLoom?
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Brain,
                title: "Semantic AI Matching",
                desc: '"React Developer" matches "Frontend Engineer". Context-aware, not keyword-dependent.',
                color: "text-blue-400",
                bg: "bg-blue-900/30",
              },
              {
                icon: Shield,
                title: "ATS Resume Scoring",
                desc: "Automated resume analysis gives instant candidate rankings and skill gap insights.",
                color: "text-purple-400",
                bg: "bg-purple-900/30",
              },
              {
                icon: Zap,
                title: "Real-time Notifications",
                desc: "Instant Socket.IO alerts when jobs match your profile or application status changes.",
                color: "text-green-400",
                bg: "bg-green-900/30",
              },
            ].map(({ icon: Icon, title, desc, color, bg }) => (
              <div
                key={title}
                className="bg-gray-800 border border-gray-700 rounded-xl p-6 hover:border-gray-500 transition-colors"
              >
                <div
                  className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center mb-4`}
                >
                  <Icon className={`w-6 h-6 ${color}`} />
                </div>
                <h3 className="text-lg font-semibold mb-2">{title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <footer className="border-t border-gray-700 py-8 px-6 text-center text-gray-500 text-sm">
        © 2026 HireLoom. Connecting Talent with Opportunity.
      </footer>
    </div>
  );
};
export default LandingPage;
