import { CompanyProfile, GasItem, GasReceipt, UnitType } from '../types';
import { getReceiptItems } from '../data/companies';

interface ExtractedRealGas {
  code: string;
  name: string;
  fullName: string;
  supplier: string;
  unit: UnitType;
  normName: string;
}

const PLACEHOLDER_CODE_REGEX = /^GAS-\d+$/i;

function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

export function isPlaceholderGasCode(code: string): boolean {
  const c = (code || '').trim();
  return !c || PLACEHOLDER_CODE_REGEX.test(c);
}

function isValidRealSingleGasCode(code: string): boolean {
  const c = (code || '').trim();
  if (!c || PLACEHOLDER_CODE_REGEX.test(c)) return false;
  if (c.includes(',') || c.includes('+') || /\b(GASES|ITENS)\b/i.test(c)) return false;
  return true;
}

function stripLeadingCode(description: string, code: string): string {
  const raw = (description || '').trim();
  if (!raw) return '';
  if (code) {
    const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const prefixRegex = new RegExp(`^${escaped}\\s*[-·–:]\\s*`, 'i');
    if (prefixRegex.test(raw)) {
      return raw.replace(prefixRegex, '').trim();
    }
  }
  return raw;
}

function stripErpLotTokens(norm: string): string {
  return norm
    .replace(/\bBR\d{6,}\b/g, '')
    .replace(/\b\d{6,}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractCodeAndDescription(item: {
  gasCode?: string;
  gasName?: string;
  gasFullName?: string;
}): { code: string; name: string } | null {
  let code = (item.gasCode || '').trim();
  const rawFull = (item.gasFullName || '').trim();
  const rawName = (item.gasName || '').trim();

  if (!isValidRealSingleGasCode(code)) {
    const candidateSource = rawFull || rawName;
    const sepIdx = candidateSource.indexOf(' - ');
    if (sepIdx > 0) {
      const candidateCode = candidateSource.slice(0, sepIdx).trim();
      if (isValidRealSingleGasCode(candidateCode)) {
        code = candidateCode;
      }
    }
  }

  if (!isValidRealSingleGasCode(code)) {
    return null;
  }

  const cleanDesc =
    stripLeadingCode(rawName, code) ||
    stripLeadingCode(rawFull, code) ||
    rawName ||
    rawFull;

  if (!cleanDesc) return null;
  return { code, name: cleanDesc };
}

function extractRealGasesFromReceipts(
  companyId: CompanyProfile['id'],
  receipts: GasReceipt[]
): ExtractedRealGas[] {
  const byNormName = new Map<string, ExtractedRealGas>();
  const byCode = new Map<string, ExtractedRealGas>();

  for (const r of receipts) {
    if ((r.companyId || 'EGSA') !== companyId) continue;
    if (String(r.id || '').startsWith('demo-rec-')) continue;

    const items = getReceiptItems(r);
    for (const item of items) {
      const parsed = extractCodeAndDescription(item);
      if (!parsed) continue;

      const normName = normalizeText(parsed.name);
      if (!normName) continue;

      const entry: ExtractedRealGas = {
        code: parsed.code,
        name: parsed.name,
        fullName: `${parsed.code} - ${parsed.name}`,
        supplier: (item.supplier || r.supplier || '').trim(),
        unit: (item.unit || 'Cilindros') as UnitType,
        normName
      };

      const existingByCode = byCode.get(parsed.code.toUpperCase());
      if (!existingByCode) {
        byCode.set(parsed.code.toUpperCase(), entry);
      }

      if (!byNormName.has(normName)) {
        byNormName.set(normName, entry);
      }
    }
  }

  return Array.from(byCode.values());
}

function findMatchingRealGas(
  catalogItem: GasItem,
  realGases: ExtractedRealGas[],
  alreadyUsedCodes: Set<string>
): ExtractedRealGas | null {
  const normCatalogName = normalizeText(catalogItem.name);
  const cleanCatalogName = stripErpLotTokens(normCatalogName);
  const normCatalogCode = catalogItem.code.trim().toUpperCase();

  // 1. Se o item já possui um código real idêntico no histórico
  if (!isPlaceholderGasCode(normCatalogCode)) {
    const bySameCode = realGases.find(rg => rg.code.toUpperCase() === normCatalogCode);
    if (bySameCode) return bySameCode;
  }

  // 2. Correspondência exata por nome normalizado (com ou sem códigos de rastreio ERP)
  const exactMatches = realGases.filter(
    rg =>
      rg.normName === normCatalogName ||
      stripErpLotTokens(rg.normName) === cleanCatalogName
  );
  if (exactMatches.length === 1) return exactMatches[0];
  if (exactMatches.length > 1) {
    const unused = exactMatches.find(m => !alreadyUsedCodes.has(m.code.toUpperCase()));
    if (unused) return unused;
    return exactMatches[0];
  }

  // 3. Correspondência por inclusão textual inequívoca (ex.: abreviações ou sufixos)
  const containmentMatches = realGases.filter(rg => {
    if (alreadyUsedCodes.has(rg.code.toUpperCase())) return false;
    const cleanRg = stripErpLotTokens(rg.normName);
    return (
      (cleanCatalogName.length >= 8 && cleanRg.includes(cleanCatalogName)) ||
      (cleanRg.length >= 8 && cleanCatalogName.includes(cleanRg))
    );
  });

  if (containmentMatches.length === 1) {
    return containmentMatches[0];
  }

  // 4. Correspondência por tokens principais quando o item ainda está com código placeholder (GAS-xxx)
  if (isPlaceholderGasCode(catalogItem.code)) {
    const catalogTokens = new Set(cleanCatalogName.split(' ').filter(t => t.length >= 3));
    let bestMatch: ExtractedRealGas | null = null;
    let bestScore = 0;
    let tie = false;

    for (const rg of realGases) {
      if (alreadyUsedCodes.has(rg.code.toUpperCase())) continue;

      const cleanRg = stripErpLotTokens(rg.normName);
      const rgTokens = new Set(cleanRg.split(' ').filter(t => t.length >= 3));
      if (catalogTokens.size === 0 || rgTokens.size === 0) continue;

      let intersection = 0;
      catalogTokens.forEach(t => {
        if (rgTokens.has(t)) intersection++;
      });

      const union = catalogTokens.size + rgTokens.size - intersection;
      const jaccard = union > 0 ? intersection / union : 0;
      const sameSupplier =
        Boolean(catalogItem.supplier) &&
        Boolean(rg.supplier) &&
        normalizeText(catalogItem.supplier) === normalizeText(rg.supplier);
      const score = jaccard + (sameSupplier ? 0.15 : 0);

      if (jaccard >= 0.45) {
        if (score > bestScore) {
          bestScore = score;
          bestMatch = rg;
          tie = false;
        } else if (Math.abs(score - bestScore) < 0.001) {
          tie = true;
        }
      }
    }

    if (bestMatch && !tie) {
      return bestMatch;
    }
  }

  return null;
}

export interface ReconcileCatalogResult {
  catalog: GasItem[];
  suppliers: string[];
  updatedCount: number;
  addedCount: number;
  changed: boolean;
}

export function reconcileCatalogWithReceipts(
  profile: CompanyProfile,
  receipts: GasReceipt[],
  options: { onlyReplacePlaceholders?: boolean } = {}
): ReconcileCatalogResult {
  const realGases = extractRealGasesFromReceipts(profile.id, receipts);
  if (realGases.length === 0) {
    return {
      catalog: profile.gasCatalog,
      suppliers: profile.suppliers,
      updatedCount: 0,
      addedCount: 0,
      changed: false
    };
  }

  const usedCodes = new Set<string>();
  let updatedCount = 0;
  let addedCount = 0;

  const updatedCatalog: GasItem[] = profile.gasCatalog.map(item => {
    const itemIsPlaceholder = isPlaceholderGasCode(item.code);
    if (options.onlyReplacePlaceholders && !itemIsPlaceholder) {
      usedCodes.add(item.code.trim().toUpperCase());
      return item;
    }

    const match = findMatchingRealGas(item, realGases, usedCodes);
    if (!match) {
      if (!itemIsPlaceholder) {
        usedCodes.add(item.code.trim().toUpperCase());
      }
      return item;
    }

    usedCodes.add(match.code.toUpperCase());

    const nextCode = match.code;
    const nextName = itemIsPlaceholder ? match.name : item.name;
    const nextFullName = `${nextCode} - ${nextName}`;

    if (
      nextCode !== item.code ||
      nextName !== item.name ||
      nextFullName !== item.fullName
    ) {
      updatedCount++;
      return {
        ...item,
        code: nextCode,
        name: nextName,
        fullName: nextFullName,
        supplier: item.supplier || match.supplier
      };
    }

    return item;
  });

  // Incluir gases reais presentes na tabela que ainda não constam no catálogo
  const existingCodes = new Set(updatedCatalog.map(g => g.code.trim().toUpperCase()));
  const existingNormNames = new Set(updatedCatalog.map(g => normalizeText(g.name)));

  const nextSuppliers = [...profile.suppliers];

  for (const rg of realGases) {
    const codeUpper = rg.code.toUpperCase();
    if (existingCodes.has(codeUpper) || existingNormNames.has(rg.normName)) {
      continue;
    }

    existingCodes.add(codeUpper);
    existingNormNames.add(rg.normName);
    addedCount++;

    const supplier = rg.supplier || profile.suppliers[0] || 'Outros';
    if (supplier && !nextSuppliers.includes(supplier)) {
      nextSuppliers.push(supplier);
    }

    const defaultUnit = profile.units.includes(rg.unit)
      ? rg.unit
      : profile.defaultUnit;

    updatedCatalog.push({
      id: `${profile.id.toLowerCase()}-sync-${codeUpper.replace(/[^a-z0-9]/gi, '').toLowerCase()}`,
      code: rg.code,
      name: rg.name,
      fullName: rg.fullName,
      supplier,
      defaultUnit,
      active: true
    });
  }

  return {
    catalog: updatedCatalog,
    suppliers: nextSuppliers,
    updatedCount,
    addedCount,
    changed: updatedCount > 0 || addedCount > 0
  };
}
