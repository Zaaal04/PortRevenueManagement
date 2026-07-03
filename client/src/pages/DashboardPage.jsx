import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import Sidebar from '../components/layout/Sidebar';
import KPICards from '../components/dashboard/KPICards';
import FilterBanner from '../components/dashboard/FilterBanner';
import VesselDonut from '../components/dashboard/VesselDonut';
import CommodityBar from '../components/dashboard/CommodityBar';
import RevenueTrend from '../components/dashboard/RevenueTrend';
import LedgerTable from '../components/ledger/LedgerTable';
import CredentialForm from '../components/security/CredentialForm';
import DatasetUpload from '../components/admin/DatasetUpload';
import AccessLog from '../components/admin/AccessLog';
import CPAIChat from '../components/chat/CPAIChat';
import { formatCurrency } from '../utils/formatters';
import Plot from 'react-plotly.js';
import { 
  Search, 
  Bell, 
  HelpCircle, 
  Calendar, 
  FileSpreadsheet, 
  Download, 
  ShieldAlert, 
  AlertTriangle,
  AlertCircle,
  FileText,
  Ship,
  TrendingUp,
  Anchor,
  LogOut
} from 'lucide-react';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'Admin';

  const [datasets, setDatasets] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // string identifier matching Sidebar navigation
  const [drillFilter, setDrillFilter] = useState(null);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [noDataWarning, setNoDataWarning] = useState(null);
  const [showNoDataModal, setShowNoDataModal] = useState(false);
  const [noDataModalYear, setNoDataModalYear] = useState('');
  
  // Profile Popover States & Ref
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const profileRef = useRef(null);

  // Click outside to close profile popover
  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
        setShowLogoutConfirm(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Data states
  const [kpis, setKpis] = useState({ totalRevenue: 0, uniqueVessels: 0, billableItems: 0 });
  const [vesselMix, setVesselMix] = useState([]);
  const [commoditySplit, setCommoditySplit] = useState([]);
  const [monthlyTrend, setMonthlyTrend] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [rawLoading, setRawLoading] = useState(false);

  // Fetch datasets on mount
  useEffect(() => {
    let cancelled = false;
    async function loadDatasets() {
      try {
        const res = await api.get('/data/datasets');
        const ds = res.data.datasets || [];
        if (!cancelled) {
          setDatasets(ds);
          if (ds.length > 0 && !selectedDataset) {
            setSelectedDataset(ds[0]);
          }
        }
      } catch {
        if (!cancelled) setDatasets([]);
      }
    }
    loadDatasets();
    return () => { cancelled = true; };
  }, []);

  // Fetch full raw dataset rows ONLY when selectedDataset changes (heavy query)
  useEffect(() => {
    if (!selectedDataset) return;
    let cancelled = false;
    async function loadRawRows() {
      setRawLoading(true);
      try {
        const res = await api.get(`/data/${encodeURIComponent(selectedDataset)}`);
        if (!cancelled) {
          const rows = res.data.data || [];
          setRawRows(rows);
          if (rows.length === 0 && user?.role !== 'Admin') {
            setNoDataWarning(`No data was found for Agent/VCN: "${user?.username}" in the financial year "${selectedDataset}".`);
            setShowNoDataModal(true);
            setNoDataModalYear(selectedDataset);
          } else {
            setNoDataWarning(null);
            setShowNoDataModal(false);
          }
        }
      } catch (err) {
        console.error('Failed to load raw rows:', err);
        if (!cancelled) setRawRows([]);
      } finally {
        if (!cancelled) setRawLoading(false);
      }
    }
    loadRawRows();
    return () => { cancelled = true; };
  }, [selectedDataset, user]);

  // Fetch all analytics data (KPIs, mixes, splits, trends - fast aggregated queries)
  const fetchAnalyticsData = useCallback(async () => {
    if (!selectedDataset) return;
    setDataLoading(true);

    const params = {};
    if (drillFilter?.field === 'Vessel Type') params.vesselType = drillFilter.value;
    if (drillFilter?.field === 'Commodity Group') params.commodityGroup = drillFilter.value;

    try {
      const [kpiRes, vesselRes, commodityRes, trendRes] = await Promise.all([
        api.get(`/data/${encodeURIComponent(selectedDataset)}/kpis`, { params }),
        api.get(`/data/${encodeURIComponent(selectedDataset)}/vessel-mix`),
        api.get(`/data/${encodeURIComponent(selectedDataset)}/commodity-split`, { params }),
        api.get(`/data/${encodeURIComponent(selectedDataset)}/monthly-trend`, { params }),
      ]);

      setKpis({
        totalRevenue: kpiRes.data.totalRevenue || 0,
        uniqueVessels: kpiRes.data.uniqueVessels || 0,
        billableItems: kpiRes.data.billableItems || 0,
      });
      setVesselMix(vesselRes.data.data || []);
      setCommoditySplit(commodityRes.data.data || []);
      setMonthlyTrend(trendRes.data.data || []);
    } catch (err) {
      console.error('Analytics fetching failed:', err);
      setKpis({ totalRevenue: 0, uniqueVessels: 0, billableItems: 0 });
      setVesselMix([]);
      setCommoditySplit([]);
      setMonthlyTrend([]);
    } finally {
      setDataLoading(false);
    }
  }, [selectedDataset, drillFilter]);

  useEffect(() => {
    fetchAnalyticsData();
  }, [fetchAnalyticsData]);

  // Tab switching side effects
  function handleTabChange(tabId) {
    setActiveTab(tabId);
  }

  // Drill down filter handlers
  function handleDrill(field, value) {
    setDrillFilter({ field, value });
    setActiveTab('overview'); // bring user back to overview to inspect filtered charts
  }

  function handleResetFilter() {
    setDrillFilter(null);
  }

  function handleDatasetChange(ds) {
    setSelectedDataset(ds);
    setDrillFilter(null);
    setNoDataWarning(null);
    setShowNoDataModal(false);
  }

  function handleDatasetReload() {
    api.get('/data/datasets').then((res) => {
      const ds = res.data.datasets || [];
      setDatasets(ds);
      if (ds.length > 0 && !ds.includes(selectedDataset)) {
        setSelectedDataset(ds[0]);
      }
    });
  }

  // Generate date ranges dynamically based on dataset monthly trends
  function getDynamicDateRange() {
    if (!monthlyTrend || monthlyTrend.length === 0) {
      return 'Jan 1, 2021 - Dec 31, 2022';
    }
    const dates = monthlyTrend
      .map((t) => new Date(t.month))
      .filter((d) => !isNaN(d.getTime()))
      .sort((a, b) => a - b);
    if (dates.length === 0) return 'Jan 1, 2021 - Dec 31, 2022';

    const start = dates[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const end = dates[dates.length - 1].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${start} - ${end}`;
  }

  // CSV Exporter for Reports tab
  function downloadCSV(dataArray, filename) {
    if (dataArray.length === 0) return;
    const headers = Object.keys(dataArray[0]).join(',');
    const rows = dataArray.map((row) =>
      Object.values(row)
        .map((val) => {
          const str = String(val ?? '');
          return str.includes(',') ? `"${str.replace(/"/g, '""')}"` : str;
        })
        .join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent([headers, ...rows].join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Client-side in-memory filter matching the active drillFilter
  const filteredRawRows = rawRows.filter((row) => {
    if (!drillFilter) return true;
    if (drillFilter.field === 'Vessel Type' && row['Vessel Type'] !== drillFilter.value) return false;
    if (drillFilter.field === 'Commodity Group' && row['Commodity Group'] !== drillFilter.value) return false;
    return true;
  });

  // 1. Berth Allocation aggregations (Analytics tab)
  const berthData = {};
  filteredRawRows.forEach((row) => {
    const berth = row.Berth || 'Shore/Land-Based';
    const rev = Math.abs(parseFloat(row.Revenue)) || 0;
    berthData[berth] = (berthData[berth] || 0) + rev;
  });
  const berthLabels = Object.keys(berthData).sort((a, b) => berthData[b] - berthData[a]).slice(0, 10);
  const berthValues = berthLabels.map((l) => berthData[l]);

  // 2. Vessel Statistics aggregations (Vessels tab)
  const [vesselSearch, setVesselSearch] = useState('');
  const vesselStats = {};
  filteredRawRows.forEach((row) => {
    const name = row['Vessel Name'] || 'No Vessel (Shore-Based)';
    const type = row['Vessel Type'] || 'Shore/Land-Based Services';
    const rev = Math.abs(parseFloat(row.Revenue)) || 0;
    const vcn = row.VCN;
    if (!vesselStats[name]) {
      vesselStats[name] = { name, type, revenue: 0, vcns: new Set() };
    }
    vesselStats[name].revenue += rev;
    if (vcn) vesselStats[name].vcns.add(vcn);
  });
  const filteredVessels = Object.values(vesselStats)
    .filter((v) => v.name.toLowerCase().includes(vesselSearch.toLowerCase()))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 12);
  const maxVesselRevenue = filteredVessels.length > 0 ? filteredVessels[0].revenue : 1;

  // 3. Tariff Splits & Agent Clearances aggregations (Revenue tab)
  const chargeData = {};
  const agentData = {};
  filteredRawRows.forEach((row) => {
    const charge = row['Charge Name'] || 'General Service';
    const agent = row['Party Name'] || 'Unknown Party';
    const rev = Math.abs(parseFloat(row.Revenue)) || 0;

    chargeData[charge] = (chargeData[charge] || 0) + rev;
    agentData[agent] = (agentData[agent] || 0) + rev;
  });
  const topCharges = Object.entries(chargeData).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const topAgents = Object.entries(agentData).sort((a, b) => b[1] - a[1]).slice(0, 10);

  // 4. Alerts scanner (Alerts tab)
  const alertsList = [];
  filteredRawRows.forEach((row) => {
    const rev = Math.abs(parseFloat(row.Revenue)) || 0;
    const charge = row['Charge Name'] || '';
    const vcn = row.VCN || '';
    const vessel = row['Vessel Name'] || 'Unknown Vessel';
    const invoiceNo = row['Invoice No.'] || '';

    if (rev > 2500000) {
      alertsList.push({
        id: `val-${invoiceNo}-${rev}`,
        type: 'critical',
        title: 'High-Value Invoice Generated',
        desc: `High transaction billing detected for Vessel ${vessel} (VCN: ${vcn}) totaling ${formatCurrency(rev)}.`,
        time: row['Invoice Date'] ? new Date(row['Invoice Date']).toLocaleDateString() : 'Active Session',
      });
    }

    if (charge.toLowerCase().includes('demurrage') && rev > 100000) {
      alertsList.push({
        id: `dem-${invoiceNo}-${rev}`,
        type: 'warning',
        title: 'Demurrage Fee Notice',
        desc: `Excess storage demurrage fees charged to Vessel ${vessel} (Invoice No: ${invoiceNo}) amounting to ${formatCurrency(rev)}.`,
        time: row['Invoice Date'] ? new Date(row['Invoice Date']).toLocaleDateString() : 'Active Session',
      });
    }
  });
  const activeAlerts = alertsList.slice(0, 12);

  const filterLabel = drillFilter
    ? `${drillFilter.field}: ${drillFilter.value}`
    : 'All Data';

  const displayName = user?.username === 'Port_Admin' ? 'Admin' : (user?.username || 'User');
  const dateRangeString = getDynamicDateRange();

  return (
    <div className="flex min-h-screen bg-[#f8fafc] font-sans antialiased text-slate-800">
      {/* Redesigned Sidebar */}
      <Sidebar
        datasets={datasets}
        selectedDataset={selectedDataset}
        onSelectDataset={handleDatasetChange}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />

      {/* Main Container Workspace */}
      <div className="flex-1 ml-[280px] flex flex-col min-h-screen">
        
        {/* Topbar Header */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-100 px-8 flex items-center justify-end shadow-[0_1px_3px_rgba(0,0,0,0.015)]">
          {/* Action links */}
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowHelpModal(true)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
            >
              <HelpCircle className="w-5 h-5" />
            </button>

            <div className="w-px h-6 bg-slate-150" />

            {/* Profile Avatar Popover Container */}
            <div className="relative" ref={profileRef}>
              <button 
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowLogoutConfirm(false);
                }}
                className="w-9 h-9 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white font-extrabold text-xs shadow-md border border-white hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0 select-none"
              >
                {isAdmin ? 'PA' : (user?.username?.substring(0, 2).toUpperCase() || 'US')}
              </button>

              {/* Popover Card */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-3 w-64 bg-white border border-slate-100 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.1)] p-5 z-30 animate-fade-in">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white font-extrabold text-xs shadow-sm border border-white shrink-0">
                      {isAdmin ? 'PA' : (user?.username?.substring(0, 2).toUpperCase() || 'US')}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-800 truncate leading-tight">
                        {displayName}
                      </p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider truncate mt-0.5">
                        {user?.role === 'Admin' ? 'Administrator' : (user?.role || 'Guest')}
                      </p>
                    </div>
                  </div>

                  <div className="h-px bg-slate-100 mb-4" />

                  {/* Dynamic Logout / Confirm UI */}
                  {!showLogoutConfirm ? (
                    <button
                      onClick={() => setShowLogoutConfirm(true)}
                      className="w-full flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 font-bold py-2.5 px-4 rounded-xl text-xs transition-colors cursor-pointer border border-rose-200/50"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out Session
                    </button>
                  ) : (
                    <div className="space-y-2 bg-rose-50/50 p-3 rounded-2xl border border-rose-150 animate-pulse-fast">
                      <p className="text-[10px] font-bold text-rose-750 text-center uppercase tracking-wide">
                        Confirm Session Exit?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={logout}
                          className="flex-1 bg-rose-600 hover:bg-rose-750 text-white font-bold py-1.5 rounded-lg text-[10px] shadow-sm transition-colors border-none cursor-pointer"
                        >
                          Yes, Logout
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowLogoutConfirm(false)}
                          className="flex-1 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 font-bold py-1.5 rounded-lg text-[10px] transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dashboard Work Area */}
        <main className="flex-1 p-8 pb-24 overflow-y-auto">
          
          {/* Header row */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none">
                {activeTab === 'overview' ? `Welcome back, ${displayName}` : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
              </h2>
              <p className="text-slate-450 text-xs font-semibold mt-1.5">
                {activeTab === 'overview' 
                  ? "Here's what's happening at Cochin Port" 
                  : `Active Dataset: ${selectedDataset}`}
              </p>
            </div>
          </div>

          {/* Premium Alert/Notification Banner for No Data */}
          {noDataWarning && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-800 shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <span className="font-extrabold block">Data Not Available</span>
                <span className="font-medium mt-0.5 block">{noDataWarning}</span>
              </div>
              <button 
                onClick={() => setNoDataWarning(null)} 
                className="text-amber-500 hover:text-amber-700 transition-colors text-xs font-extrabold uppercase bg-transparent border-none cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Dynamic Tab Panes */}
          <div className="mt-6">
            
            {/* 1. OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <FilterBanner drillFilter={drillFilter} onReset={handleResetFilter} />
                <KPICards
                  totalRevenue={kpis.totalRevenue}
                  uniqueVessels={kpis.uniqueVessels}
                  billableItems={kpis.billableItems}
                  loading={dataLoading}
                />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <VesselDonut
                    data={vesselMix}
                    datasetName={selectedDataset}
                    onSliceClick={handleDrill}
                  />
                  <CommodityBar
                    data={commoditySplit}
                    filterLabel={filterLabel}
                    onBarClick={handleDrill}
                  />
                </div>
                <RevenueTrend data={monthlyTrend} filterLabel={filterLabel} />
              </div>
            )}

            {/* 2. ANALYTICS TAB (Detailed custom charts) */}
            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
                    <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase mb-4">
                      Berth Allocation Distribution (Ranked)
                    </h3>
                    <div className="h-[280px]">
                      <Plot
                        data={[
                          {
                            type: 'bar',
                            x: berthLabels,
                            y: berthValues,
                            marker: { color: '#00509d' },
                            hovertemplate: 'Berth: %{x}<br>Revenue: ₹%{y:,.2f}<extra></extra>',
                          }
                        ]}
                        layout={{
                          xaxis: { tickfont: { size: 9, family: 'Inter, sans-serif', color: '#64748b' }, gridcolor: '#f8fafc' },
                          yaxis: { gridcolor: '#f1f5f9', tickfont: { size: 9, family: 'Inter, sans-serif', color: '#64748b' } },
                          margin: { t: 10, b: 30, l: 60, r: 10 },
                          paper_bgcolor: 'transparent',
                          plot_bgcolor: 'transparent',
                          height: 280,
                          autosize: true,
                        }}
                        config={{ responsive: true, displayModeBar: false }}
                        style={{ width: '100%', height: '100%' }}
                      />
                    </div>
                  </div>

                  <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
                    <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase mb-4">
                      Berth Revenue Proportions
                    </h3>
                    <div className="h-[280px]">
                      <Plot
                        data={[
                          {
                            type: 'pie',
                            labels: berthLabels,
                            values: berthValues,
                            hole: 0.55,
                            marker: { colors: ['#003366', '#14506e', '#00509d', '#ff7f0e', '#2ca02c', '#d62728', '#bcbd22'] },
                            textinfo: 'none',
                            hovertemplate: '<b>Berth %{label}</b><br>Revenue: ₹%{value:,.2f}<extra></extra>',
                          }
                        ]}
                        layout={{
                          showlegend: true,
                          legend: { font: { size: 9.5, family: 'Inter, sans-serif' } },
                          margin: { t: 10, b: 10, l: 10, r: 10 },
                          paper_bgcolor: 'transparent',
                          plot_bgcolor: 'transparent',
                          height: 280,
                          autosize: true,
                        }}
                        config={{ responsive: true, displayModeBar: false }}
                        style={{ width: '100%', height: '100%' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
                  <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase mb-4">
                    Cumulative Invoicing Timeline
                  </h3>
                  <div className="h-[260px]">
                    <Plot
                      data={[
                        {
                          type: 'scatter',
                          mode: 'lines',
                          x: monthlyTrend.map(t => new Date(t.month)),
                          y: monthlyTrend.reduce((acc, t, i) => {
                            const prev = i > 0 ? acc[i - 1] : 0;
                            acc.push(prev + (t.revenue || 0));
                            return acc;
                          }, []),
                          line: { color: '#ff7f0e', width: 3 },
                          fill: 'tozeroy',
                          fillcolor: 'rgba(255, 127, 14, 0.05)',
                        }
                      ]}
                      layout={{
                        xaxis: { gridcolor: '#f8fafc', tickfont: { size: 9, color: '#64748b' } },
                        yaxis: { gridcolor: '#f1f5f9', tickfont: { size: 9, color: '#64748b' } },
                        margin: { t: 10, b: 30, l: 60, r: 10 },
                        paper_bgcolor: 'transparent',
                        plot_bgcolor: 'transparent',
                        height: 260,
                        autosize: true,
                      }}
                      config={{ responsive: true, displayModeBar: false }}
                      style={{ width: '100%', height: '100%' }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. VESSELS TAB (Dynamic vessel registries) */}
            {activeTab === 'vessels' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="relative w-80">
                    <input
                      type="text"
                      className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                      placeholder="Search vessels by name..."
                      value={vesselSearch}
                      onChange={(e) => setVesselSearch(e.target.value)}
                    />
                    <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  </div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Showing top results
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredVessels.map((v) => (
                    <div 
                      key={v.name} 
                      className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
                    >
                      <div className="flex items-start justify-between gap-4 mb-4">
                        <div className="min-w-0">
                          <h4 className="font-black text-slate-800 truncate text-sm" title={v.name}>
                            {v.name}
                          </h4>
                          <span className="inline-block text-[9px] bg-slate-50 text-slate-400 border border-slate-100 font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider mt-1.5">
                            {v.type}
                          </span>
                        </div>
                        <span className="text-[9px] bg-sky-50 text-sky-700 border border-sky-100 font-extrabold px-2 py-1 rounded-lg shrink-0">
                          {v.vcns.size} voyages
                        </span>
                      </div>

                      <div className="space-y-2.5 mt-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px]">Revenue contribution</span>
                          <span className="font-black text-slate-700">{formatCurrency(v.revenue)}</span>
                        </div>
                        {/* Dynamic Progress indicator */}
                        <div className="h-1.5 bg-slate-50 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-sky-400 to-sky-600 rounded-full transition-all duration-500" 
                            style={{ width: `${(v.revenue / maxVesselRevenue) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. REVENUE TAB (Tariff & Clearance split) */}
            {activeTab === 'revenue' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Charge type breakdowns */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
                  <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase mb-4">
                    Top Tariffs & Charges
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-450 border-b border-slate-100">
                          <th className="px-4 py-2.5 text-left font-bold uppercase tracking-wider">Charge Name</th>
                          <th className="px-4 py-2.5 text-right font-bold uppercase tracking-wider">Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topCharges.map(([charge, rev], idx) => (
                          <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-3 font-semibold text-slate-750">{charge}</td>
                            <td className="px-4 py-3 text-right font-black text-emerald-600">{formatCurrency(rev)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Agent allocations */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
                  <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase mb-4">
                    Top Clearance Shipping Agents
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-450 border-b border-slate-100">
                          <th className="px-4 py-2.5 text-left font-bold uppercase tracking-wider">Agent / Party Name</th>
                          <th className="px-4 py-2.5 text-right font-bold uppercase tracking-wider">Total Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topAgents.map(([party, rev], idx) => (
                          <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-3 font-semibold text-slate-750 truncate max-w-[200px]" title={party}>
                              {party}
                            </td>
                            <td className="px-4 py-3 text-right font-black text-indigo-650">{formatCurrency(rev)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 5. LEDGER TAB */}
            {activeTab === 'ledger' && (
              <LedgerTable 
                dataset={selectedDataset} 
                drillFilter={drillFilter} 
              />
            )}

            {/* 6. REPORTS TAB (Functioning CSV exporters) */}
            {activeTab === 'reports' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Card 1: Ledger CSV */}
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6 flex flex-col justify-between hover:shadow-md transition-all duration-300">
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center mb-4 border border-sky-100 shrink-0">
                        <FileSpreadsheet className="w-5 h-5 text-sky-600" />
                      </div>
                      <h4 className="font-black text-slate-800 text-sm mb-2">Invoice Ledger Log</h4>
                      <p className="text-slate-450 text-[11px] leading-relaxed mb-6">
                        Exports the full filtered spreadsheet logs including VCN details, vessel names, and tariff charges.
                      </p>
                    </div>
                    <button 
                      onClick={() => downloadCSV(filteredRawRows, `${selectedDataset}_ledger_export.csv`)}
                      className="w-full flex items-center justify-center gap-2 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold py-2.5 px-4 rounded-xl border border-sky-200 text-xs transition-colors shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                  </div>

                  {/* Card 2: Vessel Registry CSV */}
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6 flex flex-col justify-between hover:shadow-md transition-all duration-300">
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center mb-4 border border-indigo-100 shrink-0">
                        <Ship className="w-5 h-5 text-indigo-600" />
                      </div>
                      <h4 className="font-black text-slate-800 text-sm mb-2">Vessels Performance Report</h4>
                      <p className="text-slate-450 text-[11px] leading-relaxed mb-6">
                        Contains detailed rankings of vessels by total invoicing contributions and voyage counts.
                      </p>
                    </div>
                    <button 
                      onClick={() => {
                        const vesselExport = Object.values(vesselStats).map(v => ({
                          'Vessel Name': v.name,
                          'Vessel Type': v.type,
                          'Voyages/VCNs': v.vcns.size,
                          'Total Revenue Contribution': v.revenue
                        }));
                        downloadCSV(vesselExport, `${selectedDataset}_vessels_export.csv`);
                      }}
                      className="w-full flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold py-2.5 px-4 rounded-xl border border-indigo-200 text-xs transition-colors shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 7. ALERTS TAB (Scanning log) */}
            {activeTab === 'alerts' && (
              <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
                <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase mb-6 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-red-500" />
                  Active System Alerts Log
                </h3>

                <div className="space-y-4">
                  {activeAlerts.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 font-medium">
                      No critical alerts reported for active year.
                    </div>
                  ) : (
                    activeAlerts.map((alert, idx) => (
                      <div 
                        key={alert.id || idx} 
                        className={`flex items-start gap-4 p-4 rounded-2xl border transition-all ${
                          alert.type === 'critical' 
                            ? 'bg-rose-50/20 border-rose-100/50 hover:bg-rose-50/45' 
                            : 'bg-amber-50/20 border-amber-100/50 hover:bg-amber-50/45'
                        }`}
                      >
                        <div className="shrink-0 mt-0.5">
                          {alert.type === 'critical' ? (
                            <AlertCircle className="w-5 h-5 text-red-500" />
                          ) : (
                            <AlertTriangle className="w-5 h-5 text-amber-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-4">
                            <h5 className="text-xs font-black text-slate-800 leading-none">
                              {alert.title}
                            </h5>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider shrink-0">
                              {alert.time}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">
                            {alert.desc}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 8. SETTINGS TAB */}
            {activeTab === 'settings' && <CredentialForm />}

            {/* 9. CONTROL PANEL TAB */}
            {activeTab === 'control-panel' && (
              <div className="space-y-6">
                {isAdmin ? (
                  <>
                    <DatasetUpload onSuccess={handleDatasetReload} />
                    <AccessLog />
                  </>
                ) : (
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex items-center gap-4 p-8">
                    <ShieldAlert className="w-8 h-8 text-amber-500 shrink-0" />
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">Access Restricted</h3>
                      <p className="text-gray-500 mt-1 text-xs font-medium">
                        The Control Panel is restricted to Port Authority Admins. Contact your
                        administrator for access.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </main>
      </div>

      {/* Floating CPAI Chat assistant */}
      <CPAIChat />

      {/* Help Modal Overlay */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-[0_25px_60px_rgba(0,0,0,0.15)] max-w-lg w-full p-8 relative overflow-hidden">
            
            {/* Header decor */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-sky-500 to-indigo-600" />
            
            <div className="flex items-center gap-3 mb-6 mt-2">
              <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center border border-sky-100 shrink-0">
                <HelpCircle className="w-5.5 h-5.5 text-sky-600" />
              </div>
              <div>
                <h3 className="font-black text-slate-800 text-base leading-none">
                  Port Authority Help & Support
                </h3>
                <p className="text-slate-450 text-[10px] font-bold tracking-wider uppercase mt-1">
                  Active Session Guide
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs text-slate-600 leading-relaxed">
              <p>
                Welcome to the **Cochin Port Authority Data Analytics Portal**. Here are a few tips to help you navigate:
              </p>
              <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex gap-2">
                  <span className="font-bold text-sky-600 shrink-0">📊</span>
                  <p><strong>Interactive Filtering:</strong> Click on any slice of the Vessel Type Donut chart or a bar on the Commodity Split chart to drill down. Reset via the banner above the KPI cards.</p>
                </div>
                <div className="flex gap-2">
                  <span className="font-bold text-sky-600 shrink-0">🔍</span>
                  <p><strong>Global Search:</strong> Type in the top bar to search all Ledger logs. You will be automatically redirected to the Ledger view.</p>
                </div>
                <div className="flex gap-2">
                  <span className="font-bold text-sky-600 shrink-0">💬</span>
                  <p><strong>CPAI Virtual Assistant:</strong> Use the floating widget in the bottom-right for instant answers regarding wharfage, demurrage, access PINs, and Excel ingestion guidelines.</p>
                </div>
              </div>
              <p className="text-[10px] text-slate-450 font-medium">
                For administrative issues or database reset requests, please email us at <span className="font-bold text-slate-500">support@cochinport.gov.in</span>.
              </p>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={() => setShowHelpModal(false)}
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 px-6 rounded-xl shadow-md transition-colors"
              >
                Got it, thanks!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* No Data Modal Overlay */}
      {showNoDataModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-[0_25px_60px_rgba(0,0,0,0.15)] max-w-md w-full p-8 relative overflow-hidden text-center">
            {/* Header decor */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-500 to-orange-600" />
            
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-4 mt-2">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
            
            <h3 className="font-black text-slate-800 text-base leading-none mb-3">
              Data Not Available
            </h3>
            
            <p className="text-xs text-slate-500 leading-relaxed mb-6">
              No operational or invoice records were found for your account (<strong>{user?.username}</strong>) in the financial year <strong>{noDataModalYear}</strong>.
            </p>

            <button
              onClick={() => setShowNoDataModal(false)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3 px-6 rounded-xl shadow-md transition-colors border-none cursor-pointer"
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
