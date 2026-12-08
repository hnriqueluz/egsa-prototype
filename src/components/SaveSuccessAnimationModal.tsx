import React, { useEffect, useRef } from 'react';
import { X, RefreshCw, ArrowRight, CheckCircle2 } from 'lucide-react';

interface SaveSuccessAnimationModalProps {
  isOpen: boolean;
  saveState: 'idle' | 'saving' | 'success' | 'error';
  savedSummary: string | null;
  canAccessAdmin?: boolean;
  onClose: () => void;
  onNewReceipt: () => void;
  onGoToDashboard: () => void;
}

const ANIMATION_END_SEC = 2.6;
const RING_RADIUS = 77;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const CHECK_LENGTH = Math.hypot(25, 25) + Math.hypot(47, -50);

// Solver exato para curvas cubic-bezier padrão do CSS
function cubicBezier(x1: number, y1: number, x2: number, y2: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  const sampleCurveX = (t: number) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
  const sampleCurveY = (t: number) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
  const sampleCurveDerivX = (t: number) => (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1;

  let t = x;
  for (let i = 0; i < 6; i++) {
    const err = sampleCurveX(t) - x;
    if (Math.abs(err) < 1e-5) break;
    const d = sampleCurveDerivX(t);
    if (Math.abs(d) < 1e-6) break;
    t -= err / d;
  }
  t = Math.max(0, Math.min(1, t));
  return sampleCurveY(t);
}

const easeInOut = (u: number) => cubicBezier(0.42, 0, 0.58, 1, u);
const easeOut = (u: number) => cubicBezier(0, 0, 0.58, 1, u);

export const SaveSuccessAnimationModal: React.FC<SaveSuccessAnimationModalProps> = ({
  isOpen,
  saveState,
  savedSummary,
  canAccessAdmin = false,
  onClose,
  onNewReceipt,
  onGoToDashboard
}) => {
  const [isAnimFinished, setIsAnimFinished] = React.useState(false);
  const badgeGroupRef = useRef<SVGGElement | null>(null);
  const arcRef = useRef<SVGCircleElement | null>(null);
  const fillCircleRef = useRef<SVGCircleElement | null>(null);
  const checkRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsAnimFinished(false);
      return;
    }

    setIsAnimFinished(false);
    let rafId = 0;
    let finished = false;
    const startTime = performance.now();

    const applyProgress = (rawElapsedSec: number) => {
      const t = Math.max(0, Math.min(rawElapsedSec, ANIMATION_END_SEC));

      if (arcRef.current) {
        if (t < 0.4) {
          arcRef.current.setAttribute('opacity', '0');
          arcRef.current.setAttribute('stroke-dashoffset', RING_CIRCUMFERENCE.toFixed(3));
        } else if (t < 2.0) {
          const u = (t - 0.4) / 1.6;
          const p = easeInOut(u);
          arcRef.current.setAttribute('opacity', '1');
          arcRef.current.setAttribute('stroke-dashoffset', (RING_CIRCUMFERENCE * (1 - p)).toFixed(3));
        } else {
          arcRef.current.setAttribute('opacity', '1');
          arcRef.current.setAttribute('stroke-dashoffset', '0');
        }
      }

      if (fillCircleRef.current) {
        if (t < 2.0) {
          fillCircleRef.current.setAttribute('opacity', '0');
        } else if (t < 2.2) {
          const u = (t - 2.0) / 0.2;
          fillCircleRef.current.setAttribute('opacity', u.toFixed(4));
        } else {
          fillCircleRef.current.setAttribute('opacity', '1');
        }
      }

      if (checkRef.current) {
        if (t < 2.2) {
          checkRef.current.setAttribute('opacity', '0');
          checkRef.current.setAttribute('stroke-dashoffset', CHECK_LENGTH.toFixed(3));
        } else if (t < 2.5) {
          const u = (t - 2.2) / 0.3;
          const p = easeOut(u);
          checkRef.current.setAttribute('opacity', '1');
          checkRef.current.setAttribute('stroke-dashoffset', (CHECK_LENGTH * (1 - p)).toFixed(3));
        } else {
          checkRef.current.setAttribute('opacity', '1');
          checkRef.current.setAttribute('stroke-dashoffset', '0');
        }
      }

      if (badgeGroupRef.current) {
        let scale = 1;
        if (t >= 2.15 && t < 2.6) {
          const u = (t - 2.15) / 0.45;
          scale = 1 + 0.12 * Math.sin(Math.PI * u);
        }
        badgeGroupRef.current.setAttribute('transform', `translate(235, 130) scale(${scale.toFixed(5)})`);
        badgeGroupRef.current.setAttribute('opacity', '1');
      }
    };

    const finishAnimation = () => {
      if (finished) return;
      finished = true;
      applyProgress(ANIMATION_END_SEC);
      setIsAnimFinished(true);
    };

    const tick = (now: number) => {
      const rawT = Math.max(0, (now - startTime) / 1000);
      applyProgress(rawT);

      if (rawT < ANIMATION_END_SEC) {
        rafId = requestAnimationFrame(tick);
      } else {
        finishAnimation();
      }
    };

    rafId = requestAnimationFrame(tick);
    // Garantia absoluta de término caso o navegador limite requestAnimationFrame
    const safetyTimer = window.setTimeout(finishAnimation, (ANIMATION_END_SEC + 0.15) * 1000);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isCompleted = isAnimFinished || saveState !== 'saving';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[470px] bg-[#13131C] rounded-2xl border border-white/10 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-20 p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Palco 470x260 com fundo #13131C */}
        <div className="w-full aspect-[470/260] bg-[#13131C] flex items-center justify-center overflow-hidden">
          <svg
            viewBox="0 0 470 260"
            className="w-full h-full block"
            role="img"
            aria-label="Animação de recebimento salvo com sucesso"
          >
            <defs>
              <linearGradient id="egsaSuccessBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6E5BFF" />
                <stop offset="100%" stopColor="#38C6FF" />
              </linearGradient>

              <filter id="egsaSuccessBlueGlow" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur in="SourceAlpha" stdDeviation="23.5" result="blur" />
                <feFlood floodColor="#5096FF" floodOpacity="0.8" result="color" />
                <feComposite in="color" in2="blur" operator="in" result="glow" />
                <feMerge>
                  <feMergeNode in="glow" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <circle
              cx={235}
              cy={130}
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth={11}
            />

            <g ref={badgeGroupRef} transform="translate(235, 130)">
              <circle
                ref={arcRef}
                cx={0}
                cy={0}
                r={RING_RADIUS}
                fill="none"
                stroke="url(#egsaSuccessBadgeGrad)"
                strokeWidth={11}
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE}
                transform="rotate(-90)"
                opacity={0}
              />

              <circle
                ref={fillCircleRef}
                cx={0}
                cy={0}
                r={82}
                fill="url(#egsaSuccessBadgeGrad)"
                filter="url(#egsaSuccessBlueGlow)"
                opacity={0}
              />

              <path
                ref={checkRef}
                d="M -35 2 L -10 27 L 37 -23"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={12}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={CHECK_LENGTH}
                strokeDashoffset={CHECK_LENGTH}
                opacity={0}
              />
            </g>
          </svg>
        </div>

        {/* Rodapé informativo e ações */}
        <div className="px-5 pb-5 pt-2 border-t border-white/10 bg-[#13131C] text-center space-y-3">
          {!isCompleted ? (
            <div className="flex items-center justify-center gap-2 text-xs font-medium text-sky-300 py-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Recebimento confirmado no banco de dados...</span>
            </div>
          ) : (
            <div className="space-y-3 animate-fade-in">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Recebimento salvo com sucesso!
                </h3>
                {savedSummary && (
                  <p className="text-[11px] font-mono text-sky-300/90 truncate">
                    {savedSummary}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onNewReceipt}
                  className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-[#6E5BFF] to-[#38C6FF] hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Novo Recebimento</span>
                </button>
                {canAccessAdmin && (
                  <button
                    type="button"
                    onClick={onGoToDashboard}
                    className="w-full sm:w-auto px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white font-semibold text-xs rounded-xl border border-white/15 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Ver no Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SaveSuccessAnimationModal;
