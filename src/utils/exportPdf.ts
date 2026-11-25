import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GasReceipt } from '../types';

export function exportReceiptsToPdf(receipts: GasReceipt[]): void {
  if (!receipts || receipts.length === 0) {
    alert('Nenhum registro selecionado para gerar relatório em PDF.');
    return;
  }

  // Criar documento A4 em formato paisagem para acomodar dados analíticos com clareza
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // 1. Cabeçalho Institucional EGSA do Brasil
  doc.setFillColor(23, 54, 93); // #17365D Azul Marinho EGSA
  doc.rect(0, 0, pageWidth, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('EGSA DO BRASIL', 14, 10);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('SISTEMA DE CONTROLE E GESTÃO DE RECEBIMENTO DE GASES', 14, 16);

  const now = new Date();
  const dateFormatted = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  doc.setFontSize(8);
  doc.text(`Emissão: ${dateFormatted}`, pageWidth - 14, 16, { align: 'right' });

  // 2. Quadro de Indicadores Consolidados (KPIs)
  const totalRegistros = receipts.length;
  const volumeConvertido = receipts.reduce((acc, r) => acc + (Number(r.convertedQuantity) || 0), 0);
  const conformes = receipts.filter(r => r.overallStatus === 'conforme').length;
  const divergencias = receipts.filter(r => r.overallStatus === 'divergencia').length;
  const pendentes = receipts.filter(r => r.overallStatus === 'pendente').length;

  const kpiTop = 30;
  const kpiWidth = (pageWidth - 28 - 16) / 5;
  const kpiHeight = 16;

  const kpis = [
    { label: 'TOTAL ENTRADAS', val: String(totalRegistros), color: [23, 54, 93], bg: [241, 245, 249] },
    { label: 'VOLUME CONVERTIDO', val: `${volumeConvertido.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}`, color: [2, 132, 199], bg: [224, 242, 254] },
    { label: '100% CONFORMES', val: String(conformes), color: [22, 163, 74], bg: [220, 252, 231] },
    { label: 'DIVERGÊNCIAS', val: String(divergencias), color: [220, 38, 38], bg: [254, 226, 226] },
    { label: 'PENDÊNCIAS', val: String(pendentes), color: [217, 119, 6], bg: [254, 243, 199] }
  ];

  kpis.forEach((k, i) => {
    const x = 14 + i * (kpiWidth + 4);
    doc.setFillColor(k.bg[0], k.bg[1], k.bg[2]);
    doc.roundedRect(x, kpiTop, kpiWidth, kpiHeight, 2, 2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 4, kpiTop + 5);

    doc.setFontSize(12);
    doc.setTextColor(k.color[0], k.color[1], k.color[2]);
    doc.text(k.val, x + 4, kpiTop + 12);
  });

  // 3. Tabela Analítica de Recebimentos
  const tableData = receipts.map(r => {
    let statusText = 'Conforme';
    if (r.overallStatus === 'divergencia') statusText = 'Divergência';
    else if (r.overallStatus === 'pendente') statusText = 'Pendente';

    const shortGas = r.gasName.length > 38 ? `${r.gasName.slice(0, 36)}...` : r.gasName;

    return [
      r.date ? r.date.split('-').reverse().join('/') : '',
      r.invoiceNumber || 'S/N',
      shortGas,
      r.supplier,
      `${r.quantity} ${r.unit}`,
      String(r.conversionFactor),
      String(r.convertedQuantity),
      r.sector,
      r.responsiblePerson,
      statusText
    ];
  });

  autoTable(doc, {
    startY: kpiTop + kpiHeight + 6,
    head: [[
      'Data',
      'NF',
      'Tipo de Gás',
      'Fornecedor',
      'Qtd Original',
      'Fator',
      'Qtd Conv.',
      'Setor',
      'Responsável',
      'Status'
    ]],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [23, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
      cellPadding: 2.5
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
      cellPadding: 2
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 22, fontStyle: 'bold' },
      2: { cellWidth: 68 },
      3: { cellWidth: 26 },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 14, halign: 'center' },
      6: { cellWidth: 20, halign: 'right', fontStyle: 'bold', textColor: [22, 163, 74] },
      7: { cellWidth: 24 },
      8: { cellWidth: 28 },
      9: { cellWidth: 23, halign: 'center' }
    },
    didParseCell: (data) => {
      // Colorir a coluna de status
      if (data.section === 'body' && data.column.index === 9) {
        const val = String(data.cell.raw);
        if (val === 'Conforme') {
          data.cell.styles.textColor = [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Divergência') {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Pendente') {
          data.cell.styles.textColor = [217, 119, 6];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    margin: { left: 14, right: 14, bottom: 16 },
    didDrawPage: (data) => {
      // Rodapé
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text('EGSA DO BRASIL · Documento Executivo de Gestão Industrial', 14, pageHeight - 6);
      doc.text(`Página ${data.pageNumber}`, pageWidth - 14, pageHeight - 6, { align: 'right' });
    }
  });

  const todayStr = new Date().toISOString().slice(0, 10);
  doc.save(`EGSA_Relatorio_Executivo_Gases_${todayStr}.pdf`);
}
