import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Check, ChevronDown, Minus } from 'lucide-react';
import { CompanyId, CompanyProfile } from '../../types';

interface CompanyMultiSelectProps {
  companies: CompanyProfile[];
  selectedIds: CompanyId[];
  activeCompanyId: CompanyId;
  onChange: (nextIds: CompanyId[]) => void;
  className?: string;
}

export const CompanyMultiSelect: React.FC<CompanyMultiSelectProps> = ({
  companies,
  selectedIds,
  activeCompanyId,
  onChange,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const allSelected = companies.length > 0 && selectedIds.length === companies.length;
  const isPartial = selectedIds.length > 0 && selectedIds.length < companies.length;

  const buttonLabel = useMemo(() => {
    if (selectedIds.length === 0) return 'Empresas: Nenhuma';
    if (allSelected) return `Empresas: Todas (${companies.length})`;
    if (selectedIds.length === 1) {
      const comp = companies.find(c => c.id === selectedIds[0]);
      return `Empresa: ${comp?.shortName || selectedIds[0]}`;
    }
    const names = companies
      .filter(c => selectedIds.includes(c.id))
      .map(c => c.shortName);
    return `Empresas (${names.length}): ${names.join(', ')}`;
  }, [allSelected, companies, selectedIds]);

  const handleToggleAll = () => {
    if (allSelected) {
      onChange([activeCompanyId]);
    } else {
      onChange(companies.map(c => c.id));
    }
  };

  const handleToggleCompany = (id: CompanyId) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter(item => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full min-w-0 ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Filtrar por empresas"
        title={buttonLabel}
        className={`w-full min-w-0 h-9 px-2.5 text-xs bg-slate-50 hover:bg-white border rounded-lg flex items-center justify-between gap-2 transition-all cursor-pointer box-border ${
          isOpen
            ? 'bg-white border-[#17365D] ring-1 ring-[#17365D]/20'
            : 'border-slate-300'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <Building2 className="w-3.5 h-3.5 text-[#17365D] shrink-0" />
          <span className="truncate font-semibold text-[#17365D]">{buttonLabel}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[#17365D]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label="Selecionar uma ou mais empresas"
          className="absolute left-0 top-full mt-1.5 w-full min-w-[230px] bg-white rounded-xl border border-slate-200 shadow-xl p-1.5 z-50 space-y-0.5"
        >
          <button
            type="button"
            role="option"
            aria-selected={allSelected}
            onClick={handleToggleAll}
            className="w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 hover:bg-slate-50 text-slate-800 font-semibold transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  allSelected || isPartial
                    ? 'bg-[#17365D] border-[#17365D] text-white'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {allSelected ? (
                  <Check className="w-3 h-3 stroke-[3]" />
                ) : isPartial ? (
                  <Minus className="w-3 h-3 stroke-[3]" />
                ) : null}
              </span>
              <span className="truncate">Todas as empresas</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {selectedIds.length}/{companies.length}
            </span>
          </button>

          <div className="h-px bg-slate-100 my-1" />

          {companies.map(company => {
            const checked = selectedIds.includes(company.id);
            return (
              <button
                key={company.id}
                type="button"
                role="option"
                aria-selected={checked}
                onClick={() => handleToggleCompany(company.id)}
                className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  checked
                    ? 'bg-sky-50/80 text-[#17365D] font-semibold'
                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'bg-[#17365D] border-[#17365D] text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span className="truncate">{company.shortName}</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                  {company.id}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CompanyMultiSelect;
