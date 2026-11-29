'use client';

import { useState, useEffect, useCallback } from 'react';

export interface ActiveEquipment {
  brand: string;
  brand_slug?: string;
  model_code: string;
  indoor_model?: string | null;
  outdoor_model?: string | null;
  equipment_type?: string;
  capacity_btu?: string;
  technology?: string;
  refrigerant?: string;
  gas_charge?: string | null;
  voltage?: string;
  current?: string | null;
  efficiency?: string | null;
  matched_document?: {
    id: string;
    name: string;
    document_type?: string;
    storage_path?: string;
  } | null;
  key_pages?: { page_number: number; section_title: string }[];
  analysis_text?: string | null;
  scanned_at?: string;
}

const STORAGE_KEY = 'wa_active_equipment';
const EVENT_NAME = 'wa_active_equipment_changed';

export function getActiveEquipment(): ActiveEquipment | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setActiveEquipment(equipment: ActiveEquipment | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (equipment) {
      const dataToSave = {
        ...equipment,
        scanned_at: equipment.scanned_at || new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    window.dispatchEvent(new Event(EVENT_NAME));
  } catch (err) {
    console.error('Erro ao salvar equipamento ativo no localStorage:', err);
  }
}

export function clearActiveEquipment(): void {
  setActiveEquipment(null);
}

export function useActiveEquipment() {
  const [activeEquipment, setEquipmentState] = useState<ActiveEquipment | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const reload = useCallback(() => {
    const eq = getActiveEquipment();
    setEquipmentState(eq);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    reload();

    function handleEvent() {
      reload();
    }

    window.addEventListener(EVENT_NAME, handleEvent);
    window.addEventListener('storage', handleEvent);

    return () => {
      window.removeEventListener(EVENT_NAME, handleEvent);
      window.removeEventListener('storage', handleEvent);
    };
  }, [reload]);

  const update = useCallback((eq: ActiveEquipment | null) => {
    setActiveEquipment(eq);
  }, []);

  const clear = useCallback(() => {
    clearActiveEquipment();
  }, []);

  return {
    activeEquipment,
    isLoaded,
    setActiveEquipment: update,
    clearActiveEquipment: clear,
  };
}
