import XLSX from 'xlsx-js-style';
import { CompanyProfile, GasReceipt } from '../types';
import { COMPANY_PROFILES, getCompanyProfile, getReceiptItems } from '../data/companies';

function parseIsoDateForExcel(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const match = dateStr.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

/**
 * Exportação Corporativa para Excel (.xlsx) com filtros automáticos,
 * congelamento de cabeçalho, tipagem de datas/números e configuração de impressão.
 */
export function exportReceiptsToExcel(receipts: GasReceipt[], company?: CompanyProfile): void {
  if (!receipts || receipts.length === 0) {
    return;
  }

  const activeCompany = company || COMPANY_PROFILES.EGSA;
  const wb = XLSX.utils.book_new();

  const C_NAVY = '17365D';
  const C_NAVY_DARK = '0D213A';
  const C_NAVY_LIGHT = '234C7E';
  const C_WHITE = 'FFFFFF';
  const C_GRAY_BG = 'F8FAFC';
  const C_GRAY_BORDER = 'CBD5E1';
  const C_GRAY_TEXT = '475569';
  const C_DARK_TEXT = '0F172A';

  const C_GREEN_BG = 'DCFCE7';
  const C_GREEN_TEXT = '166534';
  const C_RED_BG = 'FEE2E2';
  const C_RED_TEXT = '991B1B';

  const borderThin = {
    top: { style: 'thin', color: { rgb: C_GRAY_BORDER } },
    bottom: { style: 'thin', color: { rgb: C_GRAY_BORDER } },
    left: { style: 'thin', color: { rgb: C_GRAY_BORDER } },
    right: { style: 'thin', color: { rgb: C_GRAY_BORDER } }
  };

  const borderTotal = {
    top: { style: 'thin', color: { rgb: C_NAVY } },
    bottom: { style: 'double', color: { rgb: C_NAVY } },
    left: { style: 'thin', color: { rgb: C_GRAY_BORDER } },
    right: { style: 'thin', color: { rgb: C_GRAY_BORDER } }
  };

  // ==============================================================================
  // ABA 1: RECEBIMENTOS DE GASES
  // ==============================================================================
  const ws: Record<string, unknown> = {};
  const totalCols = 20; // A até T

  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const titleText = `${activeCompany.displayName.toUpperCase()} · CONTROLE DE RECEBIMENTO DE GASES`;
  const subtitleText = `Emitido em ${dateStr} às ${timeStr} · ${receipts.length} ${
    receipts.length === 1 ? 'registro exportado' : 'registros exportados'
  }`;

  ws['A1'] = {
    v: titleText,
    t: 's',
    s: {
      fill: { fgColor: { rgb: C_NAVY } },
      font: { name: 'Segoe UI', sz: 14, bold: true, color: { rgb: C_WHITE } },
      alignment: { horizontal: 'center', vertical: 'center' }
    }
  };

  ws['A2'] = {
    v: subtitleText,
    t: 's',
    s: {
      fill: { fgColor: { rgb: C_NAVY_DARK } },
      font: { name: 'Segoe UI', sz: 9.5, italic: true, color: { rgb: 'E2E8F0' } },
      alignment: { horizontal: 'center', vertical: 'center' }
    }
  };

  const totalEntradas = receipts.length;
  const volOriginal = receipts.reduce((acc, r) => acc + (Number(r.quantity) || 0), 0);
  const volConvertido = receipts.reduce((acc, r) => acc + (Number(r.convertedQuantity) || 0), 0);
  const countConforme = receipts.filter(r => r.overallStatus === 'conforme').length;
  const countNaoConforme = receipts.filter(r => r.overallStatus !== 'conforme').length;

  const kpis = [
    {
      label: 'TOTAL DE ENTRADAS',
      val: `${totalEntradas} registros`,
      colStart: 0,
      colEnd: 2,
      color: C_NAVY,
      bg: 'F1F5F9'
    },
    {
      label: 'VOLUME ORIGINAL',
      val: `${volOriginal.toLocaleString('pt-BR')} unid`,
      colStart: 3,
      colEnd: 6,
      color: '0284C7',
      bg: 'E0F2FE'
    },
    {
      label: 'VOLUME CONVERTIDO',
      val: `${volConvertido.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m³`,
      colStart: 7,
      colEnd: 11,
      color: '15803D',
      bg: 'DCFCE7'
    },
    {
      label: 'CONFORMES',
      val: `${countConforme} (${
        totalEntradas > 0 ? Math.round((countConforme / totalEntradas) * 100) : 0
      }%)`,
      colStart: 12,
      colEnd: 15,
      color: '15803D',
      bg: 'DCFCE7'
    },
    {
      label: 'NÃO CONFORMES',
      val: `${countNaoConforme} registros`,
      colStart: 16,
      colEnd: 19,
      color: 'DC2626',
      bg: 'FEE2E2'
    }
  ];

  kpis.forEach(k => {
    const colNameStart = XLSX.utils.encode_col(k.colStart);
    ws[`${colNameStart}4`] = {
      v: k.label,
      t: 's',
      s: {
        fill: { fgColor: { rgb: k.bg } },
        font: { name: 'Segoe UI', sz: 8, bold: true, color: { rgb: C_GRAY_TEXT } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderThin
      }
    };

    ws[`${colNameStart}5`] = {
      v: k.val,
      t: 's',
      s: {
        fill: { fgColor: { rgb: k.bg } },
        font: { name: 'Segoe UI', sz: 11, bold: true, color: { rgb: k.color } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderThin
      }
    };
  });

  const headers = [
    'ITEM',
    'EMPRESA',
    'DATA',
    'HORA',
    'NOTA FISCAL',
    'CÓDIGO GÁS',
    'DESCRIÇÃO DO GÁS',
    'FORNECEDOR',
    'QTD ORIGINAL',
    'UNIDADE',
    'FATOR',
    'QTD CONVERTIDA',
    'SETOR DESTINO',
    'RESPONSÁVEL',
    'CONF. QUANTIDADE',
    'COND. EMBALAGENS',
    'DOCUMENTAÇÃO',
    'STATUS GERAL',
    'OBSERVAÇÕES',
    'EVIDÊNCIA FOTOGRÁFICA'
  ];

  const headerRowIdx = 7;

  headers.forEach((h, colIdx) => {
    const cellRef = XLSX.utils.encode_cell({ c: colIdx, r: headerRowIdx - 1 });
    ws[cellRef] = {
      v: h,
      t: 's',
      s: {
        fill: { fgColor: { rgb: C_NAVY } },
        font: { name: 'Segoe UI', sz: 9.5, bold: true, color: { rgb: C_WHITE } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        border: {
          top: { style: 'medium', color: { rgb: C_NAVY_DARK } },
          bottom: { style: 'medium', color: { rgb: C_NAVY_DARK } },
          left: { style: 'thin', color: { rgb: C_NAVY_LIGHT } },
          right: { style: 'thin', color: { rgb: C_NAVY_LIGHT } }
        }
      }
    };
  });

  let currentRow = headerRowIdx + 1;

  receipts.forEach((r, idx) => {
    const isEven = idx % 2 === 0;
    const bgRow = isEven ? C_WHITE : C_GRAY_BG;

    const baseStyle = {
      fill: { fgColor: { rgb: bgRow } },
      font: { name: 'Segoe UI', sz: 9, color: { rgb: C_DARK_TEXT } },
      border: borderThin,
      alignment: { vertical: 'center' }
    };

    const isConforme = r.overallStatus === 'conforme';
    const statusText = isConforme ? 'CONFORME' : 'NÃO CONFORME';
    const statusBg = isConforme ? C_GREEN_BG : C_RED_BG;
    const statusColor = isConforme ? C_GREEN_TEXT : C_RED_TEXT;

    const lineItems = getReceiptItems(r);
    const gasDescExcel =
      lineItems.length > 1
        ? lineItems
            .map(it => `${it.gasName} (${it.quantity} ${it.unit} ×${it.conversionFactor})`)
            .join(' | ')
        : r.gasName;

    const companyShort = getCompanyProfile(r.companyId).shortName;
    const parsedDate = parseIsoDateForExcel(r.date || r.dateTime);

    const rowData: Array<{ v: unknown; t: string; z?: string; s: Record<string, unknown> }> = [
      // 0: ITEM
      {
        v: idx + 1,
        t: 'n',
        s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' }, numFmt: '0' }
      },
      // 1: EMPRESA
      {
        v: companyShort,
        t: 's',
        s: {
          ...baseStyle,
          font: { name: 'Segoe UI', sz: 9, bold: true, color: { rgb: C_NAVY } },
          alignment: { horizontal: 'center', vertical: 'center' }
        }
      },
      // 2: DATA (tipo data real do Excel quando válida)
      parsedDate
        ? {
            v: parsedDate,
            t: 'd',
            z: 'dd/mm/yyyy',
            s: {
              ...baseStyle,
              font: { name: 'Consolas', sz: 9, color: { rgb: C_DARK_TEXT } },
              alignment: { horizontal: 'center', vertical: 'center' },
              numFmt: 'dd/mm/yyyy'
            }
          }
        : {
            v: '-',
            t: 's',
            s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } }
          },
      // 3: HORA
      {
        v: r.time || '--:--',
        t: 's',
        s: {
          ...baseStyle,
          font: { name: 'Consolas', sz: 9, color: { rgb: C_DARK_TEXT } },
          alignment: { horizontal: 'center', vertical: 'center' }
        }
      },
      // 4: NOTA FISCAL
      {
        v: r.invoiceNumber || 'Sem NF',
        t: 's',
        s: {
          ...baseStyle,
          font: { name: 'Segoe UI', sz: 9, bold: true, color: { rgb: C_DARK_TEXT } },
          alignment: { horizontal: 'center', vertical: 'center' }
        }
      },
      // 5: CÓDIGO GÁS
      {
        v: r.gasCode || '-',
        t: 's',
        s: {
          ...baseStyle,
          font: { name: 'Consolas', sz: 8.5, color: { rgb: C_DARK_TEXT } },
          alignment: { horizontal: 'center', vertical: 'center' }
        }
      },
      // 6: DESCRIÇÃO DO GÁS
      {
        v: gasDescExcel,
        t: 's',
        s: { ...baseStyle, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } }
      },
      // 7: FORNECEDOR
      {
        v: r.supplier || '-',
        t: 's',
        s: {
          ...baseStyle,
          font: { name: 'Segoe UI', sz: 9, bold: true, color: { rgb: C_NAVY } },
          alignment: { horizontal: 'left', vertical: 'center' }
        }
      },
      // 8: QTD ORIGINAL
      {
        v: Number(r.quantity) || 0,
        t: 'n',
        s: {
          ...baseStyle,
          font: { name: 'Segoe UI', sz: 9, bold: true, color: { rgb: C_DARK_TEXT } },
          alignment: { horizontal: 'right', vertical: 'center' },
          numFmt: '#,##0.00'
        }
      },
      // 9: UNIDADE
      {
        v: r.unit,
        t: 's',
        s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } }
      },
      // 10: FATOR
      {
        v: Number(r.conversionFactor) || 1,
        t: 'n',
        s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' }, numFmt: '0.##' }
      },
      // 11: QTD CONVERTIDA
      {
        v: Number(r.convertedQuantity) || 0,
        t: 'n',
        s: {
          ...baseStyle,
          fill: { fgColor: { rgb: 'ECFDF5' } },
          font: { name: 'Segoe UI', sz: 9.5, bold: true, color: { rgb: '047857' } },
          alignment: { horizontal: 'right', vertical: 'center' },
          numFmt: '#,##0.00'
        }
      },
      // 12: SETOR DESTINO
      {
        v: r.sector,
        t: 's',
        s: { ...baseStyle, alignment: { horizontal: 'left', vertical: 'center' } }
      },
      // 13: RESPONSÁVEL
      {
        v: r.responsiblePerson,
        t: 's',
        s: { ...baseStyle, alignment: { horizontal: 'left', vertical: 'center' } }
      },
      // 14: CONF. QUANTIDADE
      {
        v: r.quantityCheck,
        t: 's',
        s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } }
      },
      // 15: COND. EMBALAGENS
      {
        v: r.packageCondition,
        t: 's',
        s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } }
      },
      // 16: DOCUMENTAÇÃO
      {
        v: r.docCheck,
        t: 's',
        s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } }
      },
      // 17: STATUS GERAL
      {
        v: statusText,
        t: 's',
        s: {
          fill: { fgColor: { rgb: statusBg } },
          font: { name: 'Segoe UI', sz: 8.5, bold: true, color: { rgb: statusColor } },
          border: borderThin,
          alignment: { horizontal: 'center', vertical: 'center' }
        }
      },
      // 18: OBSERVAÇÕES
      {
        v: r.observations || '-',
        t: 's',
        s: { ...baseStyle, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } }
      },
      // 19: EVIDÊNCIA FOTOGRÁFICA
      {
        v: r.photoDataUrl ? 'Sim (Anexada)' : 'Não anexada',
        t: 's',
        s: {
          ...baseStyle,
          font: {
            name: 'Segoe UI',
            sz: 8.5,
            italic: true,
            color: { rgb: r.photoDataUrl ? '0369A1' : '94A3B8' }
          },
          alignment: { horizontal: 'center', vertical: 'center' }
        }
      }
    ];

    rowData.forEach((cell, cIdx) => {
      const cellRef = XLSX.utils.encode_cell({ c: cIdx, r: currentRow - 1 });
      ws[cellRef] = cell;
    });

    currentRow++;
  });

  // Linha de Totais (A até H descrição, I soma original, L soma convertida)
  const totalRowIdx = currentRow;

  for (let c = 0; c < 8; c++) {
    const ref = XLSX.utils.encode_cell({ c, r: totalRowIdx - 1 });
    ws[ref] = {
      v: c === 0 ? 'TOTAIS GERAIS CONSOLIDADOS' : '',
      t: 's',
      s: {
        fill: { fgColor: { rgb: 'E2E8F0' } },
        font: { name: 'Segoe UI', sz: 9.5, bold: true, color: { rgb: C_NAVY } },
        alignment: { horizontal: c === 0 ? 'left' : 'center', vertical: 'center' },
        border: borderTotal
      }
    };
  }

  // Coluna I (c=8): Soma Qtd Original
  ws[XLSX.utils.encode_cell({ c: 8, r: totalRowIdx - 1 })] = {
    v: volOriginal,
    t: 'n',
    s: {
      fill: { fgColor: { rgb: 'E2E8F0' } },
      font: { name: 'Segoe UI', sz: 10, bold: true, color: { rgb: C_NAVY } },
      alignment: { horizontal: 'right', vertical: 'center' },
      border: borderTotal,
      numFmt: '#,##0.00'
    }
  };

  // Colunas J e K (c=9,10)
  [9, 10].forEach(c => {
    ws[XLSX.utils.encode_cell({ c, r: totalRowIdx - 1 })] = {
      v: '',
      t: 's',
      s: { fill: { fgColor: { rgb: 'E2E8F0' } }, border: borderTotal }
    };
  });

  // Coluna L (c=11): Soma Qtd Convertida
  ws[XLSX.utils.encode_cell({ c: 11, r: totalRowIdx - 1 })] = {
    v: volConvertido,
    t: 'n',
    s: {
      fill: { fgColor: { rgb: 'DCFCE7' } },
      font: { name: 'Segoe UI', sz: 11, bold: true, color: { rgb: '166534' } },
      alignment: { horizontal: 'right', vertical: 'center' },
      border: borderTotal,
      numFmt: '#,##0.00'
    }
  };

  for (let c = 12; c < totalCols; c++) {
    ws[XLSX.utils.encode_cell({ c, r: totalRowIdx - 1 })] = {
      v: c === 17 ? `${countConforme} Conf. / ${countNaoConforme} Não Conf.` : '',
      t: 's',
      s: {
        fill: { fgColor: { rgb: 'E2E8F0' } },
        font: { name: 'Segoe UI', sz: 8.5, bold: true, color: { rgb: C_GRAY_TEXT } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderTotal
      }
    };
  }

  const lastDataRow = headerRowIdx + receipts.length;
  ws['!ref'] = `A1:${XLSX.utils.encode_cell({ c: totalCols - 1, r: totalRowIdx - 1 })}`;
  ws['!autofilter'] = { ref: `A${headerRowIdx}:T${lastDataRow}` };
  ws['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: headerRowIdx, topLeftCell: 'A8', activeCell: 'A8' }];
  ws['!pageSetup'] = { orientation: 'landscape', paperSize: 9, fitToWidth: 1, fitToHeight: 0 };

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
    ...kpis.flatMap(k => [
      { s: { r: 3, c: k.colStart }, e: { r: 3, c: k.colEnd } },
      { s: { r: 4, c: k.colStart }, e: { r: 4, c: k.colEnd } }
    ]),
    { s: { r: totalRowIdx - 1, c: 0 }, e: { r: totalRowIdx - 1, c: 7 } }
  ];

  const rowHeights = [
    { hpt: 34 },
    { hpt: 20 },
    { hpt: 8 },
    { hpt: 16 },
    { hpt: 24 },
    { hpt: 10 },
    { hpt: 28 }
  ];
  for (let i = 0; i < receipts.length; i++) {
    rowHeights.push({ hpt: 24 });
  }
  rowHeights.push({ hpt: 26 });
  ws['!rows'] = rowHeights;

  ws['!cols'] = [
    { wch: 7 },  // A: ITEM
    { wch: 13 }, // B: EMPRESA
    { wch: 13 }, // C: DATA
    { wch: 9 },  // D: HORA
    { wch: 17 }, // E: NOTA FISCAL
    { wch: 16 }, // F: CÓDIGO GÁS
    { wch: 46 }, // G: DESCRIÇÃO DO GÁS
    { wch: 18 }, // H: FORNECEDOR
    { wch: 15 }, // I: QTD ORIGINAL
    { wch: 13 }, // J: UNIDADE
    { wch: 9 },  // K: FATOR
    { wch: 17 }, // L: QTD CONVERTIDA
    { wch: 18 }, // M: SETOR DESTINO
    { wch: 22 }, // N: RESPONSÁVEL
    { wch: 19 }, // O: CONF. QUANTIDADE
    { wch: 19 }, // P: COND. EMBALAGENS
    { wch: 17 }, // Q: DOCUMENTAÇÃO
    { wch: 17 }, // R: STATUS GERAL
    { wch: 36 }, // S: OBSERVAÇÕES
    { wch: 20 }  // T: EVIDÊNCIA FOTOGRÁFICA
  ];

  XLSX.utils.book_append_sheet(wb, ws as XLSX.WorkSheet, 'Recebimentos de Gases');

  // ==============================================================================
  // ABA 2: CATÁLOGO E REGRAS DE CONVERSÃO
  // ==============================================================================
  const wsCat: Record<string, unknown> = {};

  wsCat['A1'] = {
    v: `${activeCompany.displayName.toUpperCase()} · CATÁLOGO DE GASES E FATORES DE CONVERSÃO`,
    t: 's',
    s: {
      fill: { fgColor: { rgb: C_NAVY } },
      font: { name: 'Segoe UI', sz: 13, bold: true, color: { rgb: C_WHITE } },
      alignment: { horizontal: 'center', vertical: 'center' }
    }
  };

  wsCat['A2'] = {
    v:
      activeCompany.conversionRules.generalRuleNote ||
      'Parâmetros de conversão aplicados automaticamente pelo sistema',
    t: 's',
    s: {
      fill: { fgColor: { rgb: C_NAVY_DARK } },
      font: { name: 'Segoe UI', sz: 9, italic: true, color: { rgb: 'E2E8F0' } },
      alignment: { horizontal: 'center', vertical: 'center' }
    }
  };

  const catHeaders = [
    'CÓDIGO',
    'DESCRIÇÃO DO GÁS',
    'FORNECEDOR',
    'UNIDADE PADRÃO',
    'REGRA DE FATOR',
    'OBSERVAÇÃO'
  ];
  catHeaders.forEach((ch, cIdx) => {
    wsCat[XLSX.utils.encode_cell({ c: cIdx, r: 3 })] = {
      v: ch,
      t: 's',
      s: {
        fill: { fgColor: { rgb: C_NAVY } },
        font: { name: 'Segoe UI', sz: 9.5, bold: true, color: { rgb: C_WHITE } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderThin
      }
    };
  });

  const catRowHeights = [{ hpt: 32 }, { hpt: 20 }, { hpt: 8 }, { hpt: 24 }];

  activeCompany.gasCatalog.forEach((item, rIdx) => {
    const rNum = 5 + rIdx;
    const gasUpper = item.fullName.toUpperCase();
    const matchedException = activeCompany.conversionRules.itemExceptions.find(ex =>
      ex.matchKeywords.some(kw => gasUpper.includes(kw.toUpperCase()))
    );
    const isSpecial = Boolean(matchedException);
    const bg = isSpecial ? 'FEF3C7' : rIdx % 2 === 0 ? C_WHITE : C_GRAY_BG;

    const defaultFactor =
      Object.entries(activeCompany.conversionRules.unitFactors).find(
        ([uName]) => uName.toLowerCase() === item.defaultUnit.toLowerCase()
      )?.[1] ?? 1;

    const factorRule = matchedException
      ? `Fator ${matchedException.factor} (Regra específica)`
      : `Fator ${defaultFactor}`;

    const obs = matchedException
      ? `${matchedException.application} (Fator ${matchedException.factor})`
      : 'Conversão padrão pela unidade recebida.';

    const rowItems = [
      { v: item.code, t: 's', align: 'center', bold: true },
      { v: item.name, t: 's', align: 'left', bold: false },
      { v: item.supplier, t: 's', align: 'left', bold: true },
      { v: item.defaultUnit, t: 's', align: 'center', bold: false },
      { v: factorRule, t: 's', align: 'center', bold: isSpecial },
      { v: obs, t: 's', align: 'left', bold: isSpecial }
    ];

    rowItems.forEach((ri, cIdx) => {
      wsCat[XLSX.utils.encode_cell({ c: cIdx, r: rNum - 1 })] = {
        v: ri.v,
        t: ri.t,
        s: {
          fill: { fgColor: { rgb: bg } },
          font: {
            name: 'Segoe UI',
            sz: 9,
            bold: ri.bold,
            color: { rgb: isSpecial ? '92400E' : C_DARK_TEXT }
          },
          border: borderThin,
          alignment: { horizontal: ri.align, vertical: 'center', wrapText: true }
        }
      };
    });
    catRowHeights.push({ hpt: 22 });
  });

  const lastCatRow = 4 + activeCompany.gasCatalog.length;
  wsCat['!ref'] = `A1:F${lastCatRow}`;
  wsCat['!autofilter'] = { ref: `A4:F${lastCatRow}` };
  wsCat['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 4, topLeftCell: 'A5', activeCell: 'A5' }];
  wsCat['!pageSetup'] = { orientation: 'landscape', paperSize: 9, fitToWidth: 1, fitToHeight: 0 };
  wsCat['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } }
  ];
  wsCat['!cols'] = [
    { wch: 16 },
    { wch: 52 },
    { wch: 18 },
    { wch: 16 },
    { wch: 28 },
    { wch: 54 }
  ];
  wsCat['!rows'] = catRowHeights;

  XLSX.utils.book_append_sheet(wb, wsCat as XLSX.WorkSheet, 'Catálogo & Regras');

  const todayIso = new Date().toISOString().slice(0, 10);
  const safeShort = activeCompany.shortName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safeShort}_Controle_Recebimento_Gases_${todayIso}.xlsx`;

  XLSX.writeFile(wb, fileName);
}
