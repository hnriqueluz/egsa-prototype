import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CompanyProfile } from '../types';
import { EGSA_GAS_CATALOG, COMPANY_PROFILES } from '../data/companies';

export function exportTutorialPdf(company?: CompanyProfile): void {
  const activeCompany = company || COMPANY_PROFILES.EGSA;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182mm

  let y = 14;

  const drawPageHeader = () => {
    doc.setFillColor(23, 54, 93); // #17365D
    doc.rect(0, 0, pageWidth, 12, 'F');
    doc.setFillColor(2, 132, 199); // #0284C7
    doc.rect(0, 12, pageWidth, 0.8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('EGSA DO BRASIL · GUIA PRÁTICO DE RECEBIMENTO DE GASES', margin, 7.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Guia do Usuário', pageWidth - margin, 7.5, { align: 'right' });
  };

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 16) {
      doc.addPage();
      drawPageHeader();
      y = 18;
    }
  };

  const drawSectionTitle = (title: string, subtitle?: string) => {
    checkPageBreak(18);
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, y, contentWidth, subtitle ? 12.5 : 8.5, 1.5, 1.5, 'FD');

    doc.setTextColor(23, 54, 93);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.8);
    doc.text(title.toUpperCase(), margin + 3.5, y + 5.5);

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(100, 116, 139);
      doc.text(subtitle, margin + 3.5, y + 10.2);
      y += 15.5;
    } else {
      y += 11.5;
    }
  };

  const drawParagraph = (text: string, isBold = false, textColor: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    const lines = doc.splitTextToSize(text, contentWidth);
    checkPageBreak(lines.length * 4.5 + 2);
    doc.text(lines, margin, y);
    y += lines.length * 4.5 + 2.5;
  };

  const drawCard = (title: string, description: string, badge?: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const descLines = doc.splitTextToSize(description, contentWidth - 8);
    const cardHeight = descLines.length * 4.1 + 11.5;

    checkPageBreak(cardHeight + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.roundedRect(margin, y, contentWidth, cardHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(23, 54, 93);
    doc.text(title, margin + 4, y + 5.6);

    if (badge) {
      doc.setFontSize(7.2);
      doc.setTextColor(2, 132, 199);
      doc.text(badge, pageWidth - margin - 4, y + 5.6, { align: 'right' });
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(descLines, margin + 4, y + 10.3);

    y += cardHeight + 3.2;
  };

  // CAPA / CABEÇALHO PRINCIPAL
  doc.setFillColor(23, 54, 93);
  doc.rect(0, 0, pageWidth, 40, 'F');
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 40, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('EGSA DO BRASIL', margin, 15);

  doc.setFontSize(11);
  doc.text('GUIA PRÁTICO DO USUÁRIO · RECEBIMENTO DE GASES', margin, 22);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text('Orientações simples para registrar entregas no pátio, conferir volumes e gerar relatórios', margin, 28.5);

  const now = new Date();
  const dateFormatted = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  })}`;
  doc.setFontSize(7.5);
  doc.setTextColor(186, 230, 253);
  doc.text(`Emitido em ${dateFormatted}`, margin, 35);

  y = 48;

  // SEÇÃO 1: PARA QUE SERVE
  drawSectionTitle('1. Para que serve a plataforma', 'Controle simples e organizado das entregas de gases no pátio');

  drawParagraph(
    'Este aplicativo substitui anotações em papel na chegada de cilindros e cestas. Pelo celular ou computador, você registra o gás entregue, confere a Nota Fiscal, obtém na hora o volume convertido em metros cúbicos (m³) e guarda uma foto com os dados da entrega.'
  );

  drawParagraph(
    'Todos os lançamentos são gravados diretamente no banco de dados central após a confirmação de envio, ficando disponíveis para consulta, edição, exclusão e emissão de relatórios em PDF ou Excel.'
  );

  // SEÇÃO 2: UNIDADES E DATA/HORÁRIO
  drawSectionTitle('2. Unidades de Negócio e Data Automática', 'Cada unidade com seus gases, fornecedores e setores');

  drawCard(
    'EGSA do Brasil (Unidade Principal)',
    'Conta com os 17 gases cadastrados com os códigos oficiais (0717.000.xxx e DESP-xxx), fornecedores White Martins, Messer e Copa Energia e todos os setores operacionais.',
    'Principal'
  );

  drawCard(
    'Millenium, Drino e Arcpira',
    'Unidades integradas com listas próprias de gases, fornecedores e setores. Para alternar entre elas, escolha a empresa no campo "Unidade de Negócio" no topo do formulário.',
    'Unidades do Grupo'
  );

  drawCard(
    'Data e horário já vêm prontos',
    'Ao abrir o formulário em qualquer unidade, a data de hoje e o horário atual aparecem preenchidos com um sinal verde de validação. Caso precise lançar uma entrega de outro horário ou dia, basta clicar e alterar.',
    'Validação Visual'
  );

  // SEÇÃO 3: PASSO A PASSO
  drawSectionTitle('3. Passo a passo para registrar uma entrega', 'Roteiro rápido para o dia a dia no pátio');

  const passos = [
    {
      num: 'Passo 1',
      title: 'Acessar o formulário direto no pátio',
      desc: 'O formulário principal abre livremente para o conferente sem necessidade de senha. O acesso Master fica reservado ao Painel Administrativo, relatórios e este Onboarding.'
    },
    {
      num: 'Passo 2',
      title: 'Escolher a Unidade e conferir Data/Horário',
      desc: 'Selecione a unidade no menu superior do formulário e confirme a data e o horário exibidos. Clique em "Agora" para atualizar para a data e hora exatas do momento.'
    },
    {
      num: 'Passo 3',
      title: 'Informar a Nota Fiscal (opcional)',
      desc: 'Digite o número da nota ou anexe a foto/PDF no botão "OCR" para tentar preencher o número automaticamente.'
    },
    {
      num: 'Passo 4',
      title: 'Escolher o Gás e informar a Quantidade',
      desc: 'Selecione o gás na lista separada por fornecedor e ajuste a quantidade usando os botões "-" e "+" ou os atalhos de lote.'
    },
    {
      num: 'Passo 5',
      title: 'Adicionar mais gases na mesma entrega',
      desc: 'Se o caminhão entregar mais de um tipo de gás na mesma Nota Fiscal, clique em "Adicionar outro gás" e o total convertido será somado na tela.'
    },
    {
      num: 'Passo 6',
      title: 'Setor de destino e conferente',
      desc: 'Escolha o setor que vai receber o gás e informe o nome de quem conferiu a entrega.'
    },
    {
      num: 'Passo 7',
      title: 'Conferência rápida de 3 itens',
      desc: 'Marque "Conforme" ou "Não conforme" para Quantidade, Embalagens e Documentação. Se houver qualquer divergência, anote o motivo em Observações.'
    },
    {
      num: 'Passo 8',
      title: 'Anexar foto e salvar',
      desc: 'Tire uma foto pela câmera ou escolha da galeria. A imagem recebe os dados da entrega no rodapé. Clique em "Salvar Recebimento" e aguarde a confirmação.'
    }
  ];

  passos.forEach(p => {
    drawCard(`${p.num}: ${p.title}`, p.desc);
  });

  // SEÇÃO 4: CATÁLOGO OFICIAL EGSA
  checkPageBreak(32);
  drawSectionTitle('4. Lista de gases cadastrados na EGSA', 'Códigos, nomes, fornecedores e unidades padrão');

  const catalogTableData = EGSA_GAS_CATALOG.map(g => [
    g.code,
    g.name,
    g.supplier,
    g.defaultUnit
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Código', 'Descrição do Gás', 'Fornecedor', 'Unidade']],
    body: catalogTableData,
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
      fontSize: 8,
      cellPadding: 2.2
    },
    bodyStyles: {
      fontSize: 7.4,
      textColor: [30, 41, 59],
      cellPadding: 1.9
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 27, fontStyle: 'bold', textColor: [23, 54, 93] },
      1: { cellWidth: 95 },
      2: { cellWidth: 32 },
      3: { cellWidth: 28, halign: 'center' }
    },
    margin: { left: margin, right: margin, bottom: 16 },
    didDrawPage: data => {
      if (data.pageNumber > 1) {
        drawPageHeader();
      }
    }
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 20) + 8;

  // SEÇÃO 5: EXEMPLOS DE CONVERSÃO
  drawSectionTitle('5. Exemplos de cálculo de conversão', 'Conversão automática conforme o tipo de gás e embalagem');

  const conversaoRows = [
    ['Cilindros de 10 m³ (Stargold, Argônio, Oxigênio, Nitrogênio)', '1 Cilindro', '× 10', '10 m³'],
    ['Cilindros de 9,4 m³ (Stargold Free INOX 2)', '1 Cilindro', '× 10', '10 m³'],
    ['Cesta Oxigênio / Nitrogênio 600L (CES LINDE)', '1 Cesta', '× 120', '120 m³'],
    ['Cesta Stargold Plus', '1 Cesta', '× 160', '160 m³'],
    ['Cesta Acetileno 9K (UN1001)', '1 Cesta', '× 1', '1 Cesta'],
    ['Gás GLP / Empilhadeira / Cozinha', '1 Cilindro', '× 1', '1 Cilindro']
  ];

  autoTable(doc, {
    startY: y,
    head: [['Tipo de Gás e Embalagem', 'Entrada', 'Fator', 'Total Convertido']],
    body: conversaoRows,
    theme: 'grid',
    styles: {
      overflow: 'linebreak',
      lineColor: [226, 232, 240],
      lineWidth: 0.2
    },
    headStyles: {
      fillColor: [2, 132, 199],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      cellPadding: 2.2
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
      0: { cellWidth: 84, fontStyle: 'bold' },
      1: { cellWidth: 30, halign: 'center' },
      2: { cellWidth: 26, halign: 'center', textColor: [2, 132, 199], fontStyle: 'bold' },
      3: { cellWidth: 42, halign: 'center', textColor: [21, 128, 61], fontStyle: 'bold' }
    },
    margin: { left: margin, right: margin, bottom: 16 }
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 20) + 8;

  // SEÇÃO 6: CONSULTAS E EXPORTAÇÃO
  drawSectionTitle('6. Painel Administrativo, Excel e PDF', 'Como consultar entregas e gerar documentos');

  drawCard(
    'Filtros por unidade, período, nota fiscal e status',
    'No Painel Administrativo, filtre por hoje, últimos dias, mês atual ou selecione várias empresas ao mesmo tempo para ver totais consolidados.',
    'Consulta Rápida'
  );

  drawCard(
    'Planilha Excel (.xlsx)',
    'Exporta os recebimentos filtrados com cabeçalho formatado, colunas dimensionadas, filtros prontos na tabela, cabeçalho congelado e aba adicional com o catálogo de gases.',
    'Planilha'
  );

  drawCard(
    'Relatórios e fichas em PDF',
    'Gera tanto o relatório geral em paisagem quanto a ficha individual de qualquer recebimento, com espaços para assinatura do conferente e do motorista.',
    'PDF'
  );

  // SEÇÃO 7: DÚVIDAS COMUNS
  drawSectionTitle('7. Dúvidas comuns', 'Respostas diretas para o uso diário');

  const faqs = [
    {
      q: 'Quando a tela confirma que o recebimento foi salvo?',
      a: 'Somente depois que o banco de dados confirma a gravação do registro. Se houver falha de internet ou algum campo inválido, o sistema avisa na tela para que você possa corrigir e tentar novamente.'
    },
    {
      q: 'Posso ajustar a data ou o horário do recebimento?',
      a: 'Sim. A data de hoje e o horário atual vêm preenchidos por padrão, mas podem ser alterados sempre que for preciso registrar uma entrega anterior.'
    },
    {
      q: 'Como corrigir ou apagar um registro lançado errado?',
      a: 'Acesse o Painel Administrativo com uma conta administradora, abra a Tabela Analítica e use os ícones de edição ou exclusão na linha correspondente.'
    }
  ];

  faqs.forEach(f => {
    drawCard(`P: ${f.q}`, `R: ${f.a}`);
  });

  // Paginação consistente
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
      `${activeCompany.displayName} · Guia Prático do Usuário`,
      margin,
      pageHeight - 6.5
    );
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 6.5, {
      align: 'right'
    });
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  doc.save(`EGSA_Guia_do_Usuario_Recebimento_Gases_${todayStr}.pdf`);
}
