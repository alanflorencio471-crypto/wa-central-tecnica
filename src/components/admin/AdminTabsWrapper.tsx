'use client';

import { useState } from 'react';
import { Users, BookOpen, Wrench } from 'lucide-react';

interface AdminTabsWrapperProps {
  teamPanel: React.ReactNode;
  manualsPanel: React.ReactNode;
  catalogPanel: React.ReactNode;
  teamCount: number;
  manualsCount: number;
}

export function AdminTabsWrapper({
  teamPanel,
  manualsPanel,
  catalogPanel,
  teamCount,
  manualsCount,
}: AdminTabsWrapperProps) {
  const [tab, setTab] = useState<'team' | 'manuals' | 'catalog'>('team');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('team')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
            tab === 'team'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Equipe & Acessos ({teamCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('manuals')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
            tab === 'manuals'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Manuais PDF ({manualsCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
            tab === 'catalog'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Erros, Modelos & Checklists</span>
        </button>
      </div>

      {tab === 'team' && teamPanel}
      {tab === 'manuals' && manualsPanel}
      {tab === 'catalog' && catalogPanel}
    </div>
  );
}
