import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, Clock, Bookmark, Zap } from "lucide-react";

/**
 * JobCard
 * New props (both optional, fully backward compatible):
 *  - index: number   -> staggers the entrance animation when rendering a list
 */
const JobCard = ({ job, onSave, isSaved, showMatch, index = 0 }) => {
  const navigate = useNavigate();
  const [justSaved, setJustSaved] = useState(false);

  const fmt = (n) =>
    n
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(n)
      : null;

  const salary =
    job.salaryRange?.min && job.salaryRange?.max
      ? fmt(job.salaryRange.min) + " - " + fmt(job.salaryRange.max)
      : job.salaryRange?.min
        ? fmt(job.salaryRange.min) + "+"
        : null;

  const handleSave = (e) => {
    e.stopPropagation();
    onSave(job._id);
    if (!isSaved) {
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 500);
    }
  };

  return (
    <div
      className="anim-fade-up card group relative cursor-pointer overflow-hidden
                 transition-all duration-300 ease-out
                 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-900/5
                 hover:border-blue-200 active:translate-y-0 active:shadow-sm"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      onClick={() => navigate("/employee/jobs/" + job._id)}
    >
      {/* left accent bar — reflects status, brightens on hover */}
      <span
        className={`absolute left-0 top-0 h-full w-[3px] transition-all duration-300
          ${job.status === "Active" ? "bg-green-400 group-hover:bg-green-500" : "bg-gray-300"}
          group-hover:w-[4px]`}
      />

      <div className="flex items-start justify-between gap-3 pl-1.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <Link
              to={"/employee/jobs/" + job._id}
              className="text-base font-semibold text-gray-900 transition-colors line-clamp-1
                         group-hover:text-blue-600"
              onClick={(e) => e.stopPropagation()}
            >
              {job.title}
            </Link>
            {showMatch && job.matchScore > 0 && (
              <span
                className="inline-flex items-center gap-1 bg-green-100 text-green-700 text-xs
                           font-medium px-2 py-0.5 rounded-full transition-transform duration-200
                           group-hover:scale-105"
              >
                <Zap className="w-3 h-3 anim-soft-pulse" fill="currentColor" />
                {job.matchScore}% match
              </span>
            )}
          </div>

          <p className="text-sm font-medium text-blue-600 mb-2">{job.companyName}</p>

          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 mb-3">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {job.location}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {job.employmentType}
            </span>
            {salary && <span className="flex items-center gap-1 font-medium text-gray-600">{salary}</span>}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(job.skills || []).slice(0, 5).map((s, i) => (
              <span
                key={s}
                className="badge badge-blue transition-transform duration-200 hover:scale-105"
                style={{ transitionDelay: `${i * 15}ms` }}
              >
                {s}
              </span>
            ))}
            {job.skills?.length > 5 && (
              <span className="badge badge-gray">+{job.skills.length - 5}</span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <span
            className={`badge transition-transform duration-200 group-hover:scale-105 ${
              job.workMode === "Remote"
                ? "badge-green"
                : job.workMode === "Hybrid"
                  ? "badge-purple"
                  : "badge-gray"
            }`}
          >
            {job.workMode}
          </span>

          {onSave && (
            <button
              onClick={handleSave}
              aria-label={isSaved ? "Remove from saved jobs" : "Save job"}
              className={`relative p-1.5 rounded-lg transition-all duration-200 active:scale-90
                ${
                  isSaved
                    ? "text-blue-600 bg-blue-50"
                    : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                }`}
            >
              <Bookmark
                className={`w-4 h-4 transition-transform duration-300 ${justSaved ? "anim-pop-in" : ""}`}
                fill={isSaved ? "currentColor" : "none"}
              />
              {justSaved && (
                <span className="absolute inset-0 rounded-lg bg-blue-400/30 anim-pop-in" />
              )}
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between pl-1.5">
        <span className="text-xs text-gray-400">
          {new Date(job.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
        <span className={`badge ${job.status === "Active" ? "badge-green" : "badge-gray"}`}>
          {job.status}
        </span>
      </div>
    </div>
  );
};

export default JobCard;
