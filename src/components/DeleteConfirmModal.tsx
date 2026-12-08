import React, { useState, useEffect } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { getConvertedUnitLabel } from '../data/companies';
import { Trash2, AlertTriangle, X } from 'lucide-react';

export const DeleteConfirmModal: React.FC = () => {
  const { receiptToDelete, setReceiptToDelete, deleteReceipt, isSyncing } = useGasReceipts();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setDeleteError(null);
  }, [receiptToDelete?.id]);

  if (!receiptToDelete) return null;

  const handleConfirm = async () => {
    if (!receiptToDelete) return;
    setDeleteError(null);
    try {
      await deleteReceipt(receiptToDelete.id);
      setReceiptToDelete(null);
    } catch (err: unknown) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir o registro no banco de dados.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in"
      onClick={() => !isSyncing && setReceiptToDelete(null)}
    >
      <div
        className="bg-white rounded-2xl max-w-sm w-full p-5 border border-[#E2E8F0] space-y-4 animate-scale-up"
        style={{ boxShadow: 'var(--shadow-overlay)' }}
        role="dialog"
        aria-modal="true"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5 text-[#B91C1C]">
            <div className="p-2 bg-[#FEE2E2] rounded-lg">
              <Trash2 className="w-4 h-4 text-[#B91C1C]" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-[#0F172A] leading-tight">
                Excluir registro
              </h3>
              <span className="text-[11px] text-[#B91C1C]">Ação definitiva</span>
            </div>
          </div>
          <button
            onClick={() => !isSyncing && setReceiptToDelete(null)}
            className="text-[#64748B] hover:text-[#0F172A] p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-3 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[#64748B]">Nota Fiscal:</span>
            <span className="font-semibold font-mono-code text-[#0F172A]">
              {receiptToDelete.invoiceNumber || '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Gás:</span>
            <span
              className="font-medium text-[#0F172A] text-right truncate max-w-[190px]"
              title={receiptToDelete.gasFullName}
            >
              {receiptToDelete.gasName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Quantidade:</span>
            <span className="font-semibold tabular-nums text-[#0F172A]">
              {receiptToDelete.quantity} {receiptToDelete.unit} ({receiptToDelete.convertedQuantity}{' '}
              {getConvertedUnitLabel(receiptToDelete.unit, receiptToDelete.conversionFactor)})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#64748B]">Data:</span>
            <span className="text-[#0F172A]">
              {receiptToDelete.date.split('-').reverse().join('/')} {receiptToDelete.time}
            </span>
          </div>
        </div>

        {deleteError && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium">
            {deleteError}
          </div>
        )}

        <div className="flex items-start gap-2 p-2.5 bg-[#FEE2E2]/60 border border-[#FEE2E2] rounded-lg text-[#B91C1C] text-xs">
          <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" strokeWidth={1.5} />
          <p className="leading-snug">
            Esta operação removerá o lançamento do banco de dados e recalculará as métricas.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => setReceiptToDelete(null)}
            className="flex-1 h-9 px-3 text-xs font-medium text-[#64748B] hover:text-[#0F172A] bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleConfirm}
            className="flex-1 h-9 px-3 text-xs font-medium text-white bg-[#B91C1C] hover:bg-red-800 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{isSyncing ? 'Excluindo…' : 'Excluir'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
