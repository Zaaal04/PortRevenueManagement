import React, { useState, useEffect } from 'react';
import { Shield, Loader2, Search } from 'lucide-react';
import api from '../../api/client';

export default function AccessLog() {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function fetchLog() {
      setLoading(true);
      try {
        const res = await api.get('/admin/access-log');
        if (!cancelled) {
          setEntries(res.data.data || res.data.entries || res.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Failed to load access log.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchLog();
    return () => { cancelled = true; };
  }, []);

  const filteredEntries = entries.filter((entry) => {
    const name = (entry['User/VCN'] || entry.entity_name || entry.entityName || '').toLowerCase();
    const role = (entry['Type'] || entry.role || '').toLowerCase();
    const pin = (entry['Current PIN'] || entry.pin || '').toLowerCase();
    const term = search.toLowerCase();
    return name.includes(term) || role.includes(term) || pin.includes(term);
  });

  return (
    <div className="kpi-card p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl bg-copa-navy/10 flex items-center justify-center">
          <Shield className="w-6 h-6 text-copa-navy" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-800">Access Control Registry</h2>
          <p className="text-sm text-gray-500">Generated entity credentials overview</p>
        </div>
      </div>

      {/* Search Input */}
      {!loading && !error && entries.length > 0 && (
        <div className="relative max-w-md mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            className="copa-input pl-11"
            placeholder="Search by agent name, VCN, role, or PIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-copa-navy" />
          <span className="ml-3 text-sm text-gray-500">Loading access log...</span>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm font-medium">
          {error}
        </div>
      ) : entries.length === 0 ? (
        <p className="text-center py-8 text-gray-400 font-medium">No entries found</p>
      ) : filteredEntries.length === 0 ? (
        <p className="text-center py-8 text-gray-400 font-medium">No matching records found for "{search}"</p>
      ) : (
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider text-gray-500">
                  Entity Name
                </th>
                <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider text-gray-500">
                  Role
                </th>
                <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wider text-gray-500">
                  PIN
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry, idx) => (
                <tr
                  key={idx}
                  className={`border-b border-gray-50 hover:bg-copa-navy/5 transition-colors ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {entry['User/VCN'] || entry.entity_name || entry.entityName || ''}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-copa-navy/10 text-copa-navy">
                      {entry['Type'] || entry.role || ''}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-gray-600">
                    {entry['Current PIN'] || entry.pin || ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
