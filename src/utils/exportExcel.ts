import XLSX from 'xlsx-js-style';
import { GasReceipt } from '../types';
import { GAS_CATALOG, SECTORS } from '../data/constants';

/**
 * Utilitário de Exportação de Alta Fidelidade Corporativa para Excel (.xlsx)
 * Utiliza SheetJS (xlsx-js-style) para garantir design profissional com:
 * - Cabeçalho institucional EGSA em Azul Marinho (#17365D)
 * - Quadro consolidado de indicadores executivos (KPIs)
 * - Tabela com zebragem elegante, bordas finas e alinhamentos tipográficos corretos
 * - Badges coloridos de conformidade (Verde para Conforme, Vermelho para Divergência, Amarelo para Pendente)
 * - Linha de totais gerais com bordas contábeis duplas
 * - Aba secundária com o catálogo mestre homologado e regras matemáticas de conversão
 */
export function exportReceiptsToExcel(receipts: GasReceipt[]): void {
  if (!receipts || receipts.length === 0) {
    alert('Nenhum registro disponível para exportação.');
    return;
  }

  const wb = XLSX.utils.book_new();

  // ==============================================================================
  // PALETA DE CORES INSTITUCIONAL EGSA (RGB HEX SEM # PARA SHEETJS)
  // ==============================================================================
  const C_NAVY = '17365D';       // Azul Marinho Primário
  const C_NAVY_DARK = '0D213A';  // Azul Marinho Escuro
  const C_NAVY_LIGHT = '234C7E'; // Azul Marinho Claro
  const C_WHITE = 'FFFFFF';
  const C_GRAY_BG = 'F8FAFC';    // Fundo zebrado suave
  const C_GRAY_BORDER = 'CBD5E1';// Borda suave
  const C_GRAY_TEXT = '475569';
  const C_DARK_TEXT = '0F172A';
  
  // Cores de Status
  const C_GREEN_BG = 'DCFCE7';
  const C_GREEN_TEXT = '166534';
  const C_RED_BG = 'FEE2E2';
  const C_RED_TEXT = '991B1B';
  const C_AMBER_BG = 'FEF3C7';
  const C_AMBER_TEXT = '92400E';

  // ==============================================================================
  // ESTILOS REUTILIZÁVEIS
  // ==============================================================================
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
  // ABA 1: CONTROLE DE RECEBIMENTOS (TABELA ANALÍTICA PRINCIPAL)
  // ==============================================================================
  const ws: any = {};
  const totalCols = 19; // A até S

  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');
  const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  // 1. BANNER INSTITUCIONAL (LINHAS 1 E 2)
  const titleText = 'EGSA DO BRASIL · SISTEMA DE CONTROLE E GESTÃO DE RECEBIMENTO DE GASES';
  const subtitleText = `Relatório Executivo de Auditoria Operacional de Pátio · Emitido em: ${dateStr} às ${timeStr} · Total de Registros: ${receipts.length}`;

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

  // 2. QUADRO CONSOLIDADO DE INDICADORES (KPIS) NAS LINHAS 4 E 5
  const totalEntradas = receipts.length;
  const volOriginal = receipts.reduce((acc, r) => acc + (Number(r.quantity) || 0), 0);
  const volConvertido = receipts.reduce((acc, r) => acc + (Number(r.convertedQuantity) || 0), 0);
  const countConforme = receipts.filter(r => r.overallStatus === 'conforme').length;
  const countDivergencia = receipts.filter(r => r.overallStatus === 'divergencia').length;
  const countPendente = receipts.filter(r => r.overallStatus === 'pendente').length;

  const kpis = [
    { label: 'TOTAL DE ENTRADAS', val: `${totalEntradas} registros`, colStart: 0, colEnd: 2, color: C_NAVY, bg: 'F1F5F9' },
    { label: 'VOLUME ORIGINAL', val: `${volOriginal.toLocaleString('pt-BR')} unid`, colStart: 3, colEnd: 5, color: '0284C7', bg: 'E0F2FE' },
    { label: 'VOLUME CONVERTIDO', val: `${volConvertido.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m³`, colStart: 6, colEnd: 8, color: '15803D', bg: 'DCFCE7' },
    { label: 'CONFORMES (100%)', val: `${countConforme} (${totalEntradas > 0 ? Math.round((countConforme/totalEntradas)*100) : 0}%)`, colStart: 9, colEnd: 11, color: '15803D', bg: 'DCFCE7' },
    { label: 'COM DIVERGÊNCIA', val: `${countDivergencia} registros`, colStart: 12, colEnd: 14, color: 'DC2626', bg: 'FEE2E2' },
    { label: 'PENDÊNCIAS', val: `${countPendente} registros`, colStart: 15, colEnd: 18, color: 'D97706', bg: 'FEF3C7' }
  ];

  kpis.forEach(k => {
    const colNameStart = XLSX.utils.encode_col(k.colStart);
    const cellL = `${colNameStart}4`;
    const cellV = `${colNameStart}5`;

    ws[cellL] = {
      v: k.label,
      t: 's',
      s: {
        fill: { fgColor: { rgb: k.bg } },
        font: { name: 'Segoe UI', sz: 8, bold: true, color: { rgb: C_GRAY_TEXT } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderThin
      }
    };

    ws[cellV] = {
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

  // 3. CABEÇALHO DA TABELA PRINCIPAL (LINHA 7)
  const headers = [
    'ITEM',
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
    'OBSERVAÇÕES OPERACIONAIS',
    'EVIDÊNCIA FOTOGRÁFICA'
  ];

  const headerRowIdx = 7; // 1-indexed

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

  // 4. LINHAS DE DADOS (A PARTIR DA LINHA 8)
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

    let statusText = 'CONFORME';
    let statusBg = C_GREEN_BG;
    let statusColor = C_GREEN_TEXT;

    if (r.overallStatus === 'divergencia') {
      statusText = 'COM DIVERGÊNCIA';
      statusBg = C_RED_BG;
      statusColor = C_RED_TEXT;
    } else if (r.overallStatus === 'pendente') {
      statusText = 'PENDENTE';
      statusBg = C_AMBER_BG;
      statusColor = C_AMBER_TEXT;
    }

    const rowData: { v: any; t: string; s: any }[] = [
      // 0: ITEM
      { v: idx + 1, t: 'n', s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 1: DATA
      { v: r.date ? r.date.substring(0, 10).split('-').reverse().join('/') : (r.dateTime ? r.dateTime.substring(0, 10).split('-').reverse().join('/') : '-'), t: 's', s: { ...baseStyle, font: { name: 'Consolas', sz: 9 }, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 2: HORA
      { v: r.time || '--:--', t: 's', s: { ...baseStyle, font: { name: 'Consolas', sz: 9 }, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 3: NOTA FISCAL
      { v: r.invoiceNumber, t: 's', s: { ...baseStyle, font: { name: 'Segoe UI', sz: 9, bold: true }, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 4: CÓDIGO GÁS
      { v: r.gasCode, t: 's', s: { ...baseStyle, font: { name: 'Consolas', sz: 8.5 }, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 5: DESCRIÇÃO DO GÁS
      { v: r.gasName, t: 's', s: { ...baseStyle, alignment: { horizontal: 'left', vertical: 'center' } } },
      // 6: FORNECEDOR
      { v: r.supplier, t: 's', s: { ...baseStyle, font: { name: 'Segoe UI', sz: 9, bold: true, color: { rgb: C_NAVY } }, alignment: { horizontal: 'left', vertical: 'center' } } },
      // 7: QTD ORIGINAL
      { v: Number(r.quantity) || 0, t: 'n', s: { ...baseStyle, font: { name: 'Segoe UI', sz: 9, bold: true }, alignment: { horizontal: 'right', vertical: 'center' }, numFmt: '#,##0.00' } },
      // 8: UNIDADE
      { v: r.unit, t: 's', s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 9: FATOR
      { v: Number(r.conversionFactor) || 1, t: 'n', s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' }, numFmt: '0' } },
      // 10: QTD CONVERTIDA
      { v: Number(r.convertedQuantity) || 0, t: 'n', s: { ...baseStyle, fill: { fgColor: { rgb: 'ECFDF5' } }, font: { name: 'Segoe UI', sz: 9.5, bold: true, color: { rgb: '047857' } }, alignment: { horizontal: 'right', vertical: 'center' }, numFmt: '#,##0.00' } },
      // 11: SETOR DESTINO
      { v: r.sector, t: 's', s: { ...baseStyle, alignment: { horizontal: 'left', vertical: 'center' } } },
      // 12: RESPONSÁVEL
      { v: r.responsiblePerson, t: 's', s: { ...baseStyle, alignment: { horizontal: 'left', vertical: 'center' } } },
      // 13: CONF. QUANTIDADE
      { v: r.quantityCheck, t: 's', s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 14: COND. EMBALAGENS
      { v: r.packageCondition, t: 's', s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 15: DOCUMENTAÇÃO
      { v: r.docCheck, t: 's', s: { ...baseStyle, alignment: { horizontal: 'center', vertical: 'center' } } },
      // 16: STATUS GERAL (BADGE DESTACADO)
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
      // 17: OBSERVAÇÕES
      { v: r.observations || '-', t: 's', s: { ...baseStyle, alignment: { horizontal: 'left', vertical: 'center' } } },
      // 18: EVIDÊNCIA FOTOGRÁFICA
      { 
        v: r.photoDataUrl ? 'Sim (Carimbo de Pátio)' : 'Não Anexada', 
        t: 's', 
        s: { 
          ...baseStyle, 
          font: { name: 'Segoe UI', sz: 8.5, italic: true, color: { rgb: r.photoDataUrl ? '0369A1' : '94A3B8' } },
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

  // 5. LINHA DE TOTAIS GERAIS CONSOLIDADOS
  const totalRowIdx = currentRow;

  // Células de A até G (Descrição do Total)
  for (let c = 0; c < 7; c++) {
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

  // Coluna H: Soma da Quantidade Original
  ws[XLSX.utils.encode_cell({ c: 7, r: totalRowIdx - 1 })] = {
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

  // Colunas I e J: vazias com estilo
  [8, 9].forEach(c => {
    ws[XLSX.utils.encode_cell({ c, r: totalRowIdx - 1 })] = {
      v: '',
      t: 's',
      s: {
        fill: { fgColor: { rgb: 'E2E8F0' } },
        border: borderTotal
      }
    };
  });

  // Coluna K: Soma da Quantidade Convertida (Destaque Principal)
  ws[XLSX.utils.encode_cell({ c: 10, r: totalRowIdx - 1 })] = {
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

  // Colunas L até S: Totais de status e fechamento
  for (let c = 11; c < totalCols; c++) {
    ws[XLSX.utils.encode_cell({ c, r: totalRowIdx - 1 })] = {
      v: c === 16 ? `${countConforme} Conf. / ${countDivergencia} Div.` : '',
      t: 's',
      s: {
        fill: { fgColor: { rgb: 'E2E8F0' } },
        font: { name: 'Segoe UI', sz: 8.5, bold: true, color: { rgb: C_GRAY_TEXT } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: borderTotal
      }
    };
  }

  // DEFINIR LIMITES DA PLANILHA (RANGE)
  ws['!ref'] = `A1:${XLSX.utils.encode_cell({ c: totalCols - 1, r: totalRowIdx - 1 })}`;

  // MESCLAGENS (MERGES)
  ws['!merges'] = [
    // Banner Principal
    { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } }, // A1:S1
    { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } }, // A2:S2
    
    // Cards de KPI
    { s: { r: 3, c: 0 }, e: { r: 3, c: 2 } }, { s: { r: 4, c: 0 }, e: { r: 4, c: 2 } },
    { s: { r: 3, c: 3 }, e: { r: 3, c: 5 } }, { s: { r: 4, c: 3 }, e: { r: 4, c: 5 } },
    { s: { r: 3, c: 6 }, e: { r: 3, c: 8 } }, { s: { r: 4, c: 6 }, e: { r: 4, c: 8 } },
    { s: { r: 3, c: 9 }, e: { r: 3, c: 11 } }, { s: { r: 4, c: 9 }, e: { r: 4, c: 11 } },
    { s: { r: 3, c: 12 }, e: { r: 3, c: 14 } }, { s: { r: 4, c: 12 }, e: { r: 4, c: 14 } },
    { s: { r: 3, c: 15 }, e: { r: 3, c: 18 } }, { s: { r: 4, c: 15 }, e: { r: 4, c: 18 } },

    // Linha de Totais (A até G)
    { s: { r: totalRowIdx - 1, c: 0 }, e: { r: totalRowIdx - 1, c: 6 } }
  ];

  // ALTURAS DAS LINHAS (!rows)
  const rowHeights = [
    { hpt: 36 }, // Linha 1 (Título Banner)
    { hpt: 20 }, // Linha 2 (Subtítulo)
    { hpt: 8 },  // Linha 3 (Espaço)
    { hpt: 16 }, // Linha 4 (KPI Labels)
    { hpt: 24 }, // Linha 5 (KPI Valores)
    { hpt: 10 }, // Linha 6 (Espaço)
    { hpt: 28 }, // Linha 7 (Headers)
  ];
  for (let i = 0; i < receipts.length; i++) {
    rowHeights.push({ hpt: 22 }); // Linhas de dados
  }
  rowHeights.push({ hpt: 26 }); // Linha de total
  ws['!rows'] = rowHeights;

  // LARGURAS DAS COLUNAS (!cols)
  ws['!cols'] = [
    { wch: 7 },   // A: ITEM
    { wch: 13 },  // B: DATA
    { wch: 9 },   // C: HORA
    { wch: 17 },  // D: NOTA FISCAL
    { wch: 16 },  // E: CÓDIGO GÁS
    { wch: 48 },  // F: DESCRIÇÃO DO GÁS
    { wch: 18 },  // G: FORNECEDOR
    { wch: 15 },  // H: QTD ORIGINAL
    { wch: 13 },  // I: UNIDADE
    { wch: 9 },   // J: FATOR
    { wch: 18 },  // K: QTD CONVERTIDA
    { wch: 18 },  // L: SETOR DESTINO
    { wch: 22 },  // M: RESPONSÁVEL
    { wch: 20 },  // N: CONF. QUANTIDADE
    { wch: 20 },  // O: COND. EMBALAGENS
    { wch: 18 },  // P: DOCUMENTAÇÃO
    { wch: 18 },  // Q: STATUS GERAL
    { wch: 38 },  // R: OBSERVAÇÕES
    { wch: 24 }   // S: EVIDÊNCIA FOTOGRÁFICA
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Recebimentos de Gases');

  // ==============================================================================
  // ABA 2: CATÁLOGO MESTRE E REGRAS DE CONVERSÃO EGSA
  // ==============================================================================
  const wsCat: any = {};
  
  wsCat['A1'] = {
    v: 'EGSA DO BRASIL · CATÁLOGO MESTRE DE GASES E REGRAS DE CONVERSÃO',
    t: 's',
    s: {
      fill: { fgColor: { rgb: C_NAVY } },
      font: { name: 'Segoe UI', sz: 13, bold: true, color: { rgb: C_WHITE } },
      alignment: { horizontal: 'center', vertical: 'center' }
    }
  };

  wsCat['A2'] = {
    v: 'Parâmetros corporativos oficiais de homologação e cálculo de conversão volumétrica de pátio',
    t: 's',
    s: {
      fill: { fgColor: { rgb: C_NAVY_DARK } },
      font: { name: 'Segoe UI', sz: 9, italic: true, color: { rgb: 'E2E8F0' } },
      alignment: { horizontal: 'center', vertical: 'center' }
    }
  };

  const catHeaders = ['CÓDIGO', 'ITEM / DESCRIÇÃO HOMOLOGADA', 'FORNECEDOR', 'UNIDADE PADRÃO', 'REGRA DE FATOR', 'OBSERVAÇÃO OPERACIONAL'];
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

  GAS_CATALOG.forEach((item, rIdx) => {
    const rNum = 5 + rIdx;
    const isSpecial = item.name.toUpperCase().includes('GAS EMPILHADEIRA');
    const bg = isSpecial ? 'FEF3C7' : (rIdx % 2 === 0 ? C_WHITE : C_GRAY_BG);

    const factorRule = isSpecial 
      ? 'FATOR 1 (EXCEÇÃO PRIORITÁRIA)' 
      : (item.defaultUnit === 'Cilindros' ? 'Fator 10' : (item.defaultUnit === 'Cesta' ? 'Fator 120' : 'Fator 1'));

    const obs = isSpecial
      ? 'Regra prioritária: Fator 1 para qualquer unidade selecionada (inclusive Cilindros).'
      : 'Conversão multiplicativa padrão por unidade recebida.';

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
          font: { name: 'Segoe UI', sz: 9, bold: ri.bold, color: { rgb: isSpecial ? '92400E' : C_DARK_TEXT } },
          border: borderThin,
          alignment: { horizontal: ri.align, vertical: 'center' }
        }
      };
    });
  });

  wsCat['!ref'] = `A1:F${5 + GAS_CATALOG.length}`;
  wsCat['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } }
  ];
  wsCat['!cols'] = [
    { wch: 16 }, // Código
    { wch: 54 }, // Descrição
    { wch: 18 }, // Fornecedor
    { wch: 16 }, // Unidade Padrão
    { wch: 28 }, // Regra de Fator
    { wch: 60 }  // Observação
  ];
  wsCat['!rows'] = [
    { hpt: 32 },
    { hpt: 20 },
    { hpt: 8 },
    { hpt: 24 }
  ];

  XLSX.utils.book_append_sheet(wb, wsCat, 'Catálogo Mestre & Regras');

  // ==============================================================================
  // GRAVAÇÃO E DOWNLOAD DO ARQUIVO XLSX
  // ==============================================================================
  const todayIso = new Date().toISOString().slice(0, 10);
  const fileName = `EGSA_Controle_Recebimento_Gases_${todayIso}.xlsx`;

  XLSX.writeFile(wb, fileName);
}
