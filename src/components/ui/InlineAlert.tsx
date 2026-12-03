import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type AlertVariant = 'success' | 'error' | 'warning' | 'info';

interface InlineAlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_MAP: Record<AlertVariant, { box: string; icon: React.ReactNode }> = {
  success: {
    box: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />,
  },
  error: {
    box: 'bg-rose-50 border-rose-200 text-rose-900',
    icon: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />,
  },
  warning: {
    box: 'bg-amber-50 border-amber-200 text-amber-900',
    icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
  },
  info: {
    box: 'bg-sky-50 border-sky-200 text-sky-900',
    icon: <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />,
  },
};

export function InlineAlert({
  variant = 'info',
  title,
  children,
  onDismiss,
  className = '',
}: InlineAlertProps) {
  const cfg = VARIANT_MAP[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border text-xs ${cfg.box} ${className}`}
    >
      {cfg.icon}
      <div className="flex-1 min-w-0 leading-relaxed">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar mensagem"
          className="p-0.5 rounded hover:bg-black/5 shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
