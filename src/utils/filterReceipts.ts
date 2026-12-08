import { CompanyId, CompanyProfile, GasReceipt, PeriodFilter } from '../types';
import { getReceiptItems } from '../data/companies';

export const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: '', label: 'Período: Todos' },
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: 'Últimos 7 dias' },
  { value: '15d', label: 'Últimos 15 dias' },
  { value: '30d', label: 'Últimos 30 dias' },
  { value: '90d', label: 'Últimos 90 dias' },
  { value: 'this_month', label: 'Este mês' },
  { value: 'last_month', label: 'Mês anterior' },
  { value: 'this_year', label: 'Este ano' }
];

function toYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function matchesPeriod(dateStr: string, period: PeriodFilter, referenceDate: Date = new Date()): boolean {
  if (!period) return true;
  if (!dateStr) return false;

  const todayStr = toYMD(referenceDate);

  switch (period) {
    case 'today':
      return dateStr === todayStr;

    case '7d': {
      const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - 6);
      return dateStr >= toYMD(start) && dateStr <= todayStr;
    }

    case '15d': {
      const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - 14);
      return dateStr >= toYMD(start) && dateStr <= todayStr;
    }

    case '30d': {
      const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - 29);
      return dateStr >= toYMD(start) && dateStr <= todayStr;
    }

    case '90d': {
      const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - 89);
      return dateStr >= toYMD(start) && dateStr <= todayStr;
    }

    case 'this_month': {
      const ym = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}`;
      return dateStr.startsWith(ym);
    }

    case 'last_month': {
      const prevMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - 1, 1);
      const ym = `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, '0')}`;
      return dateStr.startsWith(ym);
    }

    case 'this_year':
      return dateStr.startsWith(`${referenceDate.getFullYear()}-`);

    default:
      return true;
  }
}

export function buildFilterOptions(
  companies: CompanyProfile[],
  selectedCompanyIds: CompanyId[],
  baseReceipts: GasReceipt[]
) {
  const sourceCompanies =
    selectedCompanyIds.length > 0
      ? companies.filter(c => selectedCompanyIds.includes(c.id))
      : companies;

  const gasMap = new Map<string, string>();
  const supplierSet = new Set<string>();
  const sectorSet = new Set<string>();

  sourceCompanies.forEach(c => {
    c.gasCatalog.forEach(g => {
      if (!gasMap.has(g.code)) {
        gasMap.set(g.code, `${g.code} - ${g.name}`);
      }
    });
    c.suppliers.forEach(s => supplierSet.add(s));
    c.sectors.forEach(s => sectorSet.add(s));
  });

  baseReceipts.forEach(r => {
    getReceiptItems(r).forEach(it => {
      if (it.gasCode && !gasMap.has(it.gasCode)) {
        gasMap.set(it.gasCode, `${it.gasCode} - ${it.gasName}`);
      }
      if (it.supplier) supplierSet.add(it.supplier);
    });
    if (r.supplier) supplierSet.add(r.supplier);
    if (r.sector) sectorSet.add(r.sector);
  });

  return {
    gases: Array.from(gasMap.entries()).map(([code, label]) => ({ code, label })),
    suppliers: Array.from(supplierSet).sort((a, b) => a.localeCompare(b)),
    sectors: Array.from(sectorSet).sort((a, b) => a.localeCompare(b))
  };
}

export function resolveCompanyScopeProfile(
  companies: CompanyProfile[],
  selectedCompanyIds: CompanyId[],
  fallbackCompany: CompanyProfile
): CompanyProfile {
  if (selectedCompanyIds.length === 1) {
    return companies.find(c => c.id === selectedCompanyIds[0]) || fallbackCompany;
  }

  if (selectedCompanyIds.length === 0 || selectedCompanyIds.length === companies.length) {
    return {
      ...fallbackCompany,
      shortName: 'Todas',
      displayName: 'Todas as Unidades'
    };
  }

  const matched = companies.filter(c => selectedCompanyIds.includes(c.id));
  const names = matched.map(c => c.shortName);
  return {
    ...fallbackCompany,
    shortName: names.join(' + '),
    displayName: names.join(' · ')
  };
}
