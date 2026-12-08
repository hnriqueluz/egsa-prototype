import React from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { getReceiptItems, getConvertedUnitLabel } from '../data/companies';
import { X, CheckCircle2, AlertTriangle, Camera, Building2, User, Flame, FileText, Trash2, Edit3, Eye, Image as ImageIcon, FileDown } from 'lucide-react';
import { exportIndividualReceiptPdf } from '../utils/exportIndividualPdf';

export const ReceiptDetailModal: React.FC = () => {
  const { 
    selectedReceiptForDetail, 
    setSelectedReceiptForDetail, 
    setPhotoModalData,
    isMasterAuthenticated,
    setSelectedReceiptForEdit,
    setReceiptToDelete,
    getDynamicCompanyProfile,
    showToast
  } = useGasReceipts();

  if (!selectedReceiptForDetail) return null;
  const r = selectedReceiptForDetail;
  const companyProfile = getDynamicCompanyProfile(r.companyId);
  const lineItems = getReceiptItems(r);
  const isMulti = lineItems.length > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col">
        
        {/* Header do Espelho */}
        <div className="bg-[#17365D] text-white p-5 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <img 
              src="/assets/aistudio/logo_6bc9fbd0.png" 
              alt="EGSA Logo" 
              className="h-7 sm:h-8 w-auto object-contain shrink-0" 
            />
            <div className="border-l border-white/20 pl-3">
              <span className="text-[10px] text-sky-200 font-mono block">
                {companyProfile.shortName} · ID: {r.id.slice(0, 12)}
              </span>
              <h3 className="text-base font-bold text-white">Espelho de Recebimento de Gás</h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Botão Baixar Ficha PDF Individual */}
            <button
              onClick={() => {
                exportIndividualReceiptPdf(r);
                showToast('Ficha individual PDF baixada!', 'success');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
              title="Baixar Ficha em PDF"
            >
              <FileDown className="w-4 h-4" />
              <span className="hidden sm:inline">Baixar Ficha</span>
            </button>

            <button
              onClick={() => setSelectedReceiptForDetail(null)}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Conteúdo */}
        <div className="p-6 space-y-6">
          
          {/* Status Geral e Nota Fiscal */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <span className="text-xs text-slate-500 block">Nota Fiscal (NF)</span>
              <span className="text-xl font-bold font-mono text-slate-900">{r.invoiceNumber}</span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 block mb-1">Status de Conformidade</span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                r.overallStatus === 'conforme'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-rose-100 text-rose-800 border border-rose-300'
              }`}>
                {r.overallStatus === 'conforme' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                )}
                <span>{r.overallStatus === 'conforme' ? 'Conforme' : 'Não conforme'}</span>
              </span>
            </div>
          </div>

          {/* Anexo de Nota Fiscal (se houver) */}
          {r.invoiceAttachmentUrl && (
            <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`p-2.5 rounded-lg shrink-0 ${
                  r.invoiceAttachmentType === 'pdf' ? 'bg-rose-100 text-rose-700' : 'bg-sky-100 text-sky-700'
                }`}>
                  {r.invoiceAttachmentType === 'pdf' ? <FileText className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-800 truncate block">
                    {r.invoiceAttachmentName || (r.invoiceAttachmentType === 'pdf' ? 'Nota_Fiscal.pdf' : 'Nota_Fiscal.jpg')}
                  </span>
                  <span className="text-[11px] text-slate-500 block">
                    {r.invoiceAttachmentType === 'pdf' ? 'Documento Fiscal em PDF' : 'Comprovante em Imagem'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPhotoModalData({
                  url: r.invoiceAttachmentUrl!,
                  title: `Nota Fiscal: ${r.invoiceNumber}`,
                  subtitle: r.invoiceAttachmentName || 'Documento Fiscal Anexado',
                  isPdf: r.invoiceAttachmentType === 'pdf',
                  fileName: r.invoiceAttachmentName,
                  companyName: companyProfile.displayName
                })}
                className="px-3.5 py-2 bg-[#17365D] hover:bg-[#0D213A] text-white text-xs font-bold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Eye className="w-3.5 h-3.5 text-sky-300" />
                <span>Visualizar Documento</span>
              </button>
            </div>
          )}

          {/* Dados dos Gases e Conversão */}
          {isMulti ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Gases Recebidos ({lineItems.length} itens)
                </span>
                <span className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                  Total Convertido: {r.convertedQuantity}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] font-bold uppercase">
                      <th className="py-2.5 px-3">Gás</th>
                      <th className="py-2.5 px-3">Fornecedor</th>
                      <th className="py-2.5 px-3 text-right">Qtd</th>
                      <th className="py-2.5 px-3 text-center">Fator</th>
                      <th className="py-2.5 px-3 text-right">Convertido</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lineItems.map((it, idx) => (
                      <tr key={it.id || idx}>
                        <td className="py-2.5 px-3">
                          <span className="font-mono font-bold text-[#17365D] block text-[11px]">
                            {it.gasCode}
                          </span>
                          <span className="font-semibold text-slate-800 block">
                            {it.gasName}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 font-medium">
                          {it.supplier}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-800 whitespace-nowrap">
                          {it.quantity} {it.unit}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono text-slate-500 tabular-nums">
                          ×{it.conversionFactor}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-700 whitespace-nowrap">
                          {it.convertedQuantity} {getConvertedUnitLabel(it.unit, it.conversionFactor)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <>
              {/* Dados do Gás e Fornecedor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-xs font-semibold text-slate-500">Gás Homologado</span>
                  <p className="text-sm font-bold text-slate-900">{r.gasFullName}</p>
                  <span className="text-xs font-mono text-slate-500 block">Código: {r.gasCode}</span>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-xs font-semibold text-slate-500">Fornecedor</span>
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-orange-500" />
                    <p className="text-base font-bold text-[#17365D]">{r.supplier}</p>
                  </div>
                  <span className="text-xs text-slate-500 block">Empresa Homologada</span>
                </div>
              </div>

              {/* Conversão Volumétrica */}
              <div className="p-4 bg-sky-50/50 rounded-xl border border-sky-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div>
                  <span className="text-xs text-slate-500 block">Qtd Original</span>
                  <span className="text-lg font-bold font-mono text-slate-800">{r.quantity}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Unidade</span>
                  <span className="text-sm font-semibold text-slate-700">{r.unit}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Fator</span>
                  <span className="text-base font-bold font-mono text-slate-800">×{r.conversionFactor}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Qtd Convertida</span>
                  <span className="text-xl font-extrabold font-mono text-emerald-700">
                    {r.convertedQuantity} {getConvertedUnitLabel(r.unit, r.conversionFactor)}
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Destino e Conferente */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <Building2 className="w-5 h-5 text-slate-500" />
              <div>
                <span className="text-[11px] text-slate-500 block">Setor Destino</span>
                <span className="text-sm font-bold text-slate-800">{r.sector}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <User className="w-5 h-5 text-slate-500" />
              <div>
                <span className="text-[11px] text-slate-500 block">Responsável / Conferente</span>
                <span className="text-sm font-bold text-slate-800">{r.responsiblePerson}</span>
              </div>
            </div>
          </div>

          {/* Tríade de Conformidade */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Tríade de Conformidade Física e Fiscal
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Conferência Quantidade</span>
                <span className={`font-bold ${r.quantityCheck === 'Conforme' ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {r.quantityCheck}
                </span>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Condição Embalagens</span>
                <span className={`font-bold ${r.packageCondition === 'Conforme' ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {r.packageCondition}
                </span>
              </div>
              <div className="p-2.5 bg-white rounded-lg border border-slate-200">
                <span className="text-slate-500 block text-[11px]">Documentação Fiscal</span>
                <span className={`font-bold ${r.docCheck === 'Conforme' ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {r.docCheck}
                </span>
              </div>
            </div>
          </div>

          {/* Observações */}
          {r.observations && (
            <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-200/60">
              <span className="text-xs font-bold text-amber-900 block mb-1">Observações Registradas:</span>
              <p className="text-xs text-amber-950 whitespace-pre-wrap">{r.observations}</p>
            </div>
          )}

          {/* Evidência Fotográfica */}
          {r.photoDataUrl && (
            <div>
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-2">
                Evidência Fotográfica Registrada
              </span>
              <div 
                onClick={() => setPhotoModalData({
                  url: r.photoDataUrl!,
                  title: r.gasName,
                  subtitle: `NF: ${r.invoiceNumber} · ${r.date}`,
                  companyName: companyProfile.displayName
                })}
                className="relative rounded-xl border border-slate-200 overflow-hidden cursor-pointer group max-w-sm mx-auto shadow-sm"
              >
                <img
                  src={r.photoDataUrl}
                  alt="Evidência do cilindro ou comprovante"
                  className="w-full h-48 object-cover group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-slate-950/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1.5">
                  <Camera className="w-4 h-4" />
                  <span>Clique para Ampliar</span>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                exportIndividualReceiptPdf(r);
                showToast('Ficha individual PDF baixada!', 'success');
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 rounded-xl shadow-sm transition-all cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Baixar Ficha (PDF)</span>
            </button>

            {isMasterAuthenticated && (
              <>
                <button
                  onClick={() => {
                    const receipt = selectedReceiptForDetail;
                    setSelectedReceiptForDetail(null);
                    setSelectedReceiptForEdit(receipt);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#17365D] hover:bg-[#0D213A] rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-sky-300" />
                  <span>Editar</span>
                </button>
                <button
                  onClick={() => {
                    const receipt = selectedReceiptForDetail;
                    setSelectedReceiptForDetail(null);
                    setReceiptToDelete(receipt);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Excluir</span>
                </button>
              </>
            )}
          </div>

          <button
            onClick={() => setSelectedReceiptForDetail(null)}
            className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
