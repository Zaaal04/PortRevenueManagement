import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../../api/client';
import { formatCurrency, formatDate } from '../../utils/formatters';

const PAGE_SIZE = 25;

const COLUMNS = [
  { key: 'VCN', label: 'VCN' },
  { key: 'Vessel Name', label: 'Vessel Name' },
  { key: 'Vessel Type', label: 'Vessel Type' },
  { key: 'Berth', label: 'Berth' },
  { key: 'Commodity Group', label: 'Commodity Group' },
  { key: 'Commodity', label: 'Commodity' },
  { key: 'Party Name', label: 'Party Name' },
  { key: 'Invoice No.', label: 'Invoice No.' },
  { key: 'Invoice Date', label: 'Invoice Date' },
  { key: 'Charge Name', label: 'Charge Name' },
  { key: 'Revenue', label: 'Revenue' },
];

export default function LedgerTable({ dataset, drillFilter }) {
  const [allRows, setAllRows] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);

  const fetchData = useCallback(async (searchTerm) => {
    if (!dataset) return;
    setLoading(true);

    const params = {};
    if (searchTerm) params.search = searchTerm;
    if (drillFilter?.field === 'Vessel Type') params.vesselType = drillFilter.value;
    if (drillFilter?.field === 'Commodity Group') params.commodityGroup = drillFilter.value;

    try {
      const res = await api.get(`/data/${encodeURIComponent(dataset)}`, { params });
      const dataRows = res.data.data || [];
      setAllRows(dataRows);
      setTotalRows(dataRows.length);
    } catch {
      setAllRows([]);
      setTotalRows(0);
    } finally {
      setLoading(false);
    }
  }, [dataset, drillFilter]);

  useEffect(() => {
    setPage(1);
    fetchData(search);
  }, [dataset, drillFilter]);

  function handleSearchChange(e) {
    const val = e.target.value;
    setSearch(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      fetchData(val);
    }, 400);
  }

  const displayedRows = allRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));

  function renderCellValue(row, col) {
    const val = row[col.key];
    if (col.key === 'Revenue') return formatCurrency(val);
    if (col.key === 'Invoice Date') return formatDate(val);
    return val ?? '';
  }

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          className="copa-input pl-11"
          placeholder="Search ledger records..."
          value={search}
          onChange={handleSearchChange}
        />
      </div>

      {/* Table Container */}
      <div className="kpi-card p-0 overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-copa-navy text-white">
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider whitespace-nowrap"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {COLUMNS.map((col) => (
                      <td key={col.key} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 rounded w-20" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : displayedRows.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="text-center py-12 text-gray-400 font-medium">
                    No records found
                  </td>
                </tr>
              ) : (
                displayedRows.map((row, idx) => (
                  <tr
                    key={idx}
                    className={`border-b border-gray-50 hover:bg-copa-navy/5 transition-colors ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                    }`}
                  >
                    {COLUMNS.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 whitespace-nowrap ${
                          col.key === 'Revenue' ? 'font-semibold text-emerald-700' : 'text-gray-700'
                        }`}
                      >
                        {renderCellValue(row, col)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-6 py-4 bg-gray-50/50 border-t border-gray-100">
          <p className="text-sm text-gray-500">
            Showing <span className="font-semibold text-gray-700">{Math.min((page - 1) * PAGE_SIZE + 1, totalRows)}</span>
            –<span className="font-semibold text-gray-700">{Math.min(page * PAGE_SIZE, totalRows)}</span>
            {' '}of <span className="font-semibold text-gray-700">{totalRows.toLocaleString()}</span> records
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <span className="text-sm text-gray-500 px-2">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
