import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CompanyProfile, GasReceipt } from '../types';
import { COMPANY_PROFILES, getCompanyProfile, getReceiptItems } from '../data/companies';

export function exportReceiptsToPdf(receipts: GasReceipt[], company?: CompanyProfile): void {
  const safeReceipts = receipts || [];
  const activeCompany = company || COMPANY_PROFILES.EGSA;

  // Documento A4 Paisagem (297mm x 210mm; área útil com margens de 14mm = 269mm)
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // 1. Cabeçalho Editorial
  doc.setFillColor(23, 54, 93); // #17365D
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setFillColor(2, 132, 199); // #0284C7 faixa de destaque
  doc.rect(0, 24, pageWidth, 1.4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text('RELATÓRIO DE RECEBIMENTO DE GASES', margin, 10.5);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text(`Unidade / Escopo: ${activeCompany.displayName}`, margin, 17);

  const now = new Date();
  const dateFormatted = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })}`;
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(`Emitido em ${dateFormatted}`, pageWidth - margin, 11, { align: 'right' });
  doc.setTextColor(186, 230, 253);
  doc.text(`${safeReceipts.length} ${safeReceipts.length === 1 ? 'registro' : 'registros'} no filtro`, pageWidth - margin, 17, { align: 'right' });

  // 2. Quadro de Indicadores (KPIs)
  const totalRegistros = safeReceipts.length;
  const volumeConvertido = safeReceipts.reduce(
    (acc, r) => acc + (Number(r.convertedQuantity) || 0),
    0
  );
  const conformes = safeReceipts.filter(r => r.overallStatus === 'conforme').length;
  const naoConformes = safeReceipts.filter(r => r.overallStatus !== 'conforme').length;
  const taxaConformidade = totalRegistros > 0 ? Math.round((conformes / totalRegistros) * 100) : 0;

  const kpiTop = 30;
  const gap = 4;
  const kpiWidth = (pageWidth - margin * 2 - gap * 3) / 4;
  const kpiHeight = 16;

  const kpis = [
    {
      label: 'ENTRADAS REGISTRADAS',
      val: String(totalRegistros),
      color: [23, 54, 93],
      bg: [241, 245, 249],
      border: [203, 213, 225]
    },
    {
      label: 'VOLUME CONVERTIDO TOTAL',
      val: `${volumeConvertido.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m³`,
      color: [2, 132, 199],
      bg: [240, 249, 255],
      border: [186, 230, 253]
    },
    {
      label: 'CONFORMES',
      val: `${conformes} (${taxaConformidade}%)`,
      color: [21, 128, 61],
      bg: [240, 253, 244],
      border: [187, 247, 208]
    },
    {
      label: 'NÃO CONFORMES',
      val: String(naoConformes),
      color: [185, 28, 28],
      bg: [254, 242, 242],
      border: [254, 202, 202]
    }
  ];

  kpis.forEach((k, i) => {
    const x = margin + i * (kpiWidth + gap);
    doc.setFillColor(k.bg[0], k.bg[1], k.bg[2]);
    doc.setDrawColor(k.border[0], k.border[1], k.border[2]);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, kpiTop, kpiWidth, kpiHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, x + 4, kpiTop + 5.2);

    doc.setFontSize(11.5);
    doc.setTextColor(k.color[0], k.color[1], k.color[2]);
    doc.text(k.val, x + 4, kpiTop + 12.2);
  });

  // 3. Tabela Analítica (total de larguras = 269mm exato)
  const tableData =
    safeReceipts.length > 0
      ? safeReceipts.map(r => {
          const statusText = r.overallStatus === 'conforme' ? 'Conforme' : 'Não conforme';
          const items = getReceiptItems(r);
          const companyShort = getCompanyProfile(r.companyId).shortName;
          const gasDisplay =
            items.length > 1
              ? items
                  .map(
                    it =>
                      `${it.gasCode ? `${it.gasCode} - ` : ''}${it.gasName} (${it.quantity} ${it.unit})`
                  )
                  .join('\n')
              : `${r.gasCode ? `${r.gasCode} - ` : ''}${r.gasName}`;
          const formattedDate = r.date ? r.date.split('-').reverse().join('/') : '-';

          return [
            `${formattedDate}${r.time ? `\n${r.time}` : ''}`,
            companyShort,
            r.invoiceNumber || 'Sem NF',
            gasDisplay,
            r.supplier || '-',
            `${r.quantity} ${r.unit}`,
            `×${r.conversionFactor}`,
            String(r.convertedQuantity),
            r.sector || '-',
            r.responsiblePerson || '-',
            statusText
          ];
        })
      : [
          [
            '-',
            '-',
            '-',
            'Nenhum recebimento encontrado para os filtros aplicados.',
            '-',
            '-',
            '-',
            '-',
            '-',
            '-',
            '-'
          ]
        ];

  autoTable(doc, {
    startY: kpiTop + kpiHeight + 6,
    head: [
      [
        'Data / Hora',
        'Empresa',
        'NF',
        'Gás / Código',
        'Fornecedor',
        'Qtd Orig.',
        'Fator',
        'Convertido',
        'Setor',
        'Conferente',
        'Status'
      ]
    ],
    body: tableData,
    theme: 'grid',
    styles: {
      overflow: 'linebreak',
      lineColor: [226, 232, 240],
      lineWidth: 0.2
    },
    headStyles: {
      fillColor: [23, 54, 93],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'left',
      cellPadding: 2.4
    },
    bodyStyles: {
      fontSize: 7.3,
      textColor: [30, 41, 59],
      cellPadding: 2.2,
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 19 },
      1: { cellWidth: 19, fontStyle: 'bold', textColor: [23, 54, 93] },
      2: { cellWidth: 20, fontStyle: 'bold' },
      3: { cellWidth: 58 },
      4: { cellWidth: 24 },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 13, halign: 'center' },
      7: { cellWidth: 21, halign: 'right', fontStyle: 'bold', textColor: [21, 128, 61] },
      8: { cellWidth: 23 },
      9: { cellWidth: 27 },
      10: { cellWidth: 23, halign: 'center' }
    },
    didParseCell: data => {
      if (data.section === 'body' && data.column.index === 10) {
        const val = String(data.cell.raw);
        if (val === 'Conforme') {
          data.cell.styles.textColor = [21, 128, 61];
          data.cell.styles.fillColor = [240, 253, 244];
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'Não conforme') {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fillColor = [254, 242, 242];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    margin: { left: margin, right: margin, bottom: 16 }
  });

  // Paginação consistente ("Página X de Y")
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${activeCompany.displayName} · Controle de Recebimento de Gases`,
      margin,
      pageHeight - 6.5
    );
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 6.5, {
      align: 'right'
    });
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const safeShort = activeCompany.shortName.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeShort}_Relatorio_Gases_${todayStr}.pdf`);
}
