import jsPDF from 'jspdf';
import { GasReceipt } from '../types';
import { getConvertedUnitLabel } from '../data/constants';

export function exportIndividualReceiptPdf(receipt: GasReceipt): void {
  if (!receipt) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // 1. Cabeçalho Institucional EGSA
  doc.setFillColor(23, 54, 93); // #17365D Azul Marinho EGSA
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('FICHA DE RECEBIMENTO DE GÁS', margin, 12);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('CONTROLE INDUSTRIAL E CONFERÊNCIA DE PÁTIO', margin, 18);

  // ID e Data no topo direito
  const receiptId = receipt.id ? (receipt.id.length > 12 ? receipt.id.slice(0, 12) : receipt.id) : 'REC-001';
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(`ID: ${receiptId}`, pageWidth - margin, 12, { align: 'right' });

  const dateFormatted = receipt.date ? receipt.date.split('-').reverse().join('/') : '';
  doc.setFont('helvetica', 'normal');
  doc.text(`Data: ${dateFormatted} às ${receipt.time || '00:00'}`, pageWidth - margin, 18, { align: 'right' });

  let y = 36;

  // Função auxiliar para desenhar seções em cartões
  const drawSectionHeader = (title: string) => {
    doc.setFillColor(241, 245, 249); // slate-100
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setDrawColor(203, 213, 225); // slate-300
    doc.rect(margin, y, contentWidth, 7, 'S');
    doc.setTextColor(23, 54, 93);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(title.toUpperCase(), margin + 3, y + 4.8);
    y += 10;
  };

  // Seção 1: Identificação do Recebimento e Nota Fiscal
  drawSectionHeader('1. Identificação da Entrega e Documentação');

  doc.setFontSize(8.5);
  doc.setLineWidth(0.2);

  // Tabela simples de 2 colunas
  const rowHeight = 7;
  const col1W = 45;
  const col2W = contentWidth - col1W;

  const drawRow = (label: string, value: string, isBold: boolean = false) => {
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, col1W, rowHeight);
    doc.rect(margin + col1W, y, col2W, rowHeight);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin + 3, y + 4.5);

    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(value, margin + col1W + 3, y + 4.5);

    y += rowHeight;
  };

  drawRow('Número da Nota Fiscal (NF):', receipt.invoiceNumber || 'Sem NF', true);
  drawRow('Data e Horário de Registro:', `${dateFormatted} às ${receipt.time || ''}`);
  drawRow('Documento Anexado:', receipt.invoiceAttachmentName ? `Sim (${receipt.invoiceAttachmentName})` : 'Não anexado');

  y += 4;

  // Seção 2: Especificação do Gás e Fornecedor
  drawSectionHeader('2. Especificação do Produto e Fornecedor');

  drawRow('Fornecedor Homologado:', receipt.supplier || '', true);
  drawRow('Código do Produto:', receipt.gasCode || '');
  drawRow('Descrição do Gás:', receipt.gasFullName || receipt.gasName || '', true);

  y += 4;

  // Seção 3: Quantidades e Unidades de Medida Originais
  drawSectionHeader('3. Dados Quantitativos e Conversão Volumétrica');

  // Preservação rigorosa da unidade de medida original
  drawRow('Quantidade Recebida (Original):', `${receipt.quantity} ${receipt.unit}`, true);
  drawRow('Fator de Conversão Aplicado:', `× ${receipt.conversionFactor}`);
  const convertedUnit = getConvertedUnitLabel(receipt.unit, receipt.conversionFactor);
  drawRow('Quantidade Convertida (Total):', `${receipt.convertedQuantity} ${convertedUnit}`, true);

  y += 4;

  // Seção 4: Destinação e Responsabilidade
  drawSectionHeader('4. Destinação Operacional e Conferente');

  drawRow('Setor de Destino:', receipt.sector || '');
  drawRow('Responsável pelo Recebimento:', receipt.responsiblePerson || '', true);

  y += 4;

  // Seção 5: Tríade de Conformidade
  drawSectionHeader('5. Relatório de Conformidade');

  drawRow('Conferência da Quantidade:', receipt.quantityCheck || 'Conforme');
  drawRow('Condição das Embalagens:', receipt.packageCondition || 'Conforme');
  drawRow('Documentação Fiscal:', receipt.docCheck || 'Conforme');

  let statusText = '100% CONFORME';
  if (receipt.overallStatus === 'divergencia') statusText = 'COM DIVERGÊNCIA';
  if (receipt.overallStatus === 'pendente') statusText = 'PENDENTE DE AVALIAÇÃO';

  drawRow('Status Geral de Aprovação:', statusText, true);

  y += 4;

  // Seção 6: Observações (se houver)
  if (receipt.observations) {
    drawSectionHeader('6. Observações Registradas');
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(8.5);

    const splitObs = doc.splitTextToSize(receipt.observations, contentWidth - 6);
    const obsHeight = Math.max(12, splitObs.length * 4.5 + 4);

    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, obsHeight);
    doc.text(splitObs, margin + 3, y + 5);

    y += obsHeight + 6;
  } else {
    y += 2;
  }

  // Seção 7: Campos de Assinatura para controle físico
  const sigBoxY = Math.min(y + 6, pageHeight - 45);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('ASSINATURAS E VALIDAÇÃO FÍSICA NO PÁTIO', margin, sigBoxY);

  const sigWidth = (contentWidth - 12) / 2;
  const lineY = sigBoxY + 18;

  // Assinatura 1: Conferente EGSA
  doc.setLineWidth(0.4);
  doc.setDrawColor(100, 116, 139);
  doc.line(margin, lineY, margin + sigWidth, lineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text(receipt.responsiblePerson || 'Conferente Responsável', margin + sigWidth / 2, lineY + 4, { align: 'center' });
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Responsável pelo Recebimento (EGSA)', margin + sigWidth / 2, lineY + 8, { align: 'center' });

  // Assinatura 2: Motorista / Transportador
  const sig2X = margin + sigWidth + 12;
  doc.line(sig2X, lineY, sig2X + sigWidth, lineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text('Assinatura do Motorista / Entregador', sig2X + sigWidth / 2, lineY + 4, { align: 'center' });
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(`Transportador (${receipt.supplier})`, sig2X + sigWidth / 2, lineY + 8, { align: 'center' });

  // Rodapé da página
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('EGSA DO BRASIL · Ficha Individual de Recebimento de Gás', margin, pageHeight - 8);
  const now = new Date();
  doc.text(`Emissão: ${now.toLocaleDateString('pt-BR')} ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, pageWidth - margin, pageHeight - 8, { align: 'right' });

  // Nome do arquivo PDF
  const nfClean = (receipt.invoiceNumber || 'S-NF').replace(/[^a-zA-Z0-9_-]/g, '_');
  const dateStr = receipt.date || new Date().toISOString().slice(0, 10);
  doc.save(`Ficha_Recebimento_NF_${nfClean}_${dateStr}.pdf`);
}
