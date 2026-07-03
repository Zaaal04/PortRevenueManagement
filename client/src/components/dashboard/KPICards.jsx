import React from 'react';
import { IndianRupee, Ship, FileText, BarChart } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

export default function KPICards({ totalRevenue, uniqueVessels, billableItems, loading }) {
  // Compute Avg. Revenue per Vessel
  const avgRevenuePerVessel = uniqueVessels > 0 ? (totalRevenue / uniqueVessels) : 0;

  const cards = [
    {
      icon: IndianRupee,
      label: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      color: 'text-sky-650',
      bg: 'bg-sky-50/50',
    },
    {
      icon: Ship,
      label: 'Unique Vessels',
      value: uniqueVessels?.toLocaleString('en-IN') || '0',
      color: 'text-indigo-600',
      bg: 'bg-indigo-50/50',
    },
    {
      icon: FileText,
      label: 'Billable Items',
      value: billableItems?.toLocaleString('en-IN') || '0',
      color: 'text-amber-600',
      bg: 'bg-amber-50/50',
    },
    {
      icon: BarChart,
      label: 'Avg. Revenue / Vessel',
      value: formatCurrency(avgRevenuePerVessel),
      color: 'text-emerald-605',
      bg: 'bg-emerald-50/50',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card) => (
        <div 
          key={card.label} 
          className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-6 hover:shadow-[0_8px_30px_rgba(0,50,100,0.06)] hover:-translate-y-0.5 transition-all duration-300"
        >
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50" />
                <div className="h-3 bg-slate-100 rounded w-20" />
              </div>
              <div className="h-7 bg-slate-100 rounded w-32" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center shrink-0 border border-slate-50`}>
                  <card.icon className={`w-5 h-5 ${card.color}`} />
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {card.label}
                </span>
              </div>
              
              <p className="text-xl font-black text-slate-800 tracking-tight leading-none mb-0">
                {card.value}
              </p>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
