import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, ToggleLeft, ToggleRight, Users } from 'lucide-react';
import EmployerSidebar from '../../components/employer/Sidebar';
import { jobsAPI } from '../../services/api';
import { toast } from 'react-toastify';

const EmployerJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchJobs = async () => {
    try {
      const res = await jobsAPI.getMyJobs({ status: statusFilter || undefined, limit: 50 });
      setJobs(res.data.jobs);
    } catch { toast.error('Failed to load jobs'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchJobs(); }, [statusFilter]);

  const handleDelete = async id => {
    if (!window.confirm('Delete this job?')) return;
    try { await jobsAPI.deleteJob(id); toast.success('Deleted'); fetchJobs(); }
    catch { toast.error('Failed to delete'); }
  };

  const handleToggle = async id => {
    try { await jobsAPI.toggleStatus(id); fetchJobs(); toast.success('Status updated'); }
    catch { toast.error('Failed to update'); }
  };

  return (
    <div className="flex">
      <EmployerSidebar />
      <main className="page-wrapper flex-1 p-8">
        <div className="flex items-center justify-between mb-6">
          <div><h1 className="text-2xl font-bold">My Jobs</h1><p className="text-gray-500 mt-1">{jobs.length} job{jobs.length!==1?'s':''} posted</p></div>
          <Link to="/employer/jobs/post" className="btn-primary flex items-center gap-2"><Plus className="w-4 h-4"/>Post New Job</Link>
        </div>
        <div className="flex gap-2 mb-6">
          {['','Active','Closed'].map(s => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${statusFilter===s?'bg-blue-600 text-white':'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {s||'All'}
            </button>
          ))}
        </div>
        {loading ? <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"/></div>
        : jobs.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-gray-500 mb-4">No jobs found.</p>
            <Link to="/employer/jobs/post" className="btn-primary">Post Your First Job</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map(job => (
              <div key={job._id} className="card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap mb-1">
                      <h3 className="text-base font-semibold">{job.title}</h3>
                      <span className={`badge ${job.status==='Active'?'badge-green':'badge-gray'}`}>{job.status}</span>
                      <span className="badge badge-blue">{job.workMode}</span>
                    </div>
                    <p className="text-sm text-gray-500 mb-2">{job.location} · {job.employmentType} · {job.experienceRequired}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {job.skills?.slice(0,5).map(s => <span key={s} className="badge badge-blue">{s}</span>)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Link to={'/employer/applications/job/' + job._id} className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-xs font-medium hover:bg-purple-100 transition-colors">
                      <Users className="w-3.5 h-3.5"/>{job.applicantCount} Apps
                    </Link>
                    <Link to={'/employer/jobs/edit/' + job._id} className="p-2 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-600 transition-colors"><Edit className="w-4 h-4"/></Link>
                    <button onClick={() => handleToggle(job._id)} className={`p-2 rounded-lg transition-colors ${job.status==='Active'?'bg-yellow-50 text-yellow-600 hover:bg-yellow-100':'bg-green-50 text-green-600 hover:bg-green-100'}`}>
                      {job.status==='Active'?<ToggleRight className="w-4 h-4"/>:<ToggleLeft className="w-4 h-4"/>}
                    </button>
                    <button onClick={() => handleDelete(job._id)} className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"><Trash2 className="w-4 h-4"/></button>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                  <span>Posted {new Date(job.createdAt).toLocaleDateString()}</span>
                  {job.deadline && <span>Deadline: {new Date(job.deadline).toLocaleDateString()}</span>}
                  {job.salaryRange?.min && <span> ₹{job.salaryRange.min.toLocaleString()} - ₹{job.salaryRange.max?.toLocaleString()}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
export default EmployerJobs;
