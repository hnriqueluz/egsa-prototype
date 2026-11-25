import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  customClass?: string;
  children?: React.ReactNode;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ customClass = '', className = '', children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`absolute top-0 left-0 rounded-2xl shadow-xl border backdrop-blur-sm overflow-hidden select-none will-change-transform ${customClass} ${className}`}
        style={{
          touchAction: 'pan-y',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          ...(props.style || {})
        }}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export interface CardSwapProps {
  width?: number | string;
  height?: number | string;
  cardDistance?: number;
  verticalDistance?: number;
  delay?: number;
  pauseOnHover?: boolean;
  skewAmount?: number;
  easing?: 'linear' | 'elastic' | 'smooth';
  onCardClick?: (cardIndex: number) => void;
  onCenterClick?: (cardIndex: number) => void;
  onCardChange?: (cardIndex: number) => void;
  children?: React.ReactNode;
}

export interface CardSwapRef {
  next: () => void;
  prev: () => void;
  getActiveIndex: () => number;
}

export const CardSwap = forwardRef<CardSwapRef, CardSwapProps>(({
  width = '100%',
  height = 300,
  cardDistance = 35,
  verticalDistance = 24,
  delay = 5000,
  pauseOnHover = true,
  skewAmount = 4,
  easing = 'smooth',
  onCardClick,
  onCenterClick,
  onCardChange,
  children
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const isHovered = useRef<boolean>(false);
  const isAnimating = useRef<boolean>(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const cardsArray = React.Children.toArray(children);
  const totalCards = cardsArray.length;

  // Render order array [0, 1, 2...] where 0 is the top card
  const [order, setOrder] = useState<number[]>(() => 
    Array.from({ length: totalCards }, (_, i) => i)
  );

  const activeOriginalIndex = order[0] ?? 0;

  useEffect(() => {
    if (onCardChange) {
      onCardChange(activeOriginalIndex);
    }
  }, [activeOriginalIndex, onCardChange]);

  const easeString = easing === 'elastic' ? 'back.out(1.2)' : 'power3.out';

  // Apply fluid 3D stack positioning with hardware acceleration
  const setCardPositions = (currentOrder: number[], animate = true, duration = 0.55) => {
    currentOrder.forEach((originalIdx, stackPos) => {
      const cardEl = cardRefs.current[originalIdx];
      if (!cardEl) return;

      const xOffset = stackPos * (cardDistance * 0.45);
      const yOffset = stackPos * (verticalDistance * 0.5);
      const scale = Math.max(0.74, 1 - stackPos * 0.05);
      const zIndex = totalCards - stackPos;
      const opacity = Math.max(0.25, 1 - stackPos * 0.15);
      const skewY = stackPos === 0 ? 0 : skewAmount;

      if (animate) {
        gsap.to(cardEl, {
          x: xOffset,
          y: yOffset,
          scale: scale,
          skewY: skewY,
          zIndex: zIndex,
          opacity: opacity,
          duration: duration,
          ease: easeString,
          overwrite: 'auto'
        });
      } else {
        gsap.set(cardEl, {
          x: xOffset,
          y: yOffset,
          scale: scale,
          skewY: skewY,
          zIndex: zIndex,
          opacity: opacity
        });
      }
    });
  };

  // Swap NEXT (Top card glides out with smooth curve to back of stack)
  const swapNext = () => {
    if (totalCards <= 1 || isAnimating.current) return;
    isAnimating.current = true;

    setOrder(prevOrder => {
      if (prevOrder.length <= 1) return prevOrder;

      const topOriginalIdx = prevOrder[0];
      const topCardEl = cardRefs.current[topOriginalIdx];
      const newOrder = [...prevOrder.slice(1), topOriginalIdx];

      if (!topCardEl) {
        isAnimating.current = false;
        return newOrder;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          isAnimating.current = false;
        }
      });

      // Smooth exit curve for top card
      tl.to(topCardEl, {
        x: -190,
        y: -30,
        rotation: -10,
        scale: 1.04,
        opacity: 0,
        duration: 0.42,
        ease: 'power2.inOut'
      });

      // Shift remaining stack forward smoothly
      newOrder.slice(0, -1).forEach((origIdx, pos) => {
        const cardEl = cardRefs.current[origIdx];
        if (!cardEl) return;

        const xOffset = pos * (cardDistance * 0.45);
        const yOffset = pos * (verticalDistance * 0.5);
        const scale = Math.max(0.74, 1 - pos * 0.05);
        const zIndex = totalCards - pos;
        const opacity = Math.max(0.25, 1 - pos * 0.15);
        const skewY = pos === 0 ? 0 : skewAmount;

        tl.to(
          cardEl,
          {
            x: xOffset,
            y: yOffset,
            scale: scale,
            skewY: skewY,
            zIndex: zIndex,
            opacity: opacity,
            duration: 0.5,
            ease: easeString
          },
          0.14
        );
      });

      // Insert former top card smoothly at back position
      const lastPos = totalCards - 1;
      const backX = lastPos * (cardDistance * 0.45);
      const backY = lastPos * (verticalDistance * 0.5);
      const backScale = Math.max(0.74, 1 - lastPos * 0.05);

      tl.set(topCardEl, {
        x: backX + 35,
        y: backY,
        rotation: 0,
        scale: backScale,
        skewY: skewAmount,
        zIndex: 1,
        opacity: 0
      });

      tl.to(topCardEl, {
        x: backX,
        y: backY,
        opacity: Math.max(0.25, 1 - lastPos * 0.15),
        duration: 0.38,
        ease: 'power2.out'
      });

      return newOrder;
    });
  };

  // Swap PREV (Back card glides to front)
  const swapPrev = () => {
    if (totalCards <= 1 || isAnimating.current) return;
    isAnimating.current = true;

    setOrder(prevOrder => {
      if (prevOrder.length <= 1) return prevOrder;

      const lastOriginalIdx = prevOrder[prevOrder.length - 1];
      const lastCardEl = cardRefs.current[lastOriginalIdx];
      const newOrder = [lastOriginalIdx, ...prevOrder.slice(0, -1)];

      if (!lastCardEl) {
        isAnimating.current = false;
        return newOrder;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          isAnimating.current = false;
        }
      });

      // Glide back card around right side
      tl.to(lastCardEl, {
        x: 200,
        y: -25,
        rotation: 8,
        scale: 1.04,
        zIndex: totalCards + 2,
        opacity: 1,
        duration: 0.4,
        ease: 'power2.out'
      });

      // Shift stack backward
      newOrder.slice(1).forEach((origIdx, posInStack) => {
        const stackPos = posInStack + 1;
        const cardEl = cardRefs.current[origIdx];
        if (!cardEl) return;

        const xOffset = stackPos * (cardDistance * 0.45);
        const yOffset = stackPos * (verticalDistance * 0.5);
        const scale = Math.max(0.74, 1 - stackPos * 0.05);
        const zIndex = totalCards - stackPos;
        const opacity = Math.max(0.25, 1 - stackPos * 0.15);
        const skewY = skewAmount;

        tl.to(
          cardEl,
          {
            x: xOffset,
            y: yOffset,
            scale: scale,
            skewY: skewY,
            zIndex: zIndex,
            opacity: opacity,
            duration: 0.48,
            ease: easeString
          },
          0.1
        );
      });

      // Place new top card in front
      tl.to(lastCardEl, {
        x: 0,
        y: 0,
        rotation: 0,
        skewY: 0,
        scale: 1,
        zIndex: totalCards,
        opacity: 1,
        duration: 0.42,
        ease: 'power3.out'
      });

      return newOrder;
    });
  };

  useImperativeHandle(ref, () => ({
    next: swapNext,
    prev: swapPrev,
    getActiveIndex: () => activeOriginalIndex
  }));

  // Initial setup
  useEffect(() => {
    setCardPositions(order, false);
  }, [totalCards, cardDistance, verticalDistance, skewAmount]);

  // Interval timer for auto-swap
  useEffect(() => {
    if (totalCards <= 1 || delay <= 0) return;

    const interval = setInterval(() => {
      if (!isHovered.current) {
        swapNext();
      }
    }, delay);

    return () => clearInterval(interval);
  }, [totalCards, delay]);

  // Mobile & Tablet Touch Gesture Listener with Strict Scroll Protection & Intent Lock
  const touchStartTime = useRef<number>(0);
  const isSwipingLocked = useRef<'horizontal' | 'vertical' | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    // Ignore multi-touch (e.g. pinch to zoom)
    if (e.touches.length > 1) return;

    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    touchStartTime.current = Date.now();
    isSwipingLocked.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    if (isSwipingLocked.current === 'vertical') return; // Allow native page scroll completely uninterrupted

    const clientX = e.touches[0].clientX;
    const clientY = e.touches[0].clientY;

    const deltaX = clientX - touchStartX.current;
    const deltaY = clientY - touchStartY.current;

    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    // Limiar rigoroso de 15 pixels para detecção de intenção:
    // Qualquer deslocamento vertical >= 15px ou movimento onde vertical seja dominante
    // trava imediatamente o gesto como rolagem vertical da página, impedindo transições acidentais no pátio.
    if (!isSwipingLocked.current) {
      if (absY >= 15 || (absY >= 10 && absY >= absX)) {
        isSwipingLocked.current = 'vertical';
        return;
      }

      // Transição de card só é autorizada se o movimento horizontal ultrapassar 15px e for estritamente horizontal
      if (absX >= 15 && absX >= absY * 2.0) {
        isSwipingLocked.current = 'horizontal';
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;

    // CRITICAL: If the touch was identified as vertical page scrolling OR was never locked into horizontal intent,
    // NEVER trigger any card swap.
    if (isSwipingLocked.current !== 'horizontal') {
      touchStartX.current = null;
      touchStartY.current = null;
      isSwipingLocked.current = null;
      return;
    }

    const clientX = e.changedTouches[0].clientX;
    const clientY = e.changedTouches[0].clientY;

    const deltaX = clientX - touchStartX.current;
    const deltaY = Math.abs(clientY - touchStartY.current);
    const absX = Math.abs(deltaX);
    const deltaTime = Math.max(Date.now() - touchStartTime.current, 1);
    const velocity = absX / deltaTime; // px/ms

    // Must be a confirmed horizontal swipe with sufficient displacement (45px) or rapid flick (>0.35 px/ms with 25px)
    if (absX >= 45 || (velocity > 0.35 && absX >= 25)) {
      if (deltaX < 0) {
        swapNext();
      } else {
        swapPrev();
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
    isSwipingLocked.current = null;
  };

  const handleTouchCancel = () => {
    touchStartX.current = null;
    touchStartY.current = null;
    isSwipingLocked.current = null;
  };

  // Click Router (Edges -> Next/Prev, Center -> Expand)
  const handleCardClick = (e: React.MouseEvent<HTMLDivElement>, origIdx: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;

    const isTopCard = order[0] === origIdx;

    if (!isTopCard) {
      swapNext();
      return;
    }

    const leftThreshold = width * 0.25;
    const rightThreshold = width * 0.75;

    if (clickX < leftThreshold) {
      swapPrev();
    } else if (clickX > rightThreshold) {
      swapNext();
    } else {
      if (onCardClick) {
        onCardClick(origIdx);
      }
      if (onCenterClick) {
        onCenterClick(origIdx);
      }
    }
  };

  const parsedWidth = typeof width === 'number' ? `${width}px` : width;
  const parsedHeight = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => { isHovered.current = true; }}
      onMouseLeave={() => { isHovered.current = false; }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      className="relative mx-auto flex flex-col items-center justify-center p-1 sm:p-3 w-full max-w-[480px] select-none"
      style={{
        width: parsedWidth,
        height: parsedHeight,
        touchAction: 'pan-y'
      }}
    >
      {/* 3D Cards Stack Container */}
      <div className="relative w-full h-full flex items-center justify-center">
        {cardsArray.map((child, idx) => {
          if (!React.isValidElement<CardProps>(child)) return null;
          const isTopCard = order[0] === idx;

          return React.cloneElement(child, {
            ref: (el: HTMLDivElement | null) => {
              cardRefs.current[idx] = el;
            },
            onClick: (e: React.MouseEvent<HTMLDivElement>) => handleCardClick(e, idx),
            style: {
              width: '100%',
              height: '100%',
              cursor: 'pointer',
              ...((child.props as React.HTMLAttributes<HTMLDivElement>).style || {})
            },
            children: (
              <div className="relative w-full h-full flex flex-col justify-between p-4 sm:p-6">
                {child.props.children}

                {/* Overlays / Action Cues on Active Card */}
                {isTopCard && (
                  <div className="absolute inset-0 pointer-events-none rounded-2xl flex items-center justify-between px-2">
                    
                    {/* Left Edge Cue */}
                    <div className="h-full flex items-center justify-start opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="p-1.5 rounded-full bg-black/40 text-white backdrop-blur-md border border-white/20 shadow-md">
                        <ChevronLeft className="w-4 h-4" />
                      </div>
                    </div>

 

                    {/* Right Edge Cue */}
                    <div className="h-full flex items-center justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="p-1.5 rounded-full bg-black/40 text-white backdrop-blur-md border border-white/20 shadow-md">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )
          } as any);
        })}
      </div>

      {/* Floating Bottom Navigation Bar */}
      <div className="flex items-center justify-between w-full mt-3 px-1">
        <button
          onClick={(e) => { e.stopPropagation(); swapPrev(); }}
          className="p-1.5 sm:p-2 rounded-xl bg-[#17365D] hover:bg-[#0D213A] text-white border border-sky-400/30 shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1 text-xs font-semibold"
          title="Card Anterior"
        >
          <ChevronLeft className="w-4 h-4 text-sky-300" />
          <span className="hidden sm:inline">Anterior</span>
        </button>

        {/* Dots Indicator */}
        <div className="flex items-center gap-1.5 bg-[#0B192C]/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-sky-900/40">
          {Array.from({ length: totalCards }).map((_, i) => (
            <button
              key={i}
              onClick={() => {
                if (order[0] !== i) swapNext();
              }}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                order[0] === i 
                  ? 'w-5 sm:w-6 bg-sky-400 shadow-sm shadow-sky-400/50' 
                  : 'w-2 bg-slate-600 hover:bg-slate-400'
              }`}
              title={`Ir para card ${i + 1}`}
            />
          ))}
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); swapNext(); }}
          className="p-1.5 sm:p-2 rounded-xl bg-[#17365D] hover:bg-[#0D213A] text-white border border-sky-400/30 shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1 text-xs font-semibold"
          title="Próximo Card"
        >
          <span className="hidden sm:inline">Próximo</span>
          <ChevronRight className="w-4 h-4 text-sky-300" />
        </button>
      </div>
    </div>
  );
});

CardSwap.displayName = 'CardSwap';

export default CardSwap;
