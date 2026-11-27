import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, ExternalLink } from 'lucide-react';
import EmployeeSidebar from '../../components/employee/Sidebar';
import { getAllMyApplications } from '../../services/api';
import { toast } from 'react-toastify';

const MyApplications = () => {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    let active = true;
    getAllMyApplications().then(apps => { if (active) setApps(apps); }).catch(() => { if (active) toast.error("Failed to load applications"); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = filter ? apps.filter(a=>a.status===filter) : apps;
  const sb = s => { const m={Pending:'badge-yellow',Shortlisted:'badge-blue',Hired:'badge-green',Rejected:'badge-red'}; return <span className={`badge ${m[s]||'badge-gray'}`}>{s}</span>; };

  return (
    <div className="flex">
      <EmployeeSidebar />
      <main className="page-wrapper flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6">My Applications</h1>
        <div className="flex gap-2 mb-6 flex-wrap">
          {['','Pending','Shortlisted','Hired','Rejected'].map(s => (
            <button key={s} onClick={() => setFilter(s)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter===s?'bg-purple-600 text-white':'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{s||'All'} {!s && '('+apps.length+')'}</button>
          ))}
        </div>
        {loading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"/></div>
        : filtered.length === 0 ? <div className="card text-center py-12 text-gray-400">No applications found. <Link to="/employee/jobs" className="text-blue-600 hover:underline">Find jobs</Link></div>
        : (
          <div className="space-y-4">
            {filtered.map(a => (
              <div key={a._id} className="card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold">{a.job?.title}</h3>
                      {sb(a.status)}
                    </div>
                    <p className="text-sm text-blue-600 font-medium">{a.job?.companyName}</p>
                    <p className="text-xs text-gray-500 mt-1">{a.job?.location} · {a.job?.workMode} · {a.job?.employmentType}</p>
                    <p className="text-xs text-gray-400 mt-2">Applied: {new Date(a.createdAt).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    {a.resume?.url && <a href={a.resume.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600"><FileText className="w-3.5 h-3.5"/>Resume</a>}
                    {a.job?._id && <Link to={'/employee/jobs/' + a.job._id} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"><ExternalLink className="w-3.5 h-3.5"/>View Job</Link>}
                  </div>
                </div>
                {a.status !== 'Pending' && (
                  <div className={`mt-3 pt-3 border-t border-gray-100 text-xs ${a.status==='Hired'?'text-green-600':a.status==='Shortlisted'?'text-blue-600':a.status==='Rejected'?'text-red-500':'text-gray-500'}`}>
                    {a.status==='Hired' && '🎉 Congratulations! You have been hired.'}
                    {a.status==='Shortlisted' && '⭐ You have been shortlisted! Expect to hear soon.'}
                    {a.status==='Rejected' && 'Not selected this time. Keep applying!'}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
export default MyApplications;
