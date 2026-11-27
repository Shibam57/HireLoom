import React from 'react';
export default function Pagination({ page, pages, onChange, disabled }) {
  if (pages <= 1 && page <= 1) return null;
  return <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-3 mt-6">
    <button className="btn-secondary disabled:opacity-50" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
    <span className="text-sm text-gray-600">Page {page} of {Math.max(1, pages)}</span>
    <button className="btn-secondary disabled:opacity-50" disabled={disabled || page >= pages} onClick={() => onChange(page + 1)}>Next</button>
  </nav>;
}
