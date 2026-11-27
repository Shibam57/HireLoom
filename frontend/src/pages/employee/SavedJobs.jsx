import React, { useEffect, useState } from "react";
import EmployeeSidebar from "../../components/employee/Sidebar";
import JobCard from "../../components/common/JobCard";
import { employeeAPI } from "../../services/api";
import { toast } from "react-toastify";
import { Bookmark } from "lucide-react";

const SavedJobs = () => {
  const [saved, setSaved] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    try {
      const res = await employeeAPI.getSavedJobs();
      setSaved(res.data.savedJobs);
      setSavedIds(res.data.savedJobs.map((j) => j._id));
    } catch {
      toast.error("Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  const handleSave = async (id) => {
    try {
      await employeeAPI.saveJob(id);
      fetch();
    } catch {
      toast.error("Failed");
    }
  };

  return (
    <div className="flex">
      <EmployeeSidebar />
      <main className="page-wrapper flex-1 p-8">
        <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Bookmark className="w-6 h-6 text-purple-600" />
          Saved Jobs
        </h1>
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
          </div>
        ) : saved.length === 0 ? (
          <div className="card text-center py-12 text-gray-400">
            No saved jobs yet.
          </div>
        ) : (
          <div className="space-y-4">
            {saved.map((j) => (
              <JobCard
                key={j._id}
                job={j}
                onSave={handleSave}
                isSaved={savedIds.includes(j._id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
export default SavedJobs;
