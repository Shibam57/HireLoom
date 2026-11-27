import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { analysisScore } from "../../utils/format";
import EmployerSidebar from '../../components/employer/Sidebar';
import { applicationsAPI } from '../../services/api';
import Pagination from "../../components/common/Pagination";
import { toast } from 'react-toastify';

const Applications = () => {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 0, total: 0 });
  const sequence = useRef(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetch = useCallback(async () => {
    const request = ++sequence.current;
    setLoading(true); setLoadError(false);
    try {
      const res = await applicationsAPI.getEmployerApplications({ status: statusFilter || undefined, limit: 20, page });
      if (request !== sequence.current) return;
      setApps(res.data.applications); setPagination(res.data.pagination);
      if (page > Math.max(1, res.data.pagination.pages)) setPage(Math.max(1, res.data.pagination.pages));
    } catch { if (request === sequence.current) { setLoadError(true); setApps([]); } }
    finally { if (request === sequence.current) setLoading(false); }
  }, [page, statusFilter]);

  useEffect(() => { fetch(); return () => { sequence.current++; }; }, [fetch]);

  const updateStatus = async (id, status) => {
    if (updatingId) return;
    setUpdatingId(id);
    try { await applicationsAPI.updateStatus(id, { status }); toast.success('Status updated'); await fetch(); }
    catch { toast.error('Failed to update'); }
    finally { setUpdatingId(null); }
  };

  const sb = s => { const m={Pending:'badge-yellow',Shortlisted:'badge-blue',Hired:'badge-green',Rejected:'badge-red'}; return <span className={`badge ${m[s]||'badge-gray'}`}>{s}</span>; };

  return (
    <div className="flex">
      <EmployerSidebar />
      <main className="page-wrapper flex-1 p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">All Applications</h1>
          <p className="text-gray-500 mt-1">{pagination.total} application{pagination.total!==1?'s':''}</p>
        </div>
        <div className="flex gap-2 mb-6 flex-wrap">
          {['','Pending','Shortlisted','Hired','Rejected'].map(s => (
            <button key={s} disabled={!!updatingId} onClick={() => { setStatusFilter(s); setPage(1); }} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${statusFilter===s?'bg-blue-600 text-white':'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{s||'All'}</button>
          ))}
        </div>
        {loading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"/></div>
        : loadError ? <div className="card">Could not load applications. <button className="btn-secondary" onClick={fetch}>Retry</button></div> : apps.length === 0 ? <div className="card text-center py-12 text-gray-400">No applications found.</div>
        : (
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Applicant','Job','ATS','Semantic','Skills','Status','Action'].map(h => <th key={h} className="text-left px-4 py-3 font-semibold text-gray-600 text-xs uppercase tracking-wide">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {apps.map(a => (
                  <tr key={a._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{a.employee?.fullName || a.applicantDetails?.fullName}</p>
                      <p className="text-xs text-gray-500">{a.employee?.email || a.applicantDetails?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 text-xs">{a.job?.title}</p>
                      <p className="text-xs text-gray-500">{a.job?.location}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold text-sm ${a.atsScore>=75?'text-green-600':a.atsScore>=50?'text-yellow-600':'text-red-600'}`}>
                        {analysisScore(a, 'atsScore')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold text-sm ${a.semanticScore>=70?'text-green-600':a.semanticScore>=40?'text-yellow-600':'text-gray-500'}`}>
                        {analysisScore(a, 'semanticScore')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-600">{analysisScore(a, 'skillsMatchScore')}</span>
                    </td>
                    <td className="px-4 py-3">{sb(a.status)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {a.job?._id && <Link to={"/employer/applications/job/" + a.job._id} className="text-blue-600 text-xs underline">View</Link>}
                        <select value={a.status} onChange={e => updateStatus(a._id, e.target.value)} disabled={!!updatingId}
                          className="text-xs border border-gray-200 rounded px-2 py-1 bg-white text-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500">
                          {['Pending','Shortlisted','Hired','Rejected'].map(s => <option key={s}>{s}</option>)}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      <Pagination page={page} pages={pagination.pages} onChange={setPage} disabled={loading || !!updatingId} />
      </main>
    </div>
  );
};
export default Applications;
