import React from 'react';
import Plot from 'react-plotly.js';

const COLORS = [
  '#003366', '#14506e', '#00509d', '#ff7f0e', '#2ca02c',
  '#d62728', '#9467bd', '#8c564b', '#e377c2', '#7f7f7f',
  '#bcbd22', '#17becf', '#1f77b4', '#ff9896', '#98df8a',
];

export default function VesselDonut({ data, datasetName, onSliceClick }) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6 flex items-center justify-center h-80">
        <p className="text-slate-400 font-medium">No vessel data available</p>
      </div>
    );
  }

  const labels = data.map((d) => d.vesselType || d.vessel_type || 'Unknown');
  const values = data.map((d) => d.revenue || d.total_revenue || 0);

  // Compute percentages for legend labels
  const total = values.reduce((sum, val) => sum + val, 0);
  const legendLabels = labels.map((lbl, idx) => {
    const percent = total > 0 ? ((values[idx] / total) * 100).toFixed(1) : 0;
    return `${lbl} (${percent}%)`;
  });

  function handleClick(event) {
    if (event.points && event.points.length > 0) {
      const label = event.points[0].label;
      if (label && onSliceClick) {
        // Strip percentage suffix like " (38.3%)" to pass clean filter keyword
        const baseLabel = label.split(' (')[0];
        onSliceClick('Vessel Type', baseLabel);
      }
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-black text-slate-800 tracking-tight uppercase">
          Vessel Type Mix
        </h3>
        <span className="text-[10px] bg-slate-50 text-slate-400 font-bold px-2.5 py-1 rounded-lg">
          {datasetName || 'Active Year'}
        </span>
      </div>
      
      <div className="relative h-[310px]">
        <Plot
          data={[
            {
              type: 'pie',
              labels: legendLabels,
              values,
              hole: 0.6,
              domain: { x: [0, 0.65] },
              marker: { colors: COLORS.slice(0, labels.length) },
              textinfo: 'none', // clean donut without text clutters inside slice
              hovertemplate: '<b>%{label}</b><br>Revenue: ₹%{value:,.2f}<extra></extra>',
              pull: 0.01,
            },
          ]}
          layout={{
            showlegend: true,
            legend: {
              orientation: 'v',
              x: 0.68,
              y: 0.5,
              xanchor: 'left',
              yanchor: 'middle',
              font: { size: 10.5, family: 'Inter, sans-serif', color: '#475569' },
              itemmargin: { b: 5 },
            },
            margin: { t: 10, b: 10, l: 0, r: 0 },
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            height: 310,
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
