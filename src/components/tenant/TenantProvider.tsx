'use client';

import React, { createContext, useContext, useEffect } from 'react';
import type { OrganizationSettings } from '@/lib/organization';
import type { TenantMembershipSummary } from '@/lib/supabase/server';
import type { UserRole } from '@/modules/iam/types';

interface TenantContextValue {
  tenant: OrganizationSettings;
  memberships: TenantMembershipSummary[];
  isPlatformAdmin: boolean;
  userRole: UserRole | null;
  userName: string | null;
  switchTenant: (tenantId: string) => Promise<void>;
}

const TenantContext = createContext<TenantContextValue | null>(null);

export function TenantProvider({
  tenant,
  memberships = [],
  isPlatformAdmin = false,
  userRole = null,
  userName = null,
  children,
}: {
  tenant: OrganizationSettings;
  memberships?: TenantMembershipSummary[];
  isPlatformAdmin?: boolean;
  userRole?: UserRole | null;
  userName?: string | null;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--tenant-primary', tenant.primary_color || '#0B2545');
    root.style.setProperty('--tenant-accent', tenant.accent_color || '#0EA5E9');
  }, [tenant.primary_color, tenant.accent_color]);

  async function switchTenant(tenantId: string) {
    const res = await fetch('/manual/api/tenants/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId }),
    });
    if (res.ok) {
      window.location.reload();
    }
  }

  return (
    <TenantContext.Provider
      value={{
        tenant,
        memberships,
        isPlatformAdmin,
        userRole,
        userName,
        switchTenant,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    return {
      tenant: {
        slug: 'wa-climatizacao',
        company_name: 'Central Operacional',
        trade_name: 'Central Operacional',
        cnpj: '',
        phone: '',
        whatsapp: '',
        email: '',
        website: '',
        city: '',
        state: '',
        service_regions: [],
        pix_key: '',
        pix_key_type: 'CNPJ',
        pix_receiver: '',
        pix_bank: '',
        warranty_days: 90,
        primary_color: '#0B2545',
        accent_color: '#0EA5E9',
        warranty_terms: '',
      },
      memberships: [],
      isPlatformAdmin: false,
      userRole: null,
      userName: null,
      switchTenant: async () => {},
    };
  }
  return ctx;
}
