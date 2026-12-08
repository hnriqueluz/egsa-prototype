import React from 'react';
import { motion } from 'framer-motion';
import { useGasReceipts } from '../context/GasReceiptContext';
import { X, Download, Camera, FileText } from 'lucide-react';

export const PhotoModal: React.FC = () => {
  const { photoModalData, setPhotoModalData } = useGasReceipts();

  if (!photoModalData) return null;

  const isPdf = photoModalData.isPdf || photoModalData.url.startsWith('data:application/pdf');

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = photoModalData.url;
    link.download = photoModalData.fileName || (isPdf ? `EGSA_NF_${Date.now()}.pdf` : `EGSA_Evidencia_${Date.now()}.jpg`);
    link.click();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-sm"
      onClick={() => setPhotoModalData(null)}
    >
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-slate-900 border border-slate-700 max-w-4xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 text-white">
          <div className="flex items-center gap-2.5 min-w-0 pr-4">
            {isPdf ? (
              <FileText className="w-5 h-5 text-rose-400 shrink-0" />
            ) : (
              <Camera className="w-5 h-5 text-sky-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold truncate leading-tight">{photoModalData.title}</h3>
              <p className="text-[11px] text-slate-300 truncate leading-tight">{photoModalData.subtitle}</p>
            </div>
          </div>
          <button
            onClick={() => setPhotoModalData(null)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visualização de Conteúdo (PDF ou Imagem) */}
        <div className="p-2 sm:p-4 bg-black/95 flex-1 flex items-center justify-center overflow-auto min-h-[300px]">
          {isPdf ? (
            <div className="w-full h-[68vh] bg-slate-800 rounded-lg overflow-hidden flex flex-col border border-slate-700">
              <iframe
                src={photoModalData.url}
                title={photoModalData.title}
                className="w-full h-full border-0 rounded-lg bg-white"
              />
            </div>
          ) : (
            <img
              src={photoModalData.url}
              alt={photoModalData.title}
              className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg shadow-md"
            />
          )}
        </div>

        {/* Footer com Ações */}
        <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-400 font-mono text-[11px] truncate pr-2">
            {(photoModalData.companyName || 'EGSA DO BRASIL').toUpperCase()} · {isPdf ? 'DOCUMENTO FISCAL (PDF)' : 'CARIMBO OFICIAL DE PÁTIO'}
          </span>
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-lg shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isPdf ? 'Baixar PDF' : 'Baixar Imagem'}</span>
          </button>
        </div>

      </motion.div>
    </div>
  );
};
