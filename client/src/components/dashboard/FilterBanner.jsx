import React from 'react';
import { Filter, X } from 'lucide-react';

export default function FilterBanner({ drillFilter, onReset }) {
  if (!drillFilter) return null;

  return (
    <div className="flex items-center justify-between bg-copa-navy/5 border border-copa-navy/15 rounded-xl px-5 py-3">
      <div className="flex items-center gap-3">
        <Filter className="w-4 h-4 text-copa-navy" />
        <span className="text-sm font-semibold text-copa-navy">
          Active Filter:
        </span>
        <span className="inline-flex items-center px-3 py-1 rounded-lg bg-copa-navy text-white text-xs font-bold">
          {drillFilter.field}: {drillFilter.value}
        </span>
      </div>
      <button
        onClick={onReset}
        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all duration-200"
      >
        <X className="w-3.5 h-3.5" />
        🔄 Reset Global Filters
      </button>
    </div>
  );
}
