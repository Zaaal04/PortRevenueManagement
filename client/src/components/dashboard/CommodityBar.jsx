import React from 'react';
import Plot from 'react-plotly.js';

export default function CommodityBar({ data, filterLabel, onBarClick }) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6 flex items-center justify-center h-80">
        <p className="text-slate-400 font-medium">No commodity data available</p>
      </div>
    );
  }

  // Sort ascending by revenue for horizontal bar
  const sorted = [...data].sort(
    (a, b) => (a.revenue || a.total_revenue || 0) - (b.revenue || b.total_revenue || 0)
  );
  const labels = sorted.map((d) => d.commodityGroup || d.commodity_group || 'Unknown');
  const values = sorted.map((d) => d.revenue || d.total_revenue || 0);

  function handleClick(event) {
    if (event.points && event.points.length > 0) {
      const label = event.points[0].label || event.points[0].y;
      if (label && onBarClick) {
        onBarClick('Commodity Group', label);
      }
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase">
          Commodity Split ({filterLabel})
        </h3>
        <span className="text-[10px] text-sky-600 font-bold tracking-wide cursor-pointer hover:underline uppercase">
          View all
        </span>
      </div>

      <div className="relative h-[310px]">
        <Plot
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: labels,
              x: values,
              marker: {
                color: '#0a1c3e',
                line: { width: 0 },
              },
              hovertemplate: '<b>%{y}</b><br>Revenue: ₹%{x:,.2f}<extra></extra>',
              textposition: 'none',
            },
          ]}
          layout={{
            xaxis: {
              gridcolor: '#f1f5f9',
              showgrid: false, // hide vertical lines to match mockup clean style
              zeroline: false,
              tickfont: { size: 9.5, family: 'Inter, sans-serif', color: '#64748b' },
            },
            yaxis: {
              automargin: true,
              showgrid: true, // show clean horizontal guidelines
              gridcolor: '#f8fafc',
              tickfont: { size: 9.5, family: 'Inter, sans-serif', color: '#64748b' },
            },
            margin: { t: 10, b: 30, l: 110, r: 10 },
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            height: 310,
            bargap: 0.25,
            autosize: true,
          }}
          config={{ responsive: true, displayModeBar: false }}
          style={{ width: '100%', height: '100%' }}
          onClick={handleClick}
        />
      </div>
    </div>
  );
}
