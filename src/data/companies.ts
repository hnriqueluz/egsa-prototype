import type {
  CompanyId,
  CompanyProfile,
  CompanyConfigOverride,
  GasItem,
  GasReceipt,
  GasReceiptItem,
  UnitType,
  QuantityCheck,
  PackageCondition,
  DocCheck,
  OverallStatus
} from '../types/index.ts';

function buildGasItem(
  id: string,
  codeAndDescription: string,
  supplier: string,
  defaultUnit: UnitType
): GasItem {
  const sepIdx = codeAndDescription.indexOf(' - ');
  const code = sepIdx >= 0 ? codeAndDescription.slice(0, sepIdx).trim() : id.toUpperCase();
  const name = sepIdx >= 0 ? codeAndDescription.slice(sepIdx + 3).trim() : codeAndDescription.trim();

  return {
    id,
    code,
    name,
    fullName: codeAndDescription,
    supplier,
    defaultUnit
  };
}

export const EGSA_GAS_CATALOG: GasItem[] = [
  // 11 White Martins
  {
    id: 'wm-01',
    code: '0717.000.012',
    name: 'CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 - 40044919 (FERRO 15)',
    fullName: '0717.000.012 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 - 40044919 (FERRO 15)',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-02',
    code: '0717.000.003',
    name: 'OXIGENIO GASOSO',
    fullName: '0717.000.003 - OXIGENIO GASOSO',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-03',
    code: '0717.000.004',
    name: 'OXIGENIO IND CES LINDE 600L 120M3V ONU1072 COMPRIMIDO 2.2 5.1 25',
    fullName: '0717.000.004 - OXIGENIO IND CES LINDE 600L 120M3V ONU1072 COMPRIMIDO 2.2 5.1 25',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },
  {
    id: 'wm-04',
    code: '0717.000.006',
    name: 'ONU 1072 OXIGENIO, COMPRIMIDO 2.2 (5.1) 25 OXIGENIO CL CES 600L 120M3V',
    fullName: '0717.000.006 - ONU 1072 OXIGENIO, COMPRIMIDO 2.2 (5.1) 25 OXIGENIO CL CES 600L 120M3V',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },
  {
    id: 'wm-05',
    code: '0717.000.007',
    name: 'NITROGENIO GASOSO ONU - 10M3',
    fullName: '0717.000.007 - NITROGENIO GASOSO ONU - 10M3',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-06',
    code: '0717.000.024',
    name: 'ONU 1066 NITROGENIO, COMPRIMIDO 2.2 20 NITROGENIO CL CES 600L 120M3V - BR102105309',
    fullName: '0717.000.024 - ONU 1066 NITROGENIO, COMPRIMIDO 2.2 20 NITROGENIO CL CES 600L 120M3V - BR102105309',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },
  {
    id: 'wm-07',
    code: '0717.000.008',
    name: 'HELIO COMPRIMIDO PUREZA 4.5',
    fullName: '0717.000.008 - HELIO COMPRIMIDO PUREZA 4.5',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-08',
    code: '0717.000.009',
    name: 'ACETILENO GAS DMF CIL. CESTA 9K - UN1001 - DISSOLVIDO 2.1',
    fullName: '0717.000.009 - ACETILENO GAS DMF CIL. CESTA 9K - UN1001 - DISSOLVIDO 2.1',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },
  {
    id: 'wm-09',
    code: '0717.000.002',
    name: 'CILINDRO DE ARGONIO GASOSO',
    fullName: '0717.000.002 - CILINDRO DE ARGONIO GASOSO',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-10',
    code: '0717.000.013',
    name: 'CILINDRO DE STARGOLD FREE CILINDRO T 9,4M3 - 40095112 (INOX 2)',
    fullName: '0717.000.013 - CILINDRO DE STARGOLD FREE CILINDRO T 9,4M3 - 40095112 (INOX 2)',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-11',
    code: '0717.000.011',
    name: 'CES STARGOLD PLUS - CILINDRO DE GÁS COM CAPACIDADE DE 10M³',
    fullName: '0717.000.011 - CES STARGOLD PLUS - CILINDRO DE GÁS COM CAPACIDADE DE 10M³',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },

  // Messer
  {
    id: 'ms-01',
    code: '0717.000.020',
    name: 'NITROGENIO CES LINDE 600L 120M3V ONU 1066 COMPRIMIDO 2.2 20',
    fullName: '0717.000.020 - NITROGENIO CES LINDE 600L 120M3V ONU 1066 COMPRIMIDO 2.2 20',
    supplier: 'Messer',
    defaultUnit: 'Cesta'
  },
  {
    id: 'ms-02',
    code: '0717.000.033',
    name: 'ARGONIO COMPRIMIDO, CILINDRO, ONU 1006, CLASSE 2.2',
    fullName: '0717.000.033 - ARGONIO COMPRIMIDO, CILINDRO, ONU 1006, CLASSE 2.2',
    supplier: 'Messer',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'ms-03',
    code: '0717.000.030',
    name: 'MISTURA PARA SOLDAGEM AR/CO2 85/15, CILINDRO, ONU 1956, CLASSE 2.2',
    fullName: '0717.000.030 - MISTURA PARA SOLDAGEM AR/CO2 85/15, CILINDRO, ONU 1956, CLASSE 2.2',
    supplier: 'Messer',
    defaultUnit: 'Cilindros'
  },

  // Copa Energia
  {
    id: 'ce-01',
    code: 'DESP-002',
    name: 'GAS EMPILHADEIRA',
    fullName: 'DESP-002 - GAS EMPILHADEIRA',
    supplier: 'Copa Energia',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'ce-02',
    code: 'DESP-014',
    name: 'GAS GLP PRODUÇÃO',
    fullName: 'DESP-014 - GAS GLP PRODUÇÃO',
    supplier: 'Copa Energia',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'ce-03',
    code: 'DESP-015',
    name: 'GAS DE COZINHA',
    fullName: 'DESP-015 - GAS DE COZINHA',
    supplier: 'Copa Energia',
    defaultUnit: 'Cilindros'
  }
];

export const COMPANY_PROFILES: Record<CompanyId, CompanyProfile> = {
  EGSA: {
    id: 'EGSA',
    displayName: 'EGSA do Brasil',
    shortName: 'EGSA',
    tagline: 'Perfil Principal · 15 gases · 3 fornecedores',
    isPrimary: true,
    gasCatalog: EGSA_GAS_CATALOG,
    suppliers: ['White Martins', 'Messer', 'Copa Energia'],
    sectors: [
      'Criogenia',
      'Vaso',
      'Semi Acabado',
      'Montagem Final',
      'UBR',
      'Reforma',
      'Banco de Corte',
      'Cozinha',
      'Oficina'
    ],
    units: ['Cilindros', 'Cesta', 'm³', 'Litros', 'Kg', 'Unidades', 'Tonelada'],
    defaultUnit: 'Cilindros',
    defaultSector: 'Montagem Final',
    conferenceRules: {
      quantityCheckOptions: ['Conforme', 'Não conforme'],
      packageConditionOptions: ['Conforme', 'Não conforme'],
      docCheckOptions: ['Conforme', 'Não conforme']
    },
    conversionRules: {
      unitFactors: {
        Cilindros: 10,
        Cesta: 120,
        'm³': 1,
        Litros: 1,
        Kg: 1,
        Unidades: 1,
        Tonelada: 1
      },
      itemExceptions: [
        {
          itemReference: 'DESP-002 - GAS EMPILHADEIRA',
          matchKeywords: ['GAS EMPILHADEIRA'],
          factor: 1,
          application: 'Qualquer unidade, inclusive Cilindros'
        }
      ],
      generalRuleNote:
        'GAS EMPILHADEIRA × 1 (prioritário); demais itens: Cilindros × 10, Cesta × 120 e outras unidades × 1.'
    }
  },

  MILLENIUM: {
    id: 'MILLENIUM',
    displayName: 'MILLENIUM',
    shortName: 'MILLENIUM',
    tagline: '11 gases · 3 fornecedores · 2 setores',
    isPrimary: false,
    sourceFile: 'Controle_Recebimento_Gas_MILLENIUM.xlsx',
    gasCatalog: [
      buildGasItem('mil-01', '02.05.02.0001 - ARGONIO GASOSO #CIL K 7 M3', 'Messer', 'Cilindro'),
      buildGasItem('mil-02', '02.05.02.0008 - MISTURA SOLDA FERRO 15  - ACO CARBONO', 'Messer', 'Cilindro'),
      buildGasItem('mil-03', '02.05.02.0002 - MISTURA PARA SOLDAGEM AR/CO2 98/2, NF 54312', 'Messer', 'Cilindro'),
      buildGasItem('mil-04', '02.05.01.0005 - CILINDRO OXIGENIO', 'Messer', 'Cilindro'),
      buildGasItem('mil-05', '02.05.01.0004 - CILINDRO STARGOLD PLUS', 'Messer', 'Cilindro'),
      buildGasItem('mil-06', '02.05.02.0010 - NITROGÊNIO INDUSTRIAL COMPRIMIDO, CILINDRO, ONU 1066, CLASSE 2.2', 'Messer', 'Cilindro'),
      buildGasItem('mil-07', '02.05.02.0014 - HÉLIO COMPRIMIDO, PUREZA 4.5, ONU 1046, CLASSE 2.2 NF 616028', 'Messer', 'Cilindro'),
      buildGasItem('mil-08', '02.05.02.0013 - DIÓXIDO DE CARBONO, CILINDRO, ONU 1013, CLASSE 2.2 NF 616030', 'Messer', 'Cilindro'),
      buildGasItem('mil-09', 'DESP-21 - DESPESAS COM GAS - FORNO', 'Nacional', 'Unidade'),
      buildGasItem('mil-10', 'DESP-21 - DESPESAS COM GAS - COZINHA', 'Nacional', 'Unidade'),
      buildGasItem('mil-11', 'DESP-11 - DESPESAS CILINDRO GAS GLP P20 KG - EMPILHADEIRA', 'GH Granado', 'Cilindro')
    ],
    suppliers: ['Messer', 'Nacional', 'GH Granado'],
    sectors: ['Produção', 'Cozinha'],
    units: ['Unidade', 'Kg', 'Litro', 'm³', 'Cilindro', 'Cesta'],
    defaultUnit: 'Cilindro',
    defaultSector: 'Produção',
    conferenceRules: {
      quantityCheckOptions: ['Conforme', 'Não conforme'],
      packageConditionOptions: ['Conforme', 'Não conforme'],
      docCheckOptions: ['Conforme', 'Não conforme']
    },
    conversionRules: {
      unitFactors: {
        Unidade: 1,
        Kg: 1,
        Litro: 1,
        'm³': 1,
        Cilindro: 10,
        Cesta: 120
      },
      itemExceptions: [
        {
          itemReference: 'DESP-002 - GAS EMPILHADEIRA',
          matchKeywords: ['DESP-002', 'GAS EMPILHADEIRA'],
          factor: 1,
          application: 'Qualquer unidade, inclusive Cilindro'
        }
      ],
      generalRuleNote:
        'A quantidade original é preservada. Gás de empilhadeira × 1 (prioritário); demais itens: Cilindro × 10, Cesta × 120 e outras unidades × 1.'
    },
    sourceObservations: [
      "A planilha lista o item de empilhadeira como 'DESP-11 - DESPESAS CILINDRO GAS GLP P20 KG - EMPILHADEIRA', enquanto a exceção de conversão está identificada como 'DESP-002 - GAS EMPILHADEIRA'. Não presumir que sejam o mesmo cadastro sem confirmação."
    ]
  },

  DRINO: {
    id: 'DRINO',
    displayName: 'DRINO',
    shortName: 'DRINO',
    tagline: '5 gases · 2 fornecedores · 1 setor',
    isPrimary: false,
    sourceFile: 'Controle_Recebimento_Gas_DRINO.xlsx',
    gasCatalog: [
      buildGasItem('dri-01', 'MPA.000001 - GAS COMPRIMIDO MISTURA 20% AR 80% CO2 CIL. 10 M3 40 L', 'Messer', 'Cilindro'),
      buildGasItem('dri-02', 'MPA.000087 - CILINDRO ARGÔNIO 99% SOLDA TIG', 'Messer', 'Cilindro'),
      buildGasItem('dri-03', 'MPP.000536 - CILINDRO DE NITROGÊNIO INDUSTRIAL 40L - 8 M³', 'Messer', 'Cilindro'),
      buildGasItem('dri-04', 'MPA.000095 - MISTURA PARA SOLDAGEM AR/CO2 85/15, CILINDRO, ONU 1956, CLASSE 2.2', 'Messer', 'Cilindro'),
      buildGasItem('dri-05', 'DES.000012 - CILINDRO DE GAS GLP P-20 (USO NA EMPILHADEIRA)', 'Jaguarigas', 'Cilindro')
    ],
    suppliers: ['Messer', 'Jaguarigas'],
    sectors: ['Produção'],
    units: ['Unidade', 'Kg', 'Litro', 'm³', 'Cilindro', 'Cesta'],
    defaultUnit: 'Cilindro',
    defaultSector: 'Produção',
    conferenceRules: {
      quantityCheckOptions: ['Conforme', 'Não conforme'],
      packageConditionOptions: ['Conforme', 'Não conforme'],
      docCheckOptions: ['Conforme', 'Não conforme']
    },
    conversionRules: {
      unitFactors: {
        Unidade: 1,
        Kg: 1,
        Litro: 1,
        'm³': 1,
        Cilindro: 10,
        Cesta: 120
      },
      itemExceptions: [
        {
          itemReference: 'DESP-002 - GAS EMPILHADEIRA',
          matchKeywords: ['DESP-002', 'GAS EMPILHADEIRA'],
          factor: 1,
          application: 'Qualquer unidade, inclusive Cilindro'
        }
      ],
      generalRuleNote:
        'A quantidade original é preservada. Gás de empilhadeira × 1 (prioritário); demais itens: Cilindro × 10, Cesta × 120 e outras unidades × 1.'
    },
    sourceObservations: [
      "A planilha lista o item de empilhadeira como 'DES.000012 - CILINDRO DE GAS GLP P-20 (USO NA EMPILHADEIRA)', enquanto a exceção de conversão está identificada como 'DESP-002 - GAS EMPILHADEIRA'. Não presumir que sejam o mesmo cadastro sem confirmação."
    ]
  },

  ARCPIRA: {
    id: 'ARCPIRA',
    displayName: 'ARCPIRA',
    shortName: 'ARCPIRA',
    tagline: '3 gases · 1 fornecedor · 1 setor',
    isPrimary: false,
    sourceFile: 'Controle_Recebimento_Gas_ARCPIRA.xlsx',
    gasCatalog: [
      buildGasItem('arc-01', '0717.000.033 - ARGONIO COMPRIMIDO, CILINDRO, ONU 1006, CLASSE 2.2', 'Messer', 'Cilindro'),
      buildGasItem('arc-02', '0717.000.030 - MISTURA PARA SOLDAGEM AR/CO2 85/15, CILINDRO, ONU 1956, CLASSE 2.2', 'Messer', 'Cilindro'),
      buildGasItem('arc-03', '0700.000.015 - DIOXIDO CARBONO CIL K 25KG', 'Messer', 'Cilindro')
    ],
    suppliers: ['Messer'],
    sectors: ['Produção'],
    units: ['Unidade', 'Kg', 'Litro', 'm³', 'Cilindro', 'Cesta'],
    defaultUnit: 'Cilindro',
    defaultSector: 'Produção',
    conferenceRules: {
      quantityCheckOptions: ['Conforme', 'Não conforme'],
      packageConditionOptions: ['Conforme', 'Não conforme'],
      docCheckOptions: ['Conforme', 'Não conforme']
    },
    conversionRules: {
      unitFactors: {
        Unidade: 1,
        Kg: 1,
        Litro: 1,
        'm³': 1,
        Cilindro: 10,
        Cesta: 120
      },
      itemExceptions: [
        {
          itemReference: 'DESP-002 - GAS EMPILHADEIRA',
          matchKeywords: ['DESP-002', 'GAS EMPILHADEIRA'],
          factor: 1,
          application: 'Qualquer unidade, inclusive Cilindro'
        }
      ],
      generalRuleNote:
        'A quantidade original é preservada. Gás de empilhadeira × 1 (prioritário); demais itens: Cilindro × 10, Cesta × 120 e outras unidades × 1.'
    },
    sourceObservations: [
      "A exceção de conversão para 'DESP-002 - GAS EMPILHADEIRA' consta na planilha, mas esse item não aparece na lista de gases da ARCPIRA."
    ]
  }
};

export const COMPANY_LIST: CompanyProfile[] = [
  COMPANY_PROFILES.EGSA,
  COMPANY_PROFILES.MILLENIUM,
  COMPANY_PROFILES.DRINO,
  COMPANY_PROFILES.ARCPIRA
];

export function isValidCompanyId(value: unknown): value is CompanyId {
  return value === 'EGSA' || value === 'MILLENIUM' || value === 'DRINO' || value === 'ARCPIRA';
}

export function getCompanyProfile(companyId?: CompanyId | string | null): CompanyProfile {
  if (companyId && isValidCompanyId(companyId)) {
    return COMPANY_PROFILES[companyId];
  }
  return COMPANY_PROFILES.EGSA;
}

/**
 * Motor de cálculo por empresa (preserva 100% o comportamento da EGSA e aplica as regras isoladas de cada empresa).
 */
export function calculateCompanyConversion(
  gasFullName: string,
  unit: UnitType | string,
  quantity: number,
  company?: CompanyProfile
): { factor: number; convertedQuantity: number } {
  const profile = company || COMPANY_PROFILES.EGSA;
  const sanitizedQty = Math.max(0, isNaN(quantity) ? 0 : quantity);
  const gasUpper = (gasFullName || '').toUpperCase();

  for (const exception of profile.conversionRules.itemExceptions) {
    if (exception.matchKeywords.some((kw) => gasUpper.includes(kw.toUpperCase()))) {
      const val =
        profile.id === 'EGSA'
          ? sanitizedQty * exception.factor
          : Math.round(sanitizedQty * exception.factor * 100) / 100;
      return {
        factor: exception.factor,
        convertedQuantity: val
      };
    }
  }

  const unitLower = (unit || '').toLowerCase().trim();
  let factor = 1;

  const matchedFactor = Object.entries(profile.conversionRules.unitFactors).find(
    ([uName]) => uName.toLowerCase() === unitLower
  );

  if (matchedFactor) {
    factor = matchedFactor[1];
  } else if (unitLower === 'cilindros' || unitLower === 'cilindro') {
    factor =
      profile.conversionRules.unitFactors.Cilindros ??
      profile.conversionRules.unitFactors.Cilindro ??
      10;
  } else if (unitLower === 'cesta' || unitLower === 'cestas') {
    factor = profile.conversionRules.unitFactors.Cesta ?? 120;
  } else {
    factor = 1;
  }

  const converted = Math.round(sanitizedQty * factor * 100) / 100;
  return {
    factor,
    convertedQuantity: converted
  };
}

export function getConvertedUnitLabel(unit: UnitType | string, factor: number = 1): string {
  const u = (unit || '').toLowerCase().trim();
  if (u === 'm³' || u === 'm3') return 'm³';
  if (u === 'kg') return 'kg';
  if (u === 'litros' || u === 'litro' || u === 'l') return 'L';
  if (u === 'tonelada' || u === 't') return 't';
  if (u === 'unidades' || u === 'unidade' || u === 'un') return 'un.';
  if (u === 'cilindros' || u === 'cilindro' || u === 'cesta' || u === 'cestas') {
    return factor > 1 ? 'm³' : 'un.';
  }
  return u;
}

export function mergeCompanyProfile(
  base: CompanyProfile,
  override?: CompanyConfigOverride | null
): CompanyProfile {
  if (!override) {
    return {
      ...base,
      gasCatalog: base.gasCatalog.map(g => ({ ...g, active: g.active !== false }))
    };
  }
  const baseById = new Map(base.gasCatalog.map(g => [g.id, g]));
  const gasCatalog = Array.isArray(override.gasCatalog)
    ? override.gasCatalog.map(g => {
        const isPlaceholder = !g.code || /^GAS-\d+$/i.test(g.code.trim());
        const baseMatch = baseById.get(g.id);
        if (isPlaceholder && baseMatch && !/^GAS-\d+$/i.test(baseMatch.code.trim())) {
          return {
            ...g,
            code: baseMatch.code,
            name: baseMatch.name,
            fullName: baseMatch.fullName,
            active: g.active !== false
          };
        }
        return { ...g, active: g.active !== false };
      })
    : base.gasCatalog.map(g => ({ ...g, active: g.active !== false }));
  const suppliers = Array.isArray(override.suppliers) && override.suppliers.length > 0
    ? override.suppliers
    : base.suppliers;
  const sectors = Array.isArray(override.sectors) && override.sectors.length > 0
    ? override.sectors
    : base.sectors;
  const units = Array.isArray(override.units) && override.units.length > 0
    ? override.units
    : base.units;
  const activeCount = gasCatalog.filter(g => g.active !== false).length;

  return {
    ...base,
    tagline: `${base.isPrimary ? 'Perfil Principal · ' : ''}${activeCount} gases · ${suppliers.length} fornecedor${suppliers.length > 1 ? 'es' : ''}`,
    gasCatalog,
    suppliers,
    sectors,
    units,
    defaultUnit: override.defaultUnit || units[0] || base.defaultUnit,
    defaultSector: override.defaultSector || sectors[0] || base.defaultSector,
    conversionRules: override.conversionRules || base.conversionRules
  };
}

export function getReceiptItems(receipt: Pick<
  GasReceipt,
  'id' | 'gasCode' | 'gasName' | 'gasFullName' | 'supplier' | 'quantity' | 'unit' | 'conversionFactor' | 'convertedQuantity' | 'items'
>): GasReceiptItem[] {
  if (Array.isArray(receipt.items) && receipt.items.length > 0) {
    return receipt.items;
  }
  return [
    {
      id: `${receipt.id || 'item'}-0`,
      gasCode: receipt.gasCode || '',
      gasName: receipt.gasName || receipt.gasFullName || '',
      gasFullName: receipt.gasFullName || receipt.gasName || '',
      supplier: receipt.supplier || '',
      quantity: Number(receipt.quantity) || 0,
      unit: receipt.unit || 'Cilindros',
      conversionFactor: Number(receipt.conversionFactor) || 1,
      convertedQuantity: Number(receipt.convertedQuantity) || 0
    }
  ];
}

export function summarizeReceiptItems(items: GasReceiptItem[]): {
  gasCode: string;
  gasName: string;
  gasFullName: string;
  supplier: string;
  quantity: number;
  unit: UnitType;
  conversionFactor: number;
  convertedQuantity: number;
} {
  if (!items || items.length === 0) {
    return {
      gasCode: '',
      gasName: '',
      gasFullName: '',
      supplier: '',
      quantity: 0,
      unit: 'Cilindros',
      conversionFactor: 1,
      convertedQuantity: 0
    };
  }

  if (items.length === 1) {
    const only = items[0];
    return {
      gasCode: only.gasCode,
      gasName: only.gasName,
      gasFullName: only.gasFullName.slice(0, 250),
      supplier: String(only.supplier).slice(0, 95),
      quantity: Number(only.quantity) || 0,
      unit: only.unit,
      conversionFactor: Number(only.conversionFactor) || 1,
      convertedQuantity: Math.round((Number(only.convertedQuantity) || 0) * 100) / 100
    };
  }

  const totalQty = Math.round(items.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0) * 100) / 100;
  const totalConv = Math.round(items.reduce((acc, it) => acc + (Number(it.convertedQuantity) || 0), 0) * 100) / 100;
  const uniqueUnits = Array.from(new Set(items.map(i => i.unit).filter(Boolean)));
  const uniqueSuppliers = Array.from(new Set(items.map(i => i.supplier).filter(Boolean)));
  const codesSummary = items.map(i => i.gasCode).filter(Boolean).join(', ');
  const namesJoined = items.map(i => `${i.gasName} (${i.quantity} ${i.unit})`).join(' + ');
  const fullSummary = `${items.length} itens: ${items.map(i => i.gasCode || i.gasName).join(', ')}`;

  return {
    gasCode: (codesSummary || `${items.length} GASES`).slice(0, 80),
    gasName: namesJoined.slice(0, 200),
    gasFullName: fullSummary.slice(0, 250),
    supplier: uniqueSuppliers.join(', ').slice(0, 95),
    quantity: totalQty > 0 ? totalQty : 1,
    unit: (uniqueUnits.length === 1 ? uniqueUnits[0] : 'Misto').slice(0, 28) as UnitType,
    conversionFactor: totalQty > 0 ? Math.max(0.01, Math.round((totalConv / totalQty) * 100) / 100) : 1,
    convertedQuantity: totalConv
  };
}

export function calculateOverallStatus(
  qtyCheck: QuantityCheck,
  pkgCondition: PackageCondition,
  docCheck: DocCheck
): OverallStatus {
  if (
    qtyCheck === 'Não conforme' ||
    pkgCondition === 'Não conforme' ||
    docCheck === 'Não conforme' ||
    String(qtyCheck).toLowerCase().includes('diverg') ||
    String(pkgCondition).toLowerCase().includes('diverg') ||
    String(docCheck).toLowerCase().includes('diverg') ||
    String(qtyCheck).toLowerCase().includes('avaria') ||
    String(pkgCondition).toLowerCase().includes('avaria') ||
    String(docCheck).toLowerCase().includes('avaria')
  ) {
    return 'divergencia';
  }
  return 'conforme';
}
