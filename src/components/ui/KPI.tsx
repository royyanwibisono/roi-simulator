import React from 'react';

interface KPIProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: 'blue' | 'gold' | 'green' | 'red' | 'teal' | 'purple';
}

const accentMap = {
  blue: 'border-t-[#2E6BE6]',
  gold: 'border-t-[#C9A227]',
  green: 'border-t-green-600',
  red: 'border-t-red-600',
  teal: 'border-t-teal-600',
  purple: 'border-t-purple-600'
};

export function KPI({ label, value, sub, accent = 'blue' }: KPIProps) {
  return (
    <div className={`bg-white border border-gray-200 rounded-xl shadow-sm p-4 border-t-4 ${accentMap[accent]}`}>
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</div>
      <div className="text-xl font-extrabold text-[#0B1526] mt-1 break-words">{value}</div>
      {sub && <div className="text-xs text-gray-500 mt-1">{sub}</div>}
    </div>
  );
}