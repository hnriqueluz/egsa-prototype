import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, testFirebaseConnection } from '../firebase';
import { GasReceipt } from '../types';

export interface ReceiptsRepository {
  subscribe(
    onData: (receipts: GasReceipt[]) => void,
    onError: (error: Error) => void
  ): () => void;
  create(receipt: Omit<GasReceipt, 'id'>): Promise<string>;
  update(id: string, updatedData: Partial<GasReceipt>): Promise<void>;
  remove(id: string): Promise<void>;
  uploadPhoto(dataUrl: string): Promise<string>;
  checkConnection?: () => Promise<boolean>;
}

const COLLECTION_NAME = 'recebimentos';

function normalizeFirestoreReceipt(id: string, data: Record<string, any>): GasReceipt {
  return {
    id,
    dateTime: data.dateTime || data.createdAt || new Date().toISOString(),
    date: data.date || data.dataRecebimento || '',
    time: data.time || '',
    gasCode: data.gasCode || (data.itemGas ? data.itemGas.split(' - ')[0] : ''),
    gasName: data.gasName || data.itemGas || '',
    gasFullName: data.gasFullName || data.itemGas || '',
    supplier: data.supplier || data.fornecedor || 'White Martins',
    invoiceNumber: data.invoiceNumber || data.numeroNotaFiscal || '',
    quantity: Number(data.quantity ?? data.quantidade) || 0,
    unit: data.unit || data.unidade || 'Cilindros',
    conversionFactor: Number(data.conversionFactor ?? data.fatorConversao) || 1,
    convertedQuantity: Number(data.convertedQuantity ?? data.quantidadeConvertida) || 0,
    sector: data.sector || data.setor || 'Criogenia',
    responsiblePerson: data.responsiblePerson || data.responsavel || '',
    quantityCheck: data.quantityCheck || data.conferenciaQuantidade || 'Conforme',
    packageCondition:
      data.packageCondition ||
      (data.condicaoEmbalagens === 'Com avaria' ? 'Não conforme' : 'Conforme') ||
      'Conforme',
    docCheck:
      data.docCheck ||
      (data.documentacaoConferida === 'Não' ? 'Com divergência' : data.documentacaoConferida) ||
      'Conforme',
    overallStatus: data.overallStatus || data.statusConformidade || 'conforme',
    observations: data.observations || data.observacoes || '',
    photoDataUrl: data.photoDataUrl || data.fotoUrl || '',
    invoiceAttachmentUrl: data.invoiceAttachmentUrl || data.anexoNfUrl || '',
    invoiceAttachmentName: data.invoiceAttachmentName || data.anexoNfNome || '',
    invoiceAttachmentType:
      data.invoiceAttachmentType ||
      data.anexoNfTipo ||
      (data.invoiceAttachmentUrl?.startsWith('data:application/pdf') ||
      data.anexoNfUrl?.startsWith('data:application/pdf')
        ? 'pdf'
        : data.invoiceAttachmentUrl || data.anexoNfUrl
        ? 'image'
        : undefined),
    createdAt: data.createdAt || new Date().toISOString()
  };
}

export const firestoreReceiptsRepository: ReceiptsRepository = {
  checkConnection: () => testFirebaseConnection(),

  subscribe(onData, onError) {
    const colRef = collection(db, COLLECTION_NAME);
    return onSnapshot(
      colRef,
      (snapshot) => {
        const remoteList: GasReceipt[] = [];
        snapshot.forEach((docSnap) => {
          // Filtro legado mantido até confirmação de remoção no Firestore (ver docs/HANDOFF.md)
          if (docSnap.id === 'q5vJBQCKC4Tr40xDziCc') return;
          remoteList.push(normalizeFirestoreReceipt(docSnap.id, docSnap.data()));
        });

        remoteList.sort(
          (a, b) =>
            new Date(b.dateTime || b.createdAt).getTime() -
            new Date(a.dateTime || a.createdAt).getTime()
        );

        onData(remoteList);
      },
      (error) => {
        onError(error);
      }
    );
  },

  async create(receipt) {
    const docPayload = {
      dataRecebimento: receipt.date || new Date().toISOString().slice(0, 10),
      itemGas: receipt.gasFullName || '',
      fornecedor: receipt.supplier || 'White Martins',
      quantidade: Number(receipt.quantity) || 0,
      unidade: receipt.unit || 'Cilindros',
      fatorConversao: Number(receipt.conversionFactor) || 1,
      quantidadeConvertida: Number(receipt.convertedQuantity) || 0,
      setor: receipt.sector || 'Criogenia',
      responsavel: receipt.responsiblePerson || '',
      numeroNotaFiscal: receipt.invoiceNumber || 'Sem NF',
      conferenciaQuantidade: receipt.quantityCheck || 'Conforme',
      condicaoEmbalagens: receipt.packageCondition || 'Conforme',
      documentacaoConferida: receipt.docCheck || 'Conforme',
      statusConformidade: receipt.overallStatus || 'conforme',
      observacoes: receipt.observations || '',
      fotoUrl: receipt.photoDataUrl || '',
      createdAt: receipt.createdAt,
      dateTime: receipt.dateTime || new Date().toISOString(),
      date: receipt.date || '',
      time: receipt.time || '',
      gasCode: receipt.gasCode || '',
      gasName: receipt.gasName || '',
      gasFullName: receipt.gasFullName || '',
      supplier: receipt.supplier || 'White Martins',
      invoiceNumber: receipt.invoiceNumber || 'Sem NF',
      quantity: Number(receipt.quantity) || 0,
      unit: receipt.unit || 'Cilindros',
      conversionFactor: Number(receipt.conversionFactor) || 1,
      convertedQuantity: Number(receipt.convertedQuantity) || 0,
      sector: receipt.sector || 'Criogenia',
      responsiblePerson: receipt.responsiblePerson || '',
      quantityCheck: receipt.quantityCheck || 'Conforme',
      packageCondition: receipt.packageCondition || 'Conforme',
      docCheck: receipt.docCheck || 'Conforme',
      observations: receipt.observations || '',
      photoDataUrl: receipt.photoDataUrl || '',
      anexoNfUrl: receipt.invoiceAttachmentUrl || '',
      anexoNfNome: receipt.invoiceAttachmentName || '',
      anexoNfTipo: receipt.invoiceAttachmentType || '',
      invoiceAttachmentUrl: receipt.invoiceAttachmentUrl || '',
      invoiceAttachmentName: receipt.invoiceAttachmentName || '',
      invoiceAttachmentType: receipt.invoiceAttachmentType || ''
    };

    const docRef = await addDoc(collection(db, COLLECTION_NAME), docPayload);
    return docRef.id;
  },

  async update(id, updatedData) {
    const docRef = doc(db, COLLECTION_NAME, id);
    const payload: Record<string, any> = {};

    if (updatedData.date !== undefined) {
      payload.date = updatedData.date;
      payload.dataRecebimento = updatedData.date;
    }
    if (updatedData.time !== undefined) {
      payload.time = updatedData.time;
    }
    if (updatedData.dateTime !== undefined) {
      payload.dateTime = updatedData.dateTime;
    }
    if (updatedData.gasFullName !== undefined) {
      payload.itemGas = updatedData.gasFullName;
      payload.gasFullName = updatedData.gasFullName;
      payload.gasName = updatedData.gasName || updatedData.gasFullName;
      payload.gasCode = updatedData.gasCode || '';
    }
    if (updatedData.supplier !== undefined) {
      payload.fornecedor = updatedData.supplier;
      payload.supplier = updatedData.supplier;
    }
    if (updatedData.quantity !== undefined) {
      payload.quantidade = Number(updatedData.quantity) || 0;
      payload.quantity = Number(updatedData.quantity) || 0;
    }
    if (updatedData.unit !== undefined) {
      payload.unidade = updatedData.unit;
      payload.unit = updatedData.unit;
    }
    if (updatedData.conversionFactor !== undefined) {
      payload.fatorConversao = Number(updatedData.conversionFactor) || 1;
      payload.conversionFactor = Number(updatedData.conversionFactor) || 1;
    }
    if (updatedData.convertedQuantity !== undefined) {
      payload.quantidadeConvertida = Number(updatedData.convertedQuantity) || 0;
      payload.convertedQuantity = Number(updatedData.convertedQuantity) || 0;
    }
    if (updatedData.sector !== undefined) {
      payload.setor = updatedData.sector;
      payload.sector = updatedData.sector;
    }
    if (updatedData.responsiblePerson !== undefined) {
      payload.responsavel = updatedData.responsiblePerson;
      payload.responsiblePerson = updatedData.responsiblePerson;
    }
    if (updatedData.invoiceNumber !== undefined) {
      payload.numeroNotaFiscal = updatedData.invoiceNumber || 'Sem NF';
      payload.invoiceNumber = updatedData.invoiceNumber || 'Sem NF';
    }
    if (updatedData.quantityCheck !== undefined) {
      payload.conferenciaQuantidade = updatedData.quantityCheck;
      payload.quantityCheck = updatedData.quantityCheck;
    }
    if (updatedData.packageCondition !== undefined) {
      payload.condicaoEmbalagens = updatedData.packageCondition;
      payload.packageCondition = updatedData.packageCondition;
    }
    if (updatedData.docCheck !== undefined) {
      payload.documentacaoConferida = updatedData.docCheck;
      payload.docCheck = updatedData.docCheck;
    }
    if (updatedData.overallStatus !== undefined) {
      payload.statusConformidade = updatedData.overallStatus;
      payload.overallStatus = updatedData.overallStatus;
    }
    if (updatedData.observations !== undefined) {
      payload.observacoes = updatedData.observations || '';
      payload.observations = updatedData.observations || '';
    }
    if (updatedData.photoDataUrl !== undefined) {
      payload.fotoUrl = updatedData.photoDataUrl || '';
      payload.photoDataUrl = updatedData.photoDataUrl || '';
    }
    if (updatedData.invoiceAttachmentUrl !== undefined) {
      payload.anexoNfUrl = updatedData.invoiceAttachmentUrl || '';
      payload.invoiceAttachmentUrl = updatedData.invoiceAttachmentUrl || '';
    }
    if (updatedData.invoiceAttachmentName !== undefined) {
      payload.anexoNfNome = updatedData.invoiceAttachmentName || '';
      payload.invoiceAttachmentName = updatedData.invoiceAttachmentName || '';
    }
    if (updatedData.invoiceAttachmentType !== undefined) {
      payload.anexoNfTipo = updatedData.invoiceAttachmentType || '';
      payload.invoiceAttachmentType = updatedData.invoiceAttachmentType || '';
    }

    await updateDoc(docRef, payload);
  },

  async remove(id) {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  },

  async uploadPhoto(dataUrl) {
    // Atualmente fotos permanecem em base64 (Data URL) embutidas no documento
    return dataUrl;
  }
};
