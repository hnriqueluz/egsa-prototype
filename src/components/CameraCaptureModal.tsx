import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Camera, X, RefreshCw, AlertCircle, Upload } from 'lucide-react';
import { applyWatermark } from '../utils/watermark';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (photoDataUrl: string) => void;
  companyName?: string;
  invoiceNumber?: string;
  gasName?: string;
  responsiblePerson?: string;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  companyName,
  invoiceNumber,
  gasName,
  responsiblePerson
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [hasCamera, setHasCamera] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Iniciar câmera quando o modal abrir
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode]);

  const startCamera = async () => {
    stopCamera();
    setErrorMessage(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHasCamera(false);
      setErrorMessage('Navegador não suporta acesso direto à câmera. Utilize o botão de upload abaixo.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setHasCamera(true);
    } catch (err: any) {
      console.warn('Erro ao acessar câmera:', err);
      setHasCamera(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage('Permissão da câmera negada. Permita o acesso nas configurações do navegador ou anexe a foto pelo botão abaixo.');
      } else {
        setErrorMessage('Câmera indisponível no momento. Utilize o envio direto de arquivo com carimbo automático.');
      }
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const toggleFacingMode = () => {
    setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
  };

  // Capturar frame atual do vídeo
  const takeSnapshot = async () => {
    if (!videoRef.current) return;

    try {
      setIsProcessing(true);
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const rawDataUrl = canvas.toDataURL('image/jpeg', 0.9);

      // Aplicar carimbo de data/hora e identificação da empresa
      const watermarked = await applyWatermark(rawDataUrl, {
        companyName,
        invoiceNumber,
        gasName,
        responsiblePerson
      });

      stopCamera();
      onCapture(watermarked);
      onClose();
    } catch (err) {
      console.error('Erro ao capturar foto:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Fallback: carregar arquivo com carimbo automático
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessing(true);
      const watermarked = await applyWatermark(file, {
        companyName,
        invoiceNumber,
        gasName,
        responsiblePerson
      });
      stopCamera();
      onCapture(watermarked);
      onClose();
    } catch (err) {
      console.error('Erro ao processar imagem:', err);
      alert('Erro ao carregar a imagem. Tente novamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
      >
        
        {/* Header do Modal */}
        <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 text-white">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-sky-400" />
            <span className="text-sm font-semibold tracking-tight">Captura de evidência</span>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport da Câmera */}
        <div className="relative bg-black flex-1 min-h-[300px] flex items-center justify-center overflow-hidden">
          {hasCamera ? (
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className="w-full h-full object-cover max-h-[55vh]"
            />
          ) : (
            <div className="p-6 text-center text-slate-400 flex flex-col items-center gap-3">
              <AlertCircle className="w-10 h-10 text-amber-400" />
              <p className="text-xs max-w-xs">{errorMessage || 'Câmera indisponível.'}</p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg shadow-sm"
              >
                <Upload className="w-4 h-4" />
                <span>Selecionar / Tirar Foto no Dispositivo</span>
              </button>
            </div>
          )}

          {/* Grid de enquadramento guia */}
          {hasCamera && (
            <div className="absolute inset-4 pointer-events-none border border-white/20 rounded-lg flex flex-col justify-between">
              <div className="p-2 text-[10px] font-mono text-white/70 bg-black/40 rounded self-start m-2">
                {(companyName || 'EGSA').toUpperCase()} · ENQUADRE O CILINDRO OU NF
              </div>
              <div className="p-2 text-[10px] font-mono text-white/70 bg-black/40 rounded self-end m-2">
                CARIMBO ATIVO
              </div>
            </div>
          )}

          {isProcessing && (
            <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center text-white gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-sky-400" />
              <span className="text-xs font-medium">Aplicando carimbo institucional...</span>
            </div>
          )}
        </div>

        {/* Barra de Controles Inferior */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-4">
          {/* Alternar Câmera (Frente / Traseira) */}
          {hasCamera ? (
            <button
              onClick={toggleFacingMode}
              className="p-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              title="Alternar Câmera"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          ) : (
            <div />
          )}

          {/* Botão de Disparo / Captura */}
          {hasCamera && (
            <button
              onClick={takeSnapshot}
              disabled={isProcessing}
              className="w-16 h-16 rounded-full bg-white hover:bg-slate-100 flex items-center justify-center border-4 border-slate-400 shadow-lg active:scale-95 transition-all"
              title="Tirar Foto"
            >
              <div className="w-12 h-12 rounded-full bg-[#2563EB]" />
            </button>
          )}

          {/* Escolher da Galeria */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              title="Acessar fotos da galeria do dispositivo"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>Galeria</span>
            </button>
          </div>
        </div>

      </motion.div>
    </div>
  );
};
