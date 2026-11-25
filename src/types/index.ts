export type SupplierName = 'White Martins' | 'Messer' | 'Copa Energia';

export type UnitType = 'Cilindros' | 'Cesta' | 'm³' | 'Litros' | 'Kg' | 'Unidades' | 'Tonelada';

export type SectorType = 
  | 'Criogenia'
  | 'Vaso'
  | 'Semi Acabado'
  | 'Montagem Final'
  | 'UBR'
  | 'Reforma'
  | 'Banco de Corte'
  | 'Cozinha'
  | 'Oficina';

export type QuantityCheck = 'Conforme' | 'Com divergência' | 'Pendente';
export type PackageCondition = 'Conforme' | 'Não conforme';
export type DocCheck = 'Conforme' | 'Com divergência' | 'Pendente';

export type OverallStatus = 'conforme' | 'divergencia' | 'pendente';

export interface GasItem {
  id: string;
  code: string;
  name: string;
  fullName: string;
  supplier: SupplierName;
  defaultUnit: UnitType;
}

export interface GasReceipt {
  id: string;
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

export interface FilterState {
  search: string;
  startDate: string;
  endDate: string;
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

export type AccessMode = 'welcome' | 'patio' | 'master';

export type ViewTab = 'formulario' | 'dashboard' | 'historico';

