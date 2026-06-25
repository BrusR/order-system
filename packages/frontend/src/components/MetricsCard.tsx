import React from 'react';

interface MetricsCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
}

export function MetricsCard({ title, value, icon }: MetricsCardProps) {
  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="flex items-center gap-3">
        {icon && <div className="text-gray-500">{icon}</div>}
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}
