import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ChevronDown } from 'lucide-react';
import EmployerSidebar from '../../components/employer/Sidebar';
import { applicationsAPI } from '../../services/api';
import { toast } from 'react-toastify';

const Applications = () => {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetch = async () => {
    try {
      const res = await applicationsAPI.getEmployerApplications({ status: statusFilter || undefined });
      setApps(res.data.applications);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [statusFilter]);

  const updateStatus = async (id, status) => {
    setUpdatingId(id);
    try { await applicationsAPI.updateStatus(id, { status }); toast.success('Status updated'); fetch(); }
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
          <p className="text-gray-500 mt-1">{apps.length} application{apps.length!==1?'s':''}</p>
        </div>
        <div className="flex gap-2 mb-6 flex-wrap">
          {['','Pending','Shortlisted','Hired','Rejected'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${statusFilter===s?'bg-blue-600 text-white':'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{s||'All'}</button>
          ))}
        </div>
        {loading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"/></div>
        : apps.length === 0 ? <div className="card text-center py-12 text-gray-400">No applications found.</div>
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
                      <p className="font-medium text-gray-900">{a.employee?.fullName}</p>
                      <p className="text-xs text-gray-500">{a.employee?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 text-xs">{a.job?.title}</p>
                      <p className="text-xs text-gray-500">{a.job?.location}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold text-sm ${a.atsScore>=75?'text-green-600':a.atsScore>=50?'text-yellow-600':'text-red-600'}`}>
                        {a.atsScore > 0 ? a.atsScore+'%' : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold text-sm ${a.semanticScore>=70?'text-green-600':a.semanticScore>=40?'text-yellow-600':'text-gray-500'}`}>
                        {a.semanticScore > 0 ? a.semanticScore+'%' : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-600">{a.skillsMatchScore > 0 ? a.skillsMatchScore+'%' : '—'}</span>
                    </td>
                    <td className="px-4 py-3">{sb(a.status)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {/* <Link to={'/employer/applications/' + a._id} className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Eye className="w-4 h-4"/></Link> */}
                        <select value={a.status} onChange={e => updateStatus(a._id, e.target.value)} disabled={updatingId===a._id}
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
      </main>
    </div>
  );
};
export default Applications;
