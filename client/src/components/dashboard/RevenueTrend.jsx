import React, { useState } from 'react';
import Plot from 'react-plotly.js';
import { formatMonth, formatCurrency } from '../../utils/formatters';

export default function RevenueTrend({ data, filterLabel }) {
  const [viewType, setViewType] = useState('area'); // 'area' | 'bar' | 'table'

  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6 flex items-center justify-center h-64">
        <p className="text-slate-450 font-medium">No trend data available</p>
      </div>
    );
  }

  const xLabels = data.map((d) => formatMonth(d.month) || d.month);
  const yValues = data.map((d) => d.revenue || d.total_revenue || 0);

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase">
            Monthly Revenue Pulse
          </h3>
          {filterLabel && (
            <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">
              Filtered: {filterLabel}
            </p>
          )}
        </div>
        
        {/* Toggle view buttons */}
        <div className="flex bg-slate-50 border border-slate-100 rounded-xl p-1 gap-1 shrink-0">
          <button
            onClick={() => setViewType('area')}
            className={`px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase transition-all cursor-pointer border-none ${
              viewType === 'area'
                ? 'bg-white text-sky-600 shadow-sm'
                : 'bg-transparent text-slate-450 hover:text-slate-650'
            }`}
          >
            Area
          </button>
          <button
            onClick={() => setViewType('bar')}
            className={`px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase transition-all cursor-pointer border-none ${
              viewType === 'bar'
                ? 'bg-white text-sky-600 shadow-sm'
                : 'bg-transparent text-slate-450 hover:text-slate-650'
            }`}
          >
            Column
          </button>
          <button
            onClick={() => setViewType('table')}
            className={`px-3.5 py-1.5 rounded-lg text-[10px] font-extrabold uppercase transition-all cursor-pointer border-none ${
              viewType === 'table'
                ? 'bg-white text-sky-600 shadow-sm'
                : 'bg-transparent text-slate-450 hover:text-slate-650'
            }`}
          >
            Table
          </button>
        </div>
      </div>

      <div className="relative h-[280px] mt-6">
        {viewType === 'table' ? (
          <div className="overflow-y-auto h-full max-h-[280px] custom-scrollbar border border-slate-100 rounded-2xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-450 sticky top-0 uppercase font-extrabold tracking-wider border-b border-slate-100 z-10">
                <tr>
                  <th className="px-6 py-3">Month</th>
                  <th className="px-6 py-3 text-right">Revenue Contribution</th>
                </tr>
              </thead>
              <tbody>
                {data.map((d, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3 font-semibold text-slate-700">{formatMonth(d.month) || d.month}</td>
                    <td className="px-6 py-3 text-right font-black text-emerald-600">
                      {formatCurrency(d.revenue || d.total_revenue || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Plot
            data={[
              viewType === 'area'
                ? {
                    type: 'scatter',
                    mode: 'lines+markers',
                    x: xLabels,
                    y: yValues,
                    line: {
                      color: '#1a73e8',
                      width: 2.5,
                      shape: 'spline',
                      smoothing: 1.3,
                    },
                    marker: {
                      color: '#1a73e8',
                      size: 7,
                      line: { color: '#ffffff', width: 1.5 },
                    },
                    fill: 'tozeroy',
                    fillcolor: 'rgba(26, 115, 232, 0.06)',
                    hovertemplate: '<b>%{x}</b><br>Revenue: ₹%{y:,.2f}<extra></extra>',
                  }
                : {
                    type: 'bar',
                    x: xLabels,
                    y: yValues,
                    marker: {
                      color: '#00509d',
                      line: { color: '#ffffff', width: 0.5 },
                    },
                    hovertemplate: '<b>%{x}</b><br>Revenue: ₹%{y:,.2f}<extra></extra>',
                  },
            ]}
            layout={{
              xaxis: {
                tickfont: { size: 9, family: 'Inter, sans-serif', color: '#64748b' },
                gridcolor: '#f8fafc',
                showgrid: true,
                zeroline: false,
              },
              yaxis: {
                gridcolor: '#f1f5f9',
                showgrid: true,
                zeroline: false,
                tickfont: { size: 9, family: 'Inter, sans-serif', color: '#64748b' },
              },
              margin: { t: 10, b: 30, l: 60, r: 10 },
              paper_bgcolor: 'transparent',
              plot_bgcolor: 'transparent',
              height: 280,
              autosize: true,
            }}
            config={{ responsive: true, displayModeBar: false }}
            style={{ width: '100%', height: '100%' }}
          />
        )}
      </div>
    </div>
  );
}
