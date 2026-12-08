import { GasItem, SectorType, UnitType, QuantityCheck, PackageCondition, DocCheck, OverallStatus, GasReceipt } from '../types';
import {
  COMPANY_PROFILES,
  EGSA_GAS_CATALOG,
  calculateCompanyConversion,
  getConvertedUnitLabel as getCompanyConvertedUnitLabel,
  calculateOverallStatus as calculateCompanyOverallStatus
} from './companies';

export const GAS_CATALOG: GasItem[] = EGSA_GAS_CATALOG;

export const SECTORS: SectorType[] = COMPANY_PROFILES.EGSA.sectors;

export const UNITS: UnitType[] = COMPANY_PROFILES.EGSA.units;

/**
 * MOTOR DE REGRAS DE CONVERSÃO MATEMÁTICA (compatível com chamadas legadas da EGSA e multiempresa)
 */
export function calculateConversion(
  gasFullName: string,
  unit: UnitType | string,
  quantity: number
): { factor: number; convertedQuantity: number } {
  return calculateCompanyConversion(gasFullName, unit, quantity, COMPANY_PROFILES.EGSA);
}

/**
 * Retorna a unidade de medida adequada para a quantidade convertida
 */
export function getConvertedUnitLabel(unit: UnitType | string, factor: number = 1): string {
  return getCompanyConvertedUnitLabel(unit, factor);
}

/**
 * Avaliação geral do status de conformidade
 */
export function calculateOverallStatus(
  qtyCheck: QuantityCheck,
  pkgCondition: PackageCondition,
  docCheck: DocCheck
): OverallStatus {
  return calculateCompanyOverallStatus(qtyCheck, pkgCondition, docCheck);
}

/**
 * Registros sintéticos iniciais (zerados conforme solicitação para banco de dados limpo e consistente)
 */
export const INITIAL_RECEIPTS_DATA: GasReceipt[] = [];

