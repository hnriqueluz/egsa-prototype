export type CompanyId = 'EGSA' | 'MILLENIUM' | 'DRINO' | 'ARCPIRA';

export type SupplierName =
  | 'White Martins'
  | 'Messer'
  | 'Copa Energia'
  | 'Nacional'
  | 'GH Granado'
  | 'Jaguarigas'
  | (string & {});

export type UnitType =
  | 'Cilindros'
  | 'Cilindro'
  | 'Cesta'
  | 'm³'
  | 'Litros'
  | 'Litro'
  | 'Kg'
  | 'Unidades'
  | 'Unidade'
  | 'Tonelada'
  | (string & {});

export type SectorType =
  | 'Criogenia'
  | 'Vaso'
  | 'Semi Acabado'
  | 'Montagem Final'
  | 'UBR'
  | 'Reforma'
  | 'Banco de Corte'
  | 'Cozinha'
  | 'Oficina'
  | 'Produção'
  | (string & {});

export type QuantityCheck = 'Conforme' | 'Não conforme';
export type PackageCondition = 'Conforme' | 'Não conforme';
export type DocCheck = 'Conforme' | 'Não conforme';

export type OverallStatus = 'conforme' | 'divergencia' | 'pendente';

export interface GasItem {
  id: string;
  code: string;
  name: string;
  fullName: string;
  supplier: SupplierName;
  defaultUnit: UnitType;
  active?: boolean;
}

export interface CompanyConversionException {
  itemReference: string;
  matchKeywords: string[];
  factor: number;
  application: string;
}

export interface CompanyProfile {
  id: CompanyId;
  displayName: string;
  shortName: string;
  tagline: string;
  isPrimary?: boolean;
  sourceFile?: string;
  gasCatalog: GasItem[];
  suppliers: SupplierName[];
  sectors: SectorType[];
  units: UnitType[];
  defaultUnit: UnitType;
  defaultSector: SectorType;
  conferenceRules: {
    quantityCheckOptions: QuantityCheck[];
    packageConditionOptions: PackageCondition[];
    docCheckOptions: DocCheck[];
  };
  conversionRules: {
    unitFactors: Record<string, number>;
    itemExceptions: CompanyConversionException[];
    generalRuleNote: string;
  };
  sourceObservations?: string[];
}

export interface CompanyConfigOverride {
  companyId: CompanyId;
  gasCatalog: GasItem[];
  suppliers: SupplierName[];
  sectors: SectorType[];
  units: UnitType[];
  defaultUnit: UnitType;
  defaultSector: SectorType;
  conversionRules: {
    unitFactors: Record<string, number>;
    itemExceptions: CompanyConversionException[];
    generalRuleNote: string;
  };
  updatedAt?: string;
  updatedBy?: string;
}

export interface GasReceiptItem {
  id: string;
  gasId?: string;
  gasCode: string;
  gasName: string;
  gasFullName: string;
  supplier: SupplierName;
  quantity: number;
  unit: UnitType;
  conversionFactor: number;
  convertedQuantity: number;
}

export interface GasReceipt {
  id: string;
  companyId: CompanyId;
  dateTime: string; // ISO string or YYYY-MM-DDTHH:mm
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  gasCode: string;
  gasName: string;
  gasFullName: string;
  supplier: SupplierName;
  invoiceNumber: string;
  quantity: number;
  unit: UnitType;
  conversionFactor: number;
  convertedQuantity: number;
  items?: GasReceiptItem[];
  sector: SectorType;
  responsiblePerson: string;
  quantityCheck: QuantityCheck;
  packageCondition: PackageCondition;
  docCheck: DocCheck;
  overallStatus: OverallStatus;
  observations?: string;
  photoDataUrl?: string;
  invoiceAttachmentUrl?: string;
  invoiceAttachmentName?: string;
  invoiceAttachmentType?: 'pdf' | 'image';
  createdAt: string;
}

export type PeriodFilter =
  | ''
  | 'today'
  | '7d'
  | '15d'
  | '30d'
  | '90d'
  | 'this_month'
  | 'last_month'
  | 'this_year';

export interface FilterState {
  search: string;
  period: PeriodFilter; // '' for all periods
  companyIds: CompanyId[];
  supplier: string; // '' for all
  sector: string; // '' for all
  gasType: string; // '' for all
  quantityCheck: string; // '' for all
  overallStatus: string; // '' for all
}

export interface MasterUser {
  username: string;
  name: string;
  role: 'master';
}

export type AccessMode = 'patio' | 'master';

export type AdminSection = 'dashboard' | 'historico' | 'controle' | 'onboarding';

export type ViewTab = 'formulario' | 'admin' | 'dashboard' | 'historico' | 'onboarding';
