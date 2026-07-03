import React from 'react';
import { 
  Anchor, 
  LayoutDashboard, 
  BarChart3, 
  Ship, 
  IndianRupee, 
  FileSpreadsheet, 
  FileText, 
  Settings, 
  Sliders,
  User,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ 
  datasets, 
  selectedDataset, 
  onSelectDataset, 
  activeTab,
  onTabChange
}) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'vessels', label: 'Vessels', icon: Ship },
    { id: 'revenue', label: 'Revenue', icon: IndianRupee },
    { id: 'ledger', label: 'Ledger', icon: FileSpreadsheet },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  if (isAdmin) {
    menuItems.push({ id: 'control-panel', label: 'Control Panel', icon: Sliders });
  }

  // Get user profile details
  const displayName = user?.username === 'Port_Admin' ? 'Port Admin' : (user?.username || 'Port User');
  const displayRole = user?.role === 'Admin' ? 'Administrator' : (user?.role || 'Guest');

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[280px] bg-[#0a1c3e] text-white flex flex-col z-30 shadow-[4px_0_24px_rgba(0,0,0,0.15)] select-none">
      {/* Logo & Branding */}
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white overflow-hidden flex items-center justify-center shadow-sm border border-white/10 shrink-0">
            <img src="/cpt.jpg" alt="Cochin Port Authority Logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight leading-none text-white">
              Cochin Port
            </h1>
            <p className="text-[10px] text-sky-400 font-bold tracking-wider uppercase mt-1">
              Data Analytics
            </p>
          </div>
        </div>
      </div>

      <div className="h-px bg-white/5 mx-6 mb-4" />

      {/* Sleek Dataset Selector */}
      <div className="px-6 pb-4">
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
          Active Dataset
        </label>
        <div className="relative">
          <select
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500 appearance-none cursor-pointer hover:bg-white/10 transition-all"
            value={selectedDataset}
            onChange={(e) => onSelectDataset(e.target.value)}
            style={{
              backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%2338bdf8' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
              backgroundPosition: 'right 0.75rem center',
              backgroundRepeat: 'no-repeat',
              backgroundSize: '1.25em 1.25em',
              paddingRight: '2.5rem',
            }}
          >
            {datasets.map((ds) => (
              <option key={ds} value={ds} className="text-slate-900 font-medium bg-white" style={{ color: '#0f172a' }}>
                {ds}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="h-px bg-white/5 mx-6 mb-4" />

      {/* Navigation Menu */}
      <div className="flex-1 px-4 overflow-y-auto custom-scrollbar space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold tracking-wide transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-lg shadow-sky-950/45'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className={`w-4.5 h-4.5 transition-transform duration-250 ${isActive ? 'scale-110' : 'opacity-80'}`} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Profile Footer */}
      <div className="p-4 border-t border-white/5 bg-[#07132a]">
        <div className="flex items-center bg-white/5 rounded-2xl p-3 border border-white/5 gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center border border-sky-500/20 text-sky-400 font-bold shrink-0">
            {isAdmin ? (
              <ShieldCheck className="w-5.5 h-5.5" />
            ) : (
              <User className="w-5.5 h-5.5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black text-white truncate leading-tight">
              {displayName}
            </p>
            <p className="text-[9px] text-slate-450 font-bold uppercase tracking-wider truncate mt-0.5">
              {displayRole}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
