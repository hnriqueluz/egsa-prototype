import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GasReceipt } from '../types';
import { getCompanyProfile, getConvertedUnitLabel, getReceiptItems } from '../data/companies';

export function exportIndividualReceiptPdf(receipt: GasReceipt): void {
  if (!receipt) return;
  const company = getCompanyProfile(receipt.companyId);
  const lineItems = getReceiptItems(receipt);
  const isMulti = lineItems.length > 1;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182mm

  let y = 34;

  const drawContinuationHeader = () => {
    doc.setFillColor(23, 54, 93);
    doc.rect(0, 0, pageWidth, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`FICHA DE RECEBIMENTO · ${company.displayName.toUpperCase()}`, margin, 7.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`NF: ${receipt.invoiceNumber || 'Sem NF'}`, pageWidth - margin, 7.5, {
      align: 'right'
    });
  };

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 18) {
      doc.addPage();
      drawContinuationHeader();
      y = 18;
    }
  };

  // 1. Cabeçalho Principal
  doc.setFillColor(23, 54, 93);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 26, pageWidth, 1.4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('FICHA DE RECEBIMENTO DE GÁS', margin, 11.5);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text(`${company.displayName} · Registro de Conferência`, margin, 18);

  const receiptId = receipt.id ? String(receipt.id).slice(0, 14) : 'REC';
  const dateFormatted = receipt.date ? receipt.date.split('-').reverse().join('/') : '-';
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(`Registro #${receiptId}`, pageWidth - margin, 11.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text(`${dateFormatted} às ${receipt.time || '00:00'}`, pageWidth - margin, 18, {
    align: 'right'
  });

  const drawSectionHeader = (title: string) => {
    checkPageBreak(16);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, y, contentWidth, 7.5, 1.2, 1.2, 'FD');
    doc.setTextColor(23, 54, 93);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.text(title.toUpperCase(), margin + 3, y + 5);
    y += 9.5;
  };

  const col1W = 52;
  const col2W = contentWidth - col1W;

  const drawRow = (
    label: string,
    value: string,
    isBold = false,
    valueColor: [number, number, number] = [15, 23, 42]
  ) => {
    const safeValue = value || '-';
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(8.3);
    const wrappedLines = doc.splitTextToSize(safeValue, col2W - 6);
    const rowHeight = Math.max(7.2, wrappedLines.length * 4.2 + 3);

    checkPageBreak(rowHeight + 1);

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, col1W, rowHeight, 'FD');
    doc.setFillColor(255, 255, 255);
    doc.rect(margin + col1W, y, col2W, rowHeight, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin + 3, y + 4.7);

    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(valueColor[0], valueColor[1], valueColor[2]);
    doc.text(wrappedLines, margin + col1W + 3, y + 4.7);

    y += rowHeight;
  };

  // Seção 1: Identificação
  drawSectionHeader('1. Dados do Recebimento e Documentação');
  drawRow('Unidade de Negócio', company.displayName, true, [23, 54, 93]);
  drawRow('Nota Fiscal (NF)', receipt.invoiceNumber || 'Sem NF', true);
  drawRow('Data e Horário', `${dateFormatted} às ${receipt.time || '-'}`);
  drawRow(
    'Arquivo da NF anexado',
    receipt.invoiceAttachmentName ? `Sim (${receipt.invoiceAttachmentName})` : 'Não anexado'
  );

  y += 4;

  // Seção 2: Gases
  if (isMulti) {
    drawSectionHeader(`2. Gases Recebidos e Conversão (${lineItems.length} itens)`);

    autoTable(doc, {
      startY: y,
      head: [['Código', 'Gás', 'Fornecedor', 'Qtd Orig.', 'Fator', 'Convertido']],
      body: lineItems.map(it => [
        it.gasCode || '-',
        it.gasName,
        it.supplier || '-',
        `${it.quantity} ${it.unit}`,
        `× ${it.conversionFactor}`,
        `${it.convertedQuantity} ${getConvertedUnitLabel(it.unit, it.conversionFactor)}`
      ]),
      theme: 'grid',
      styles: {
        overflow: 'linebreak',
        lineColor: [226, 232, 240],
        lineWidth: 0.2
      },
      headStyles: {
        fillColor: [23, 54, 93],
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 7.5,
        textColor: [15, 23, 42]
      },
      columnStyles: {
        0: { cellWidth: 25, fontStyle: 'bold' },
        1: { cellWidth: 62 },
        2: { cellWidth: 28 },
        3: { cellWidth: 24, halign: 'right' },
        4: { cellWidth: 14, halign: 'center' },
        5: { cellWidth: 29, halign: 'right', fontStyle: 'bold', textColor: [21, 128, 61] }
      },
      margin: { left: margin, right: margin }
    });

    y =
      ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 20) +
      2;
    drawRow('Total Consolidado Convertido', String(receipt.convertedQuantity), true, [21, 128, 61]);
    y += 4;
  } else {
    drawSectionHeader('2. Produto, Fornecedor e Conversão');
    drawRow('Fornecedor', receipt.supplier || '-', true);
    drawRow('Código do Produto', receipt.gasCode || '-');
    drawRow('Descrição do Gás', receipt.gasFullName || receipt.gasName || '-', true);
    drawRow('Quantidade Recebida', `${receipt.quantity} ${receipt.unit}`, true);
    drawRow('Fator de Conversão', `× ${receipt.conversionFactor}`);
    const convertedUnit = getConvertedUnitLabel(receipt.unit, receipt.conversionFactor);
    drawRow('Total Convertido', `${receipt.convertedQuantity} ${convertedUnit}`, true, [
      21, 128, 61
    ]);
    y += 4;
  }

  // Seção 3: Destinação e Responsável
  drawSectionHeader('3. Destino e Conferente');
  drawRow('Setor de Destino', receipt.sector || '-');
  drawRow('Responsável pela Conferência', receipt.responsiblePerson || '-', true);

  y += 4;

  // Seção 4: Conferência
  drawSectionHeader('4. Resultado da Conferência');
  drawRow(
    'Quantidade Entregue',
    receipt.quantityCheck || 'Conforme',
    true,
    receipt.quantityCheck === 'Conforme' ? [21, 128, 61] : [185, 28, 28]
  );
  drawRow(
    'Condição das Embalagens',
    receipt.packageCondition || 'Conforme',
    true,
    receipt.packageCondition === 'Conforme' ? [21, 128, 61] : [185, 28, 28]
  );
  drawRow(
    'Documentação Fiscal',
    receipt.docCheck || 'Conforme',
    true,
    receipt.docCheck === 'Conforme' ? [21, 128, 61] : [185, 28, 28]
  );

  const isConforme = receipt.overallStatus === 'conforme';
  drawRow(
    'Status Final',
    isConforme ? 'CONFORME' : 'NÃO CONFORME',
    true,
    isConforme ? [21, 128, 61] : [185, 28, 28]
  );

  y += 4;

  // Seção 5: Observações
  if (receipt.observations && receipt.observations.trim()) {
    drawSectionHeader('5. Observações');
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(8.3);

    const splitObs = doc.splitTextToSize(receipt.observations.trim(), contentWidth - 6);
    const obsHeight = Math.max(12, splitObs.length * 4.3 + 5);
    checkPageBreak(obsHeight + 4);

    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.rect(margin, y, contentWidth, obsHeight, 'FD');
    doc.text(splitObs, margin + 3, y + 5);
    y += obsHeight + 5;
  }

  // Seção 6: Evidência fotográfica (se presente em formato compatível)
  if (receipt.photoDataUrl && receipt.photoDataUrl.startsWith('data:image/')) {
    const photoBlockHeight = 56;
    checkPageBreak(photoBlockHeight + 12);
    drawSectionHeader('6. Foto do Recebimento');
    try {
      const imgType = receipt.photoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, y, 76, 52);
      doc.addImage(receipt.photoDataUrl, imgType, margin + 1, y + 1, 74, 50, undefined, 'FAST');
      y += 56;
    } catch {
      drawRow('Registro Fotográfico', 'Foto anexada no sistema digital');
      y += 3;
    }
  }

  // Assinaturas
  checkPageBreak(36);
  const sigBoxY = y + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('ASSINATURAS E CONFERÊNCIA NO PÁTIO', margin, sigBoxY);

  const sigWidth = (contentWidth - 12) / 2;
  const lineY = sigBoxY + 18;

  doc.setLineWidth(0.35);
  doc.setDrawColor(100, 116, 139);
  doc.line(margin, lineY, margin + sigWidth, lineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(
    receipt.responsiblePerson || 'Conferente Responsável',
    margin + sigWidth / 2,
    lineY + 4.5,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(`Conferente (${company.shortName})`, margin + sigWidth / 2, lineY + 8.5, {
    align: 'center'
  });

  const sig2X = margin + sigWidth + 12;
  doc.line(sig2X, lineY, sig2X + sigWidth, lineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text('Motorista / Entregador', sig2X + sigWidth / 2, lineY + 4.5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(`Transportador (${receipt.supplier || '-'})`, sig2X + sigWidth / 2, lineY + 8.5, {
    align: 'center'
  });

  // Paginação consistente
  const totalPages = doc.getNumberOfPages();
  const now = new Date();
  const emittedStr = `${now.toLocaleDateString('pt-BR')} ${now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })}`;

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`${company.displayName} · Ficha de Recebimento`, margin, pageHeight - 7);
    doc.text(
      `Emitido em ${emittedStr} · Página ${i} de ${totalPages}`,
      pageWidth - margin,
      pageHeight - 7,
      { align: 'right' }
    );
  }

  const nfClean = (receipt.invoiceNumber || 'S-NF').replace(/[^a-zA-Z0-9_-]/g, '_');
  const dateStr = receipt.date || new Date().toISOString().slice(0, 10);
  const safeShort = company.shortName.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeShort}_Ficha_Recebimento_NF_${nfClean}_${dateStr}.pdf`);
}
