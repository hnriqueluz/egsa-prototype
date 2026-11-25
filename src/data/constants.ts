import { GasItem, SectorType, UnitType, QuantityCheck, PackageCondition, DocCheck, OverallStatus, GasReceipt } from '../types';

export const GAS_CATALOG: GasItem[] = [
  // 11 White Martins
  {
    id: 'wm-01',
    code: 'GAS-001',
    name: 'CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    fullName: 'GAS-001 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-02',
    code: 'GAS-002',
    name: 'OXIGENIO GASOSO',
    fullName: 'GAS-002 - OXIGENIO GASOSO',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-03',
    code: 'GAS-003',
    name: 'OXIGENIO IND CES LINDE 600L 120M3V ONU1072 COMPRIMIDO 2.2 5.1 25',
    fullName: 'GAS-003 - OXIGENIO IND CES LINDE 600L 120M3V ONU1072 COMPRIMIDO 2.2 5.1 25',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },
  {
    id: 'wm-04',
    code: 'GAS-004',
    name: 'ONU 1072 OXIGENIO, COMPRIMIDO 2.2 (5.1) 25 OXIGENIO CL CES 600L 120M3V',
    fullName: 'GAS-004 - ONU 1072 OXIGENIO, COMPRIMIDO 2.2 (5.1) 25 OXIGENIO CL CES 600L 120M3V',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },
  {
    id: 'wm-05',
    code: 'GAS-005',
    name: 'NITROGENIO GASOSO ONU - 10M3',
    fullName: 'GAS-005 - NITROGENIO GASOSO ONU - 10M3',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-06',
    code: 'GAS-006',
    name: 'ONU 1066 NITROGENIO, COMPRIMIDO 2.2 20 NITROGENIO CL CES 600L 120M3V',
    fullName: 'GAS-006 - ONU 1066 NITROGENIO, COMPRIMIDO 2.2 20 NITROGENIO CL CES 600L 120M3V',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },
  {
    id: 'wm-07',
    code: 'GAS-007',
    name: 'HELIO COMPRIMIDO PUREZA 4.5',
    fullName: 'GAS-007 - HELIO COMPRIMIDO PUREZA 4.5',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-08',
    code: 'GAS-008',
    name: 'ACETILENO GAS DMF CIL. CESTA 9K - UN1001 - DISSOLVIDO 2.1',
    fullName: 'GAS-008 - ACETILENO GAS DMF CIL. CESTA 9K - UN1001 - DISSOLVIDO 2.1',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },
  {
    id: 'wm-09',
    code: 'GAS-009',
    name: 'CILINDRO DE ARGONIO GASOSO',
    fullName: 'GAS-009 - CILINDRO DE ARGONIO GASOSO',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-10',
    code: 'GAS-010',
    name: 'CILINDRO DE STARGOLD FREE CILINDRO T 9,4M3 (INOX 2)',
    fullName: 'GAS-010 - CILINDRO DE STARGOLD FREE CILINDRO T 9,4M3 (INOX 2)',
    supplier: 'White Martins',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'wm-11',
    code: 'GAS-011',
    name: 'CES STARGOLD PLUS - CILINDRO DE GÁS COM CAPACIDADE DE 10M³',
    fullName: 'GAS-011 - CES STARGOLD PLUS - CILINDRO DE GÁS COM CAPACIDADE DE 10M³',
    supplier: 'White Martins',
    defaultUnit: 'Cesta'
  },

  // 1 Messer
  {
    id: 'ms-01',
    code: 'GAS-012',
    name: 'NITROGENIO CES LINDE 600L 120M3V ONU 1066 COMPRIMIDO 2.2 20',
    fullName: 'GAS-012 - NITROGENIO CES LINDE 600L 120M3V ONU 1066 COMPRIMIDO 2.2 20',
    supplier: 'Messer',
    defaultUnit: 'Cesta'
  },

  // 3 Copa Energia
  {
    id: 'ce-01',
    code: 'GAS-013',
    name: 'GAS EMPILHADEIRA',
    fullName: 'GAS-013 - GAS EMPILHADEIRA',
    supplier: 'Copa Energia',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'ce-02',
    code: 'GAS-014',
    name: 'GAS GLP PRODUÇÃO',
    fullName: 'GAS-014 - GAS GLP PRODUÇÃO',
    supplier: 'Copa Energia',
    defaultUnit: 'Cilindros'
  },
  {
    id: 'ce-03',
    code: 'GAS-015',
    name: 'GAS DE COZINHA',
    fullName: 'GAS-015 - GAS DE COZINHA',
    supplier: 'Copa Energia',
    defaultUnit: 'Cilindros'
  }
];

export const SECTORS: SectorType[] = [
  'Criogenia',
  'Vaso',
  'Semi Acabado',
  'Montagem Final',
  'UBR',
  'Reforma',
  'Banco de Corte',
  'Cozinha',
  'Oficina'
];

export const UNITS: UnitType[] = [
  'Cilindros',
  'Cesta',
  'm³',
  'Litros',
  'Kg',
  'Unidades',
  'Tonelada'
];

/**
 * MOTOR DE REGRAS DE CONVERSÃO MATEMÁTICA
 * - Se Gás == "GAS EMPILHADEIRA" -> Fator = 1 (Prioritário, qualquer unidade).
 * - Senão: se Unidade == "Cilindros" -> Fator = 10; se Unidade == "Cesta" -> Fator = 120; Demais unidades -> Fator = 1.
 * - Quantidade Convertida = Quantidade * Fator.
 */
export function calculateConversion(
  gasFullName: string,
  unit: UnitType | string,
  quantity: number
): { factor: number; convertedQuantity: number } {
  const sanitizedQty = Math.max(0, isNaN(quantity) ? 0 : quantity);

  if (gasFullName && gasFullName.toUpperCase().includes('GAS EMPILHADEIRA')) {
    return {
      factor: 1,
      convertedQuantity: sanitizedQty * 1
    };
  }

  let factor = 1;
  const unitLower = (unit || '').toLowerCase();

  if (unitLower === 'cilindros' || unitLower === 'cilindro') {
    factor = 10;
  } else if (unitLower === 'cesta' || unitLower === 'cestas') {
    factor = 120;
  } else {
    factor = 1;
  }

  const converted = Math.round(sanitizedQty * factor * 100) / 100;
  return {
    factor,
    convertedQuantity: converted
  };
}

/**
 * Retorna a unidade de medida adequada para a quantidade convertida
 */
export function getConvertedUnitLabel(unit: UnitType | string, factor: number = 1): string {
  const u = (unit || '').toLowerCase();
  if (u === 'm³' || u === 'm3') return 'm³';
  if (u === 'kg') return 'kg';
  if (u === 'litros' || u === 'l') return 'L';
  if (u === 'tonelada' || u === 't') return 't';
  if (u === 'unidades' || u === 'un') return 'un.';
  if (u === 'cilindros' || u === 'cilindro' || u === 'cesta' || u === 'cestas') {
    return factor > 1 ? 'm³' : 'un.';
  }
  return u;
}

/**
 * Avaliação geral do status de conformidade
 */
export function calculateOverallStatus(
  qtyCheck: QuantityCheck,
  pkgCondition: PackageCondition,
  docCheck: DocCheck
): OverallStatus {
  if (qtyCheck === 'Com divergência' || pkgCondition === 'Não conforme' || docCheck === 'Com divergência') {
    return 'divergencia';
  }
  if (qtyCheck === 'Pendente' || docCheck === 'Pendente') {
    return 'pendente';
  }
  return 'conforme';
}

/**
 * Registros sintéticos iniciais para fallback offline e demonstração
 */
export const INITIAL_RECEIPTS_DATA: GasReceipt[] = [
  {
    id: 'demo-rec-001',
    dateTime: '2026-11-09T11:04:00',
    date: '2026-11-09',
    time: '11:04',
    gasCode: 'GAS-001',
    gasName: 'CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    gasFullName: 'GAS-001 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    supplier: 'White Martins',
    invoiceNumber: 'Sem NF',
    quantity: 14,
    unit: 'Cilindros',
    conversionFactor: 10,
    convertedQuantity: 140,
    sector: 'UBR',
    responsiblePerson: 'Operador Demo 1',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-09T14:27:23.051Z'
  },
  {
    id: 'demo-rec-002',
    dateTime: '2026-11-09T11:04:00',
    date: '2026-11-09',
    time: '11:04',
    gasCode: 'GAS-010',
    gasName: 'CILINDRO DE STARGOLD FREE CILINDRO T 9,4M3 (INOX 2)',
    gasFullName: 'GAS-010 - CILINDRO DE STARGOLD FREE CILINDRO T 9,4M3 (INOX 2)',
    supplier: 'White Martins',
    invoiceNumber: 'Sem NF',
    quantity: 2,
    unit: 'Cilindros',
    conversionFactor: 10,
    convertedQuantity: 20,
    sector: 'Criogenia',
    responsiblePerson: 'Operador Demo 1',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-09T14:10:08.899Z'
  },
  {
    id: 'demo-rec-003',
    dateTime: '2026-11-06T15:25:00',
    date: '2026-11-06',
    time: '15:25',
    gasCode: 'GAS-013',
    gasName: 'GAS EMPILHADEIRA',
    gasFullName: 'GAS-013 - GAS EMPILHADEIRA',
    supplier: 'Copa Energia',
    invoiceNumber: 'Sem NF',
    quantity: 1,
    unit: 'Cilindros',
    conversionFactor: 1,
    convertedQuantity: 1,
    sector: 'Montagem Final',
    responsiblePerson: 'Operador Demo 2',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-06T18:31:42.245Z'
  },
  {
    id: 'demo-rec-004',
    dateTime: '2026-11-06T12:26:00',
    date: '2026-11-06',
    time: '12:26',
    gasCode: 'GAS-009',
    gasName: 'CILINDRO DE ARGONIO GASOSO',
    gasFullName: 'GAS-009 - CILINDRO DE ARGONIO GASOSO',
    supplier: 'White Martins',
    invoiceNumber: 'Sem NF',
    quantity: 1,
    unit: 'Cilindros',
    conversionFactor: 10,
    convertedQuantity: 10,
    sector: 'Semi Acabado',
    responsiblePerson: 'Conferente Demo',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-06T16:39:04.049Z'
  },
  {
    id: 'demo-rec-005',
    dateTime: '2026-11-06T12:26:00',
    date: '2026-11-06',
    time: '12:26',
    gasCode: 'GAS-001',
    gasName: 'CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    gasFullName: 'GAS-001 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    supplier: 'White Martins',
    invoiceNumber: 'Sem NF',
    quantity: 3,
    unit: 'Cilindros',
    conversionFactor: 10,
    convertedQuantity: 30,
    sector: 'Semi Acabado',
    responsiblePerson: 'Conferente Demo',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-06T16:38:35.748Z'
  },
  {
    id: 'demo-rec-006',
    dateTime: '2026-11-06T12:26:00',
    date: '2026-11-06',
    time: '12:26',
    gasCode: 'GAS-001',
    gasName: 'CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    gasFullName: 'GAS-001 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    supplier: 'White Martins',
    invoiceNumber: 'Sem NF',
    quantity: 1,
    unit: 'Cilindros',
    conversionFactor: 10,
    convertedQuantity: 10,
    sector: 'Reforma',
    responsiblePerson: 'Conferente Demo',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-06T16:37:58.265Z'
  },
  {
    id: 'demo-rec-007',
    dateTime: '2026-11-06T12:26:00',
    date: '2026-11-06',
    time: '12:26',
    gasCode: 'GAS-009',
    gasName: 'CILINDRO DE ARGONIO GASOSO',
    gasFullName: 'GAS-009 - CILINDRO DE ARGONIO GASOSO',
    supplier: 'White Martins',
    invoiceNumber: 'Sem NF',
    quantity: 1,
    unit: 'Cilindros',
    conversionFactor: 10,
    convertedQuantity: 10,
    sector: 'Criogenia',
    responsiblePerson: 'Conferente Demo',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-06T15:28:46.052Z'
  },
  {
    id: 'demo-rec-008',
    dateTime: '2026-11-06T12:26:00',
    date: '2026-11-06',
    time: '12:26',
    gasCode: 'GAS-001',
    gasName: 'CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    gasFullName: 'GAS-001 - CILINDRO DE STARGOLD PLUS CILINDRO T 10M3 (FERRO 15)',
    supplier: 'White Martins',
    invoiceNumber: 'Sem NF',
    quantity: 6,
    unit: 'Cilindros',
    conversionFactor: 10,
    convertedQuantity: 60,
    sector: 'UBR',
    responsiblePerson: 'Conferente Demo',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-06T15:27:44.274Z'
  },
  {
    id: 'demo-rec-009',
    dateTime: '2026-11-04T16:06:00',
    date: '2026-11-04',
    time: '16:06',
    gasCode: 'GAS-013',
    gasName: 'GAS EMPILHADEIRA',
    gasFullName: 'GAS-013 - GAS EMPILHADEIRA',
    supplier: 'Copa Energia',
    invoiceNumber: '000101',
    quantity: 7,
    unit: 'Cilindros',
    conversionFactor: 1,
    convertedQuantity: 7,
    sector: 'Vaso',
    responsiblePerson: 'Operador Demo 1',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-06T19:27:45.466Z'
  },
  {
    id: 'demo-rec-010',
    dateTime: '2026-11-03T09:15:00',
    date: '2026-11-03',
    time: '09:15',
    gasCode: 'GAS-012',
    gasName: 'NITROGENIO CES LINDE 600L 120M3V ONU 1066 COMPRIMIDO 2.2 20',
    gasFullName: 'GAS-012 - NITROGENIO CES LINDE 600L 120M3V ONU 1066 COMPRIMIDO 2.2 20',
    supplier: 'Messer',
    invoiceNumber: '000102',
    quantity: 2,
    unit: 'Cesta',
    conversionFactor: 120,
    convertedQuantity: 240,
    sector: 'Criogenia',
    responsiblePerson: 'Operador Demo 3',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-03T09:20:00.000Z'
  },
  {
    id: 'demo-rec-011',
    dateTime: '2026-11-02T14:30:00',
    date: '2026-11-02',
    time: '14:30',
    gasCode: 'GAS-002',
    gasName: 'OXIGENIO GASOSO',
    gasFullName: 'GAS-002 - OXIGENIO GASOSO',
    supplier: 'White Martins',
    invoiceNumber: '000103',
    quantity: 5,
    unit: 'Cilindros',
    conversionFactor: 10,
    convertedQuantity: 50,
    sector: 'Oficina',
    responsiblePerson: 'Operador Demo 1',
    quantityCheck: 'Conforme',
    packageCondition: 'Conforme',
    docCheck: 'Conforme',
    overallStatus: 'conforme',
    observations: '',
    createdAt: '2026-11-02T14:35:00.000Z'
  }
];
