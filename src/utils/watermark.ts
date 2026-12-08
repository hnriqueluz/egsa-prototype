/**
 * Utilitário para aplicação de carimbo de data/hora e identificação da empresa sobre imagens capturadas
 */
export async function applyWatermark(
  imageSource: File | Blob | string,
  metadata: {
    companyName?: string;
    invoiceNumber?: string;
    gasName?: string;
    responsiblePerson?: string;
    customDateTime?: string;
  }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context not available'));
        return;
      }

      // Limitar largura máxima a 960px para equilíbrio ideal de qualidade e leveza (máx ~90KB)
      const MAX_WIDTH = 960;
      let width = img.width;
      let height = img.height;

      if (width > MAX_WIDTH) {
        height = Math.round((height * MAX_WIDTH) / width);
        width = MAX_WIDTH;
      }

      canvas.width = width;
      canvas.height = height;

      // Desenhar a imagem base
      ctx.drawImage(img, 0, 0, width, height);

      // Calcular tamanho proporcional de fonte baseado na largura da imagem
      const fontSize = Math.max(14, Math.round(width * 0.024));
      const lineHeight = Math.round(fontSize * 1.4);
      const padding = Math.round(fontSize * 0.8);
      const barHeight = lineHeight * 2 + padding * 2;

      // Desenhar barra inferior com efeito gradiente semi-transparente
      const gradient = ctx.createLinearGradient(0, height - barHeight - 20, 0, height);
      gradient.addColorStop(0, 'rgba(15, 23, 42, 0)');
      gradient.addColorStop(0.3, 'rgba(13, 33, 58, 0.85)');
      gradient.addColorStop(1, 'rgba(13, 33, 58, 0.96)');

      ctx.fillStyle = gradient;
      ctx.fillRect(0, height - barHeight - 20, width, barHeight + 20);

      // Linha superior fina em azul claro EGSA
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(0, height - barHeight - 20, width, 2);

      // Texto: Identificação Empresa + Data/Hora
      const now = metadata.customDateTime ? new Date(metadata.customDateTime) : new Date();
      const dateStr = now.toLocaleDateString('pt-BR');
      const timeStr = now.toLocaleTimeString('pt-BR');
      const timeStampText = `${dateStr} às ${timeStr}`;

      ctx.font = `bold ${fontSize}px "Plus Jakarta Sans", -apple-system, sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'top';

      // Linha 1: EMPRESA · RECEBIMENTO OPERACIONAL
      const companyLabel = (metadata.companyName || 'EGSA DO BRASIL').toUpperCase();
      const line1 = `${companyLabel} · RECEBIMENTO OPERACIONAL`;
      ctx.fillText(line1, padding, height - barHeight + padding);

      // Linha 1 à direita: Data e Hora
      const timeWidth = ctx.measureText(timeStampText).width;
      ctx.fillText(timeStampText, width - timeWidth - padding, height - barHeight + padding);

      // Linha 2: NF e Responsável
      ctx.font = `500 ${Math.round(fontSize * 0.85)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#94A3B8';

      const nfPart = metadata.invoiceNumber ? `NF: ${metadata.invoiceNumber}` : 'NF: S/N';
      const respPart = metadata.responsiblePerson ? ` · RESP: ${metadata.responsiblePerson}` : '';
      const gasPart = metadata.gasName ? ` · ${metadata.gasName.slice(0, 35)}...` : '';

      const line2 = `${nfPart}${respPart}${gasPart}`;
      ctx.fillText(line2, padding, height - barHeight + padding + lineHeight);

      // Exportar como JPEG otimizado (~70-110KB)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
      resolve(dataUrl);
    };

    img.onerror = (err) => {
      reject(err);
    };

    if (typeof imageSource === 'string') {
      img.src = imageSource;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          img.src = e.target.result as string;
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(imageSource);
    }
  });
}
