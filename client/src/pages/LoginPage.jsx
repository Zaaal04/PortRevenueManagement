import React, { useState, useEffect, useRef } from 'react';
import { Anchor, Lock, User, LogIn, Loader2, ChevronDown, Search } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const [level, setLevel] = useState('Admin');
  const [options, setOptions] = useState([]);
  const [selectedEntity, setSelectedEntity] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);

  // Search combobox state
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchOptions() {
      setLoadingOptions(true);
      setOptions([]);
      setSelectedEntity('');
      setSearchTerm('');
      setIsOpen(false);
      try {
        const res = await api.get(`/auth/login-options/${level}`);
        if (!cancelled) {
          const opts = res.data.options || [];
          setOptions(opts);
          if (opts.length > 0) {
            setSelectedEntity(opts[0]);
            setSearchTerm(level === 'Admin' ? opts[0] : '');
          }
        }
      } catch {
        if (!cancelled) setOptions([]);
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }

    fetchOptions();
    return () => { cancelled = true; };
  }, [level]);

  // Click outside to close dropdown handler
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Determine the entity to submit
    let entityToSubmit = selectedEntity;
    if (level === 'Admin') {
      entityToSubmit = 'Port_Admin';
    } else {
      // For Agent / VCN, make sure the search term maps to a valid option
      const trimmedSearch = searchTerm.trim();
      const exactMatch = options.find(opt => opt.toLowerCase() === trimmedSearch.toLowerCase());
      if (exactMatch) {
        entityToSubmit = exactMatch;
      } else {
        setError(`Please select a valid ${level} from the list.`);
        return;
      }
    }

    if (!password.trim()) {
      setError('Password or PIN is required.');
      return;
    }

    setSubmitting(true);
    try {
      await login(level, entityToSubmit, password);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  // Filter options based on search query
  const filteredOptions = options.filter(opt =>
    opt.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden bg-slate-900">
      {/* Background Port Image - Stretched Fully */}
      <img
        src="/login_port_side.png"
        alt="Cochin Port Terminal"
        className="absolute inset-0 w-full h-full object-cover"
      />
      {/* Cinematic blue-navy gradient overlay to tie branding colors and readibility together */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#003366]/90 via-[#003366]/60 to-[#14506e]/20" />
      <div className="absolute inset-0 bg-slate-900/10" />

      {/* Centered Overlaid Login Card */}
      <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-[32px] shadow-[0_30px_70px_rgba(0,30,60,0.4)] p-10 border border-white/40 relative z-10">
        
        {/* Branding & Logo Header */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 rounded-full bg-white overflow-hidden flex items-center justify-center shadow-md border border-slate-100 mb-3">
            <img src="/cpt.jpg" alt="Cochin Port Authority Logo" className="w-full h-full object-cover" />
          </div>
          <h2 className="text-xl font-black text-[#003366] text-center tracking-tight leading-none">
            Cochin Port Authority
          </h2>
          <p className="text-sky-600 font-bold text-xs tracking-wide mt-1">
            Data Analytics
          </p>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent mb-6" />

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Access Level */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
              Access Level
            </label>
            <select
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              disabled={submitting}
            >
              <option value="Admin">Admin</option>
              <option value="Agent/Party">Agent/Party</option>
              <option value="Single Invoice">Single Invoice</option>
            </select>
          </div>

          {/* Searchable Entity Selector */}
          <div className="relative" ref={containerRef}>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
              {level === 'Admin' ? 'Admin Account' : 'Search & Select'}
            </label>

            {level === 'Admin' ? (
              <input
                type="text"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 text-sm cursor-not-allowed"
                value="Port_Admin"
                disabled
              />
            ) : (
              <div className="relative">
                <input
                  type="text"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all pr-10"
                  placeholder={`Enter name or number...`}
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setIsOpen(true);
                  }}
                  onFocus={(e) => {
                    setIsOpen(true);
                    e.target.select();
                  }}
                  disabled={submitting || loadingOptions}
                />
                <button
                  type="button"
                  onClick={() => setIsOpen(!isOpen)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                  disabled={submitting || loadingOptions}
                >
                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Options List */}
                {isOpen && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-slate-100 rounded-xl shadow-xl max-h-48 overflow-y-auto custom-scrollbar">
                    {loadingOptions ? (
                      <div className="px-4 py-3 text-sm text-slate-400 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-[#003366]" />
                        Loading options...
                      </div>
                    ) : filteredOptions.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-slate-400">
                        No matches found
                      </div>
                    ) : (
                      filteredOptions.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSelectedEntity(opt);
                            setSearchTerm(opt);
                            setIsOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-slate-50 ${
                            selectedEntity === opt
                              ? 'bg-sky-50 text-sky-700 font-semibold'
                              : 'text-slate-600'
                          }`}
                        >
                          {opt}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
              Password / PIN
            </label>
            <input
              type="password"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
              placeholder="Enter password or PIN"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-150 rounded-xl p-3 text-red-600 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="w-full bg-[#1a73e8] hover:bg-[#1557b0] transition-colors text-white font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 mt-4 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={submitting || loadingOptions}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Secure Login
              </>
            )}
          </button>
        </form>

        <p className="text-center text-[10px] text-slate-400 mt-5 font-semibold uppercase tracking-wider">
          Protected with encryption
        </p>
      </div>
    </div>
  );
}
