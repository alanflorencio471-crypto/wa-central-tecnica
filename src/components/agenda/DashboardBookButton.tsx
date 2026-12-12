'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarPlus } from 'lucide-react';
import { QuickBookClassModal } from './QuickBookClassModal';

export function DashboardBookButton({
  segment,
  label = 'Agendar Aula',
  variant = 'primary',
}: {
  segment?: string | null;
  label?: string;
  variant?: 'primary' | 'outline';
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          variant === 'primary'
            ? 'h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition'
            : 'h-9 px-3.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 transition'
        }
      >
        <CalendarPlus className="w-3.5 h-3.5" />
        {label}
      </button>

      <QuickBookClassModal
        open={open}
        onClose={() => setOpen(false)}
        segment={segment}
        onBooked={() => {
          router.refresh();
        }}
      />
    </>
  );
}
