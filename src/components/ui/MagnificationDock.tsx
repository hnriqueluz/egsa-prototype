import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  MotionValue,
  useMotionValue,
  useSpring,
  useTransform,
  type SpringOptions,
  AnimatePresence
} from 'framer-motion';

export type DockItemData = {
  id?: string;
  icon: React.ReactNode;
  label: React.ReactNode;
  ariaLabel?: string;
  onClick: () => void;
  className?: string;
  isActive?: boolean;
  dividerBefore?: boolean;
  hideTooltip?: boolean;
  overlayContent?: React.ReactNode;
  onWrapperMouseEnter?: () => void;
  onWrapperMouseLeave?: () => void;
};

export type MagnificationDockProps = {
  items: DockItemData[];
  orientation?: 'vertical' | 'horizontal';
  className?: string;
  distance?: number;
  panelHeight?: number;
  baseItemSize?: number;
  dockHeight?: number;
  magnification?: number;
  spring?: SpringOptions;
};

type DockItemProps = {
  item: DockItemData;
  orientation: 'vertical' | 'horizontal';
  mousePos: MotionValue<number>;
  spring: SpringOptions;
  distance: number;
  baseItemSize: number;
  magnification: number;
};

type DockLabelProps = {
  children: React.ReactNode;
  isHovered: MotionValue<number>;
  orientation: 'vertical' | 'horizontal';
  hidden?: boolean;
};

function DockLabel({ children, isHovered, orientation, hidden = false }: DockLabelProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const unsubscribe = isHovered.on('change', latest => {
      setIsVisible(latest === 1);
    });
    return () => unsubscribe();
  }, [isHovered]);

  const show = isVisible && !hidden;

  if (orientation === 'vertical') {
    return (
      <div className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50">
        <AnimatePresence>
          {show && (
            <motion.div
              initial={{ opacity: 0, x: -10, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -8, scale: 0.95 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              role="tooltip"
              className="whitespace-nowrap rounded-lg bg-[#17365D] border border-[#0D213A] px-2.5 py-1 text-xs font-medium text-white shadow-lg transform-gpu"
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-50">
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            role="tooltip"
            className="whitespace-nowrap rounded-lg bg-[#17365D] border border-[#0D213A] px-2.5 py-1 text-xs font-medium text-white shadow-lg transform-gpu"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DockItem({
  item,
  orientation,
  mousePos,
  spring,
  distance,
  magnification,
  baseItemSize
}: DockItemProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const isHovered = useMotionValue(0);

  const mouseDistance = useTransform(mousePos, val => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || !Number.isFinite(val)) return distance + 1;
    if (orientation === 'vertical') {
      return val - rect.top - rect.height / 2;
    }
    return val - rect.left - rect.width / 2;
  });

  const delta = magnification - baseItemSize;
  const targetSize = useTransform(
    mouseDistance,
    [
      -distance,
      -distance * 0.72,
      -distance * 0.42,
      0,
      distance * 0.42,
      distance * 0.72,
      distance
    ],
    [
      baseItemSize,
      baseItemSize + delta * 0.18,
      baseItemSize + delta * 0.62,
      magnification,
      baseItemSize + delta * 0.62,
      baseItemSize + delta * 0.18,
      baseItemSize
    ]
  );
  const size = useSpring(targetSize, spring);

  const iconScale = useTransform(
    size,
    [baseItemSize, magnification],
    [1, Math.min(1.26, magnification / baseItemSize)]
  );

  return (
    <div
      className="relative flex items-center justify-center"
      onMouseEnter={item.onWrapperMouseEnter}
      onMouseLeave={item.onWrapperMouseLeave}
    >
      <motion.button
        ref={ref}
        type="button"
        style={{
          width: size,
          height: size
        }}
        onHoverStart={() => isHovered.set(1)}
        onHoverEnd={() => isHovered.set(0)}
        onFocus={() => isHovered.set(1)}
        onBlur={() => isHovered.set(0)}
        onClick={item.onClick}
        whileTap={{ scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
        aria-label={item.ariaLabel ?? (typeof item.label === 'string' ? item.label : undefined)}
        className={`relative inline-flex items-center justify-center rounded-xl transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17365D]/40 ${
          item.className ?? ''
        }`}
      >
        <motion.span
          style={{ scale: iconScale }}
          className="flex items-center justify-center pointer-events-none transform-gpu will-change-transform"
        >
          {item.icon}
        </motion.span>
      </motion.button>

      <DockLabel
        isHovered={isHovered}
        orientation={orientation}
        hidden={item.hideTooltip}
      >
        {item.label}
      </DockLabel>

      {item.overlayContent}
    </div>
  );
}

export function MagnificationDock({
  items,
  orientation = 'vertical',
  className = '',
  spring = { mass: 0.55, stiffness: 130, damping: 19 },
  magnification = 56,
  distance = 165,
  panelHeight = 64,
  baseItemSize = 42
}: MagnificationDockProps) {
  const mousePos = useMotionValue(Infinity);

  if (orientation === 'vertical') {
    return (
      <motion.div
        onMouseEnter={e => mousePos.set(e.clientY)}
        onMouseMove={e => mousePos.set(e.clientY)}
        onMouseLeave={() => mousePos.set(Infinity)}
        className={`flex flex-col items-center gap-1.5 rounded-2xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-2xl p-2 transform-gpu ${className}`}
        role="toolbar"
        aria-orientation="vertical"
      >
        {items.map((item, index) => (
          <React.Fragment key={item.id ?? index}>
            {item.dividerBefore && <div className="w-7 h-px bg-slate-200 my-0.5 shrink-0" />}
            <DockItem
              item={item}
              orientation="vertical"
              mousePos={mousePos}
              spring={spring}
              distance={distance}
              magnification={magnification}
              baseItemSize={baseItemSize}
            />
          </React.Fragment>
        ))}
      </motion.div>
    );
  }

  return (
    <motion.div
      onMouseEnter={e => mousePos.set(e.clientX)}
      onMouseMove={e => mousePos.set(e.clientX)}
      onMouseLeave={() => mousePos.set(Infinity)}
      style={{ height: panelHeight }}
      className={`flex items-end gap-2.5 rounded-2xl bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-2xl px-3 pb-2 transform-gpu ${className}`}
      role="toolbar"
      aria-orientation="horizontal"
    >
      {items.map((item, index) => (
        <React.Fragment key={item.id ?? index}>
          {item.dividerBefore && <div className="h-7 w-px bg-slate-200 mx-0.5 self-center shrink-0" />}
          <DockItem
            item={item}
            orientation="horizontal"
            mousePos={mousePos}
            spring={spring}
            distance={distance}
            magnification={magnification}
            baseItemSize={baseItemSize}
          />
        </React.Fragment>
      ))}
    </motion.div>
  );
}

export default MagnificationDock;
