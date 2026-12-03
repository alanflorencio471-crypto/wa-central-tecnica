import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  metrics?: React.ReactNode;
}

export function PageHeader({ title, description, actions, metrics }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-slate-900 tracking-tight truncate">
          {title}
        </h1>
        {description && (
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {(metrics || actions) && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {metrics}
          {actions}
        </div>
      )}
    </div>
  );
}
