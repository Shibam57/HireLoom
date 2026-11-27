import React, { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import EmployerSidebar from "../../components/employer/Sidebar";
import { applicationsAPI, jobsAPI } from "../../services/api";
import Pagination from "../../components/common/Pagination";
import { toast } from "react-toastify";

const JobApplicants = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 0, total: 0 });
  const sequence = useRef(0);
  const [sort, setSort] = useState("-atsScore");
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const fetchData = useCallback(async () => {
    const request = ++sequence.current;
    setLoading(true); setLoadError(false);
    try {
      const [jRes, aRes] = await Promise.all([
        jobsAPI.getJob(jobId),
        applicationsAPI.getJobApplications(jobId, { sort, page, limit: 20 }),
      ]);
      if (request !== sequence.current) return;
      setJob(jRes.data.job);
      setApps(aRes.data.applications); setPagination(aRes.data.pagination);
      setSelected(previous => aRes.data.applications.find(a => a._id === previous?._id) || null);
    } catch {
      if (request === sequence.current) { setLoadError(true); setApps([]); setJob(null); setSelected(null); }
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }, [page, sort, jobId]);

  useEffect(() => { fetchData(); return () => { sequence.current++; }; }, [fetchData]);

  const updateStatus = async (id, status) => {
    if (updating) return;
    setUpdating(true);
    try {
      await applicationsAPI.updateStatus(id, { status });
      toast.success("Updated");
      await fetchData();
    } catch {
      toast.error("Failed");
    } finally { setUpdating(false); }
  };

  const sb = (s) => {
    const m = {
      Pending: "badge-yellow",
      Shortlisted: "badge-blue",
      Hired: "badge-green",
      Rejected: "badge-red",
    };
    return <span className={`badge ${m[s] || "badge-gray"}`}>{s}</span>;
  };

  const ScoreBar = ({ val, color }) => (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-100 rounded-full h-2">
        <div
          className={`h-2 rounded-full ${color}`}
          style={{ width: Math.min(100, val || 0) + "%" }}
        />
      </div>
      <span className="text-xs font-medium w-8">{val || 0}%</span>
    </div>
  );

  return (
    <div className="flex">
      <EmployerSidebar />
      <main className="page-wrapper flex-1 p-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">Applicants: {job?.title}</h1>
            <p className="text-gray-500 text-sm mt-0.5">
              {pagination.total} applicant{pagination.total !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <div className="flex gap-2 mb-6 items-center">
          <span className="text-sm text-gray-600 font-medium">Sort by:</span>
          <button className="btn-secondary" onClick={fetchData} disabled={loading || updating}>Refresh</button>
          {[
            { v: "-atsScore", l: "ATS Score" },
            { v: "-semanticScore", l: "Semantic" },
            { v: "-skillsMatchScore", l: "Skills" },
            { v: "-createdAt", l: "Date" },
          ].map(({ v, l }) => (
            <button
              key={v}
              disabled={updating} onClick={() => { setSort(v); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${sort === v ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}
            >
              {l}
            </button>
          ))}
        </div>
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : loadError ? <div className="card">Could not load applicants. <button className="btn-secondary" onClick={fetchData}>Retry</button></div> : (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              {apps.length === 0 ? (
                <div className="card text-center py-12 text-gray-400">
                  No applicants yet.
                </div>
              ) : (
                apps.map((a) => (
                  <div
                    key={a._id}
                    onClick={() => setSelected(a)}
                    className={`card cursor-pointer transition-all ${selected?._id === a._id ? "ring-2 ring-blue-500" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {a.employee?.fullName?.[0]}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">
                            {a.employee?.fullName || a.applicantDetails?.fullName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {a.employee?.email || a.applicantDetails?.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {sb(a.status)}
                        <a
                          aria-label="Download resume" href={a.resume?.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-600"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                    {a.analysisStatus === "pending" || a.analysisStatus === "failed" ? <p className="mt-3 text-sm text-gray-500">{a.analysisStatus === "pending" ? "Analysis pending — refresh to check again." : "Analysis unavailable"}</p> : <div className="mt-3 grid grid-cols-3 gap-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">ATS Score</p>
                        <ScoreBar val={a.atsScore} color="bg-blue-500" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Semantic</p>
                        <ScoreBar val={a.semanticScore} color="bg-purple-500" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Skills</p>
                        <ScoreBar
                          val={a.skillsMatchScore}
                          color="bg-green-500"
                        />
                      </div>
                    </div>}
                  </div>
                ))
              )}
            </div>
            {selected && (
              <div className="card h-fit sticky top-8">
                {/* <h3 className="font-semibold text-base mb-4 flex items-center gap-2">
                  <Brain className="w-4 h-4 text-purple-600" />
                  AI Analysis
                </h3> */}
                <div className="space-y-4">
                  <p className="text-xs text-gray-500">Analysis source: {selected.analysisSource === "resumeText" ? "Resume text" : "Candidate profile"}. Scores are screening aids, not hiring decisions.</p>
                  <div>
                    <p className="text-xs text-gray-500 mb-1 font-medium">
                      Applicant
                    </p>
                    <p className="font-semibold text-sm">
                      {selected.employee?.fullName || selected.applicantDetails?.fullName}
                    </p>
                  </div>
                  {selected.analysisResult?.extractedSkills?.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-500 mb-2 font-medium">
                        Extracted Skills
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {selected.analysisResult.extractedSkills.map((s) => (
                          <span key={s} className="badge badge-green">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {selected.analysisResult?.missingSkills?.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-500 mb-2 font-medium">
                        Missing Skills
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {selected.analysisResult.missingSkills.map((s) => (
                          <span key={s} className="badge badge-red">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {selected.analysisResult?.recommendations && (
                    <div>
                      <p className="text-xs text-gray-500 mb-1 font-medium">
                        AI Recommendation
                      </p>
                      <p className="text-xs text-gray-700 bg-blue-50 p-2 rounded-lg">
                        {selected.analysisResult.recommendations}
                      </p>
                    </div>
                  )}
                  <div className="pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-500 mb-2 font-medium">
                      Update Status
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {["Pending", "Shortlisted", "Hired", "Rejected"].map(
                        (s) => (
                          <button
                            key={s}
                            onClick={() => updateStatus(selected._id, s)} disabled={updating || selected.status === s}
                            className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${selected.status === s ? "bg-blue-600 text-white" : "bg-gray-50 text-gray-600 hover:bg-gray-100"}`}
                          >
                            {s}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      <Pagination page={page} pages={pagination.pages} onChange={setPage} disabled={loading || updating} />
      </main>
    </div>
  );
};
export default JobApplicants;
