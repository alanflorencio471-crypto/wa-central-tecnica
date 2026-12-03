'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Loader2, AirVent, BookOpen, X } from 'lucide-react';

export interface ModelSuggestion {
  model_code: string;
  brand: string;
  brand_slug: string;
  line_name?: string;
  capacity?: string;
  refrigerant?: string;
  voltage?: string;
  document_id?: string;
  document_name?: string;
}

interface ModelSearchAutocompleteProps {
  onSelect: (model: ModelSuggestion) => void;
  value?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}

export function ModelSearchAutocomplete({
  onSelect,
  value,
  onChange,
  placeholder = 'Digite o modelo (ex: S4-Q09, AR12, VIX, GWC...)',
  className = '',
  autoFocus = false,
}: ModelSearchAutocompleteProps) {
  const [internalQuery, setInternalQuery] = useState(value ?? '');
  const query = value !== undefined ? value : internalQuery;
  const setQuery = (val: string) => {
    setInternalQuery(val);
    onChange?.(val);
  };
  const [suggestions, setSuggestions] = useState<ModelSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleInputChange(val: string) {
    setQuery(val);
    setSelectedIndex(-1);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (abortRef.current) abortRef.current.abort();

    if (val.trim().length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    setLoading(true);
    debounceTimer.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch(`/manual/api/equipment/suggest?q=${encodeURIComponent(val.trim())}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        setSuggestions(data?.suggestions || []);
        setIsOpen(true);
      } catch (err: any) {
        if (err?.name !== 'AbortError') setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 200);
  }

  function handleSelectSuggestion(suggestion: ModelSuggestion) {
    setQuery(suggestion.model_code);
    setIsOpen(false);
    onSelect(suggestion);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!isOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < suggestions.length) {
        handleSelectSuggestion(suggestions[selectedIndex]);
      } else if (suggestions.length > 0) {
        handleSelectSuggestion(suggestions[0]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  }

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative flex items-center">
        <div className="absolute left-3.5 text-slate-400 pointer-events-none">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
          ) : (
            <Search className="w-4 h-4" />
          )}
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
          }}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 transition outline-none shadow-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSuggestions([]);
              setIsOpen(false);
            }}
            className="absolute right-3 p-0.5 text-slate-400 hover:text-slate-600 rounded-full"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown de sugestões em tempo real */}
      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-72 overflow-y-auto">
          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <span>Modelos Encontrados ({suggestions.length})</span>
            <span className="text-[9px] text-slate-400">Use ↑ ↓ e Enter</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {suggestions.map((s, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <li
                  key={`${s.brand}-${s.model_code}-${idx}`}
                  onClick={() => handleSelectSuggestion(s)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`px-3.5 py-2.5 cursor-pointer flex items-center justify-between transition ${
                    isSelected ? 'bg-sky-50 text-sky-900' : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-1.5 rounded-lg shrink-0 ${
                        isSelected ? 'bg-sky-200 text-sky-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <AirVent className="w-3.5 h-3.5" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-bold font-mono tracking-tight flex items-center gap-1.5">
                        <span className="truncate">{s.model_code}</span>
                        {s.brand && (
                          <span className="text-[10px] font-sans font-bold px-1.5 py-0.5 bg-slate-200 text-slate-700 rounded-md shrink-0">
                            {s.brand}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {s.line_name || ''} {s.capacity ? `• ${s.capacity}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-sky-600 pl-2">
                    {s.document_id && <BookOpen className="w-3 h-3 text-sky-500" />}
                    <span>Selecionar</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {isOpen && query.length >= 2 && !loading && suggestions.length === 0 && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white rounded-xl border border-slate-200 shadow-lg p-3 text-center">
          <p className="text-xs text-slate-500">Nenhum modelo encontrado com &ldquo;{query}&rdquo;.</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Tente digitar apenas parte do código ou a linha do aparelho.
          </p>
        </div>
      )}
    </div>
  );
}
