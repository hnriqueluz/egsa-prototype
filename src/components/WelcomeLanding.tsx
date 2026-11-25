import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useGasReceipts } from '../context/GasReceiptContext';
import { 
  ArrowRight, 
  User, 
  Truck,
  Flame,
  ShieldCheck
} from 'lucide-react';

export const WelcomeLanding: React.FC = () => {
  const { 
    selectPatioMode, 
    openMasterLoginModal, 
    isMasterAuthenticated
  } = useGasReceipts();

  const [tiltStyle, setTiltStyle] = useState<React.CSSProperties>({
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)'
  });

  const [lightPos, setLightPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [isInteracting, setIsInteracting] = useState<boolean>(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const isTouchActive = useRef<boolean>(false);

  // Dynamic 3D perspective rotation and illumination calculation
  const updateTiltAndLight = useCallback((clientX: number, clientY: number) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();

    const x = clientX - rect.left - rect.width / 2;
    const y = clientY - rect.top - rect.height / 2;

    // Maximum 10-12 degrees tilt rotation
    const rotateX = Math.max(-12, Math.min(12, (-y / (rect.height / 2)) * 12));
    const rotateY = Math.max(-12, Math.min(12, (x / (rect.width / 2)) * 12));

    const posX = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const posY = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));

    setLightPos({ x: posX, y: posY });
    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-8px)`
    });
  }, []);

  // Desktop Mouse Movement
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isTouchActive.current) return;
    setIsInteracting(true);
    updateTiltAndLight(e.clientX, e.clientY);
  };

  const handleMouseLeave = () => {
    if (isTouchActive.current) return;
    setIsInteracting(false);
    setLightPos({ x: 50, y: 50 });
    setTiltStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)'
    });
  };

  // Mobile / Tablet Touch Gesture Support for 3D Depth & Illumination
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 0) return;
    isTouchActive.current = true;
    setIsInteracting(true);
    const touch = e.touches[0];
    updateTiltAndLight(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 0) return;
    const touch = e.touches[0];
    updateTiltAndLight(touch.clientX, touch.clientY);
  };

  const handleTouchEnd = () => {
    isTouchActive.current = false;
    setIsInteracting(false);
    setLightPos({ x: 50, y: 50 });
    setTiltStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)'
    });
  };

  // Mobile Device Orientation (Gyroscope) for ambient 3D depth on mobile devices
  useEffect(() => {
    const handleDeviceOrientation = (event: DeviceOrientationEvent) => {
      if (isTouchActive.current || !cardRef.current) return;
      
      const gamma = event.gamma ?? 0; // left-to-right [-90, 90]
      const beta = event.beta ?? 0;   // front-to-back [-180, 180]

      // Only apply if orientation data is available
      if (gamma === 0 && beta === 0) return;

      const clampedGamma = Math.max(-15, Math.min(15, gamma));
      const clampedBeta = Math.max(-15, Math.min(15, beta - 45)); // assume holding at ~45deg angle

      const rotateY = (clampedGamma / 15) * 8;
      const rotateX = -(clampedBeta / 15) * 8;

      const posX = 50 + (clampedGamma / 15) * 35;
      const posY = 50 + (clampedBeta / 15) * 35;

      setLightPos({ x: posX, y: posY });
      setTiltStyle({
        transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`
      });
    };

    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
    }

    return () => {
      if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        window.removeEventListener('deviceorientation', handleDeviceOrientation);
      }
    };
  }, []);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0B192C] text-white flex flex-col items-center justify-center p-4 sm:p-8 animate-fade-in relative selection:bg-sky-500 selection:text-white">
      
      {/* Cabeçalho EGSA */}
      <div className="text-center max-w-lg mx-auto mb-6 sm:mb-8 space-y-3 z-10 px-2">
        <div>
          <img 
            src="/assets/aistudio/logo_6bc9fbd0.png" 
            alt="EGSA Logo" 
            className="h-10 sm:h-14 w-auto object-contain mx-auto drop-shadow-md" 
          />
        </div>

        <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
          Controle de Recebimento de Gases
        </h1>
        <p className="text-sm sm:text-base font-medium text-slate-300 max-w-md mx-auto">
          Recebimento
        </p>
      </div>

      {/* Container de Perspectiva CSS com suporte total a Mobile e Desktop */}
      <div 
        className="relative w-full max-w-md z-20"
        style={{ perspective: '1000px' }}
      >
        {/* Inner Card Mouse & Touch-Responsive 3D com Iluminação Dinâmica e Shimmer */}
        <div
          ref={cardRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className={`relative bg-[#0D213A] border rounded-3xl p-6 sm:p-8 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform select-none ${
            isInteracting 
              ? 'border-sky-400/40 shadow-[0_20px_50px_rgba(2,132,199,0.25)]' 
              : 'border-white/10 shadow-2xl'
          }`}
          style={{
            transformStyle: 'preserve-3d',
            WebkitTransformStyle: 'preserve-3d',
            ...tiltStyle
          }}
        >
          {/* Layer de Iluminação Radial (Spotlight Beam) que segue o toque mobile ou cursor */}
          <div 
            className="absolute inset-0 pointer-events-none transition-opacity duration-500 rounded-3xl"
            style={{
              background: `radial-gradient(circle 280px at ${lightPos.x}% ${lightPos.y}%, rgba(56, 189, 248, 0.22), transparent 75%)`,
              opacity: isInteracting ? 1 : 0.4
            }}
          />

          {/* Shimmer Pseudo-Element Layer: 45-degree linear gradient translating across surface on a 6s infinite loop */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
            <div className="absolute -inset-full w-[250%] h-[250%] bg-gradient-to-r from-transparent via-white/[0.06] to-transparent animate-shimmer-6s transform origin-center" />
          </div>

          <div className="relative z-10 space-y-6">
            
            {/* Topo do Card 3D com Destaque de Profundidade */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#17365D] border border-sky-400/30 flex items-center justify-center p-2 shadow-inner">
                  <Flame className="w-6 h-6 text-sky-300" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white tracking-tight">
                    Painel Principal
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-400/20 text-sky-300 text-[11px] font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>EGSA Pátio</span>
              </div>
            </div>

            {/* Ações no Card com Resposta Tátil e Profundidade 3D */}
            <div className="space-y-3 pt-2">
              
              {/* Botão Principal: Formulário de Recebimento com Efeito de Elevação e Iluminação */}
              <button
                onClick={selectPatioMode}
                className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm shadow-lg shadow-emerald-950/50 hover:shadow-emerald-500/25 transition-all duration-200 flex items-center justify-between cursor-pointer active:scale-[0.97] active:shadow-inner group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-white/20 text-white group-hover:scale-105 transition-transform">
                    <Truck className="w-5 h-5" />
                  </div>
                  <span className="text-white font-bold block text-sm leading-tight tracking-wide">
                    Formulário de Recebimento
                  </span>
                </div>

                <ArrowRight className="w-5 h-5 text-white group-hover:translate-x-1.5 transition-transform" />
              </button>

              {/* Botão Secundário: Login com Efeito de Profundidade */}
              <button
                onClick={() => openMasterLoginModal('dashboard')}
                className="w-full py-3.5 px-5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] active:bg-white/[0.12] border border-white/10 hover:border-sky-400/40 text-white font-bold text-xs transition-all duration-200 flex items-center justify-between cursor-pointer active:scale-[0.97] group shadow-sm hover:shadow-sky-500/10"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-sky-500/20 text-sky-300 group-hover:bg-sky-500 group-hover:text-white transition-colors">
                    <User className="w-4 h-4" />
                  </div>
                  <span className="text-white font-bold block text-xs">
                    {isMasterAuthenticated ? 'Sessão Ativa (Login)' : 'Login'}
                  </span>
                </div>

                <ArrowRight className="w-4 h-4 text-sky-300 group-hover:translate-x-1.5 transition-transform" />
              </button>

            </div>

          </div>
        </div>
      </div>

    </div>
  );
};

export default WelcomeLanding;
