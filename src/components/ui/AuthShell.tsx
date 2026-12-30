import React from 'react';
import { Building2 } from 'lucide-react';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  logoUrl?: string | null;
  primaryColor?: string;
  footerText?: string;
  children: React.ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  logoUrl = '/logo-sf-solution.svg',
  primaryColor = '#0F172A',
  footerText = 'SF Solution • Acesso restrito a usuários autorizados',
  children,
}: AuthShellProps) {
  const resolvedLogo = logoUrl || '/logo-sf-solution.svg';
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2.5">
          {resolvedLogo ? (
            <div className="h-24 max-w-[280px] mx-auto px-4 py-2 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolvedLogo} alt={title} className="max-h-20 w-auto max-w-[250px] object-contain" />
            </div>
          ) : (
            <div
              className="w-11 h-11 mx-auto rounded-xl flex items-center justify-center"
              style={{ backgroundColor: primaryColor }}
            >
              <Building2 className="w-5 h-5 text-sky-400" />
            </div>
          )}
          <div>
            <h1 className="text-lg font-semibold text-slate-900 tracking-tight">{title}</h1>
            {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          {children}
        </div>

        <p className="text-[11px] text-slate-500 text-center">
          {footerText}
        </p>
      </div>
    </div>
  );
}
