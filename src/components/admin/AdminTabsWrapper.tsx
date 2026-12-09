'use client';

import { useEffect, useState } from 'react';
import { Users, BookOpen, Wrench } from 'lucide-react';
import { useTenant } from '@/components/tenant/TenantProvider';
import { getSegmentConfig } from '@/lib/segments';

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
  const { tenant } = useTenant();
  const showHvacTabs = getSegmentConfig(tenant?.segment).showHvacKnowledgeBase;
  const [tab, setTab] = useState<'team' | 'manuals' | 'catalog'>('team');

  useEffect(() => {
    if (!showHvacTabs) {
      setTab('team');
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const t = params.get('tab');
    if (t === 'team' || t === 'manuals' || t === 'catalog') {
      setTab(t);
    }
  }, [showHvacTabs]);

  if (!showHvacTabs) {
    return <div className="space-y-4">{teamPanel}</div>;
  }

  function selectTab(next: 'team' | 'manuals' | 'catalog') {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', next);
    window.history.replaceState({}, '', url.toString());
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => selectTab('team')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition ${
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
          onClick={() => selectTab('manuals')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition ${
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
          onClick={() => selectTab('catalog')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition ${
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
