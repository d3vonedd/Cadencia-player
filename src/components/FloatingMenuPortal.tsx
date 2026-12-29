import { ReactNode, RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/src/utils/format';

interface FloatingMenuPortalProps {
  open: boolean;
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  respectBottomDock?: boolean;
  estimatedWidth?: number;
}

interface MenuPosition {
  top: number;
  left: number;
  maxHeight: number;
  origin: string;
  openUp: boolean;
  ready: boolean;
}

const EDGE_GAP = 12;
const TRIGGER_GAP = 6;

function getSafeBounds(respectBottomDock: boolean) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let safeTop = EDGE_GAP;
  let safeBottom = vh - EDGE_GAP;

  if (respectBottomDock) {
    const dock = document.querySelector<HTMLElement>('[data-bottom-dock="true"]');
    if (dock) {
      const dockRect = dock.getBoundingClientRect();
      // Leave a clean gap above the visible top edge of mini-player / nav dock
      if (dockRect.top > 0 && dockRect.top < vh) {
        safeBottom = Math.min(safeBottom, dockRect.top - 4);
      }
    } else {
      safeBottom = Math.min(safeBottom, vh - 168);
    }

    const header = document.querySelector<HTMLElement>('header[data-app-header="true"]');
    if (header) {
      const headerRect = header.getBoundingClientRect();
      if (headerRect.bottom > 0 && headerRect.bottom < vh * 0.35) {
        safeTop = Math.max(safeTop, headerRect.bottom + 4);
      }
    }
  }

  return { vw, vh, safeTop, safeBottom };
}

export function FloatingMenuPortal({
  open,
  triggerRef,
  onClose,
  children,
  className,
  respectBottomDock = true,
  estimatedWidth = 228,
}: FloatingMenuPortalProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<MenuPosition>({
    top: 0,
    left: 0,
    maxHeight: 360,
    origin: 'top right',
    openUp: false,
    ready: false,
  });

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger) return;

    const triggerRect = trigger.getBoundingClientRect();
    const { vw, safeTop, safeBottom } = getSafeBounds(respectBottomDock);

    const maxMenuWidth = Math.max(180, vw - EDGE_GAP * 2);
    const menuW = Math.min(menu ? menu.offsetWidth || estimatedWidth : estimatedWidth, maxMenuWidth);
    const naturalH = menu ? menu.scrollHeight || menu.offsetHeight || 240 : 240;

    // Horizontal: prefer aligning menu right edge to trigger right edge, then clamp inside viewport
    let left = triggerRect.right - menuW;
    let alignRight = true;
    if (left < EDGE_GAP) {
      // Flip to left-aligned if it overflows on the left (e.g., leftmost card in x3/x4 grid)
      left = Math.max(EDGE_GAP, Math.min(triggerRect.left, vw - menuW - EDGE_GAP));
      alignRight = false;
    }
    if (left + menuW > vw - EDGE_GAP) {
      left = Math.max(EDGE_GAP, vw - menuW - EDGE_GAP);
      alignRight = true;
    }

    // Vertical: check available safe space below and above the trigger
    const spaceBelow = Math.max(0, safeBottom - triggerRect.bottom - TRIGGER_GAP);
    const spaceAbove = Math.max(0, triggerRect.top - safeTop - TRIGGER_GAP);

    let openUp = false;
    if (spaceBelow >= naturalH) {
      openUp = false;
    } else if (spaceAbove >= naturalH) {
      openUp = true;
    } else {
      // Not enough room for full height on either side: choose the roomier side and scroll safely
      openUp = spaceAbove > spaceBelow;
    }

    const availableSpace = openUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(naturalH, availableSpace));
    const renderedH = Math.min(naturalH, maxHeight);

    let top = openUp
      ? triggerRect.top - TRIGGER_GAP - renderedH
      : triggerRect.bottom + TRIGGER_GAP;

    // Final hard clamp inside safe vertical bounds
    if (top < safeTop) top = safeTop;
    if (top + renderedH > safeBottom) {
      top = Math.max(safeTop, safeBottom - renderedH);
    }

    const clampedMaxHeight = Math.round(
      Math.max(120, Math.min(safeBottom - safeTop, naturalH > availableSpace ? availableSpace : safeBottom - safeTop))
    );

    setPos({
      top: Math.round(top),
      left: Math.round(left),
      maxHeight: clampedMaxHeight,
      origin: `${openUp ? 'bottom' : 'top'} ${alignRight ? 'right' : 'left'}`,
      openUp,
      ready: true,
    });
  }, [triggerRef, respectBottomDock, estimatedWidth]);

  useLayoutEffect(() => {
    if (!open) {
      setPos((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(raf);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      onClose();
    };

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    const handleScroll = (event: Event) => {
      const target = event.target as Node | null;
      // Allow scrolling inside the menu itself when viewport height is tight
      if (target && menuRef.current?.contains(target)) return;
      onClose();
    };

    const handleResize = () => updatePosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScroll, { capture: true });
      window.removeEventListener('resize', handleResize);
    };
  }, [open, triggerRef, onClose, updatePosition]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, scale: 0.94, y: pos.openUp ? 4 : -4 }}
          animate={{ opacity: pos.ready ? 1 : 0, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: pos.openUp ? 4 : -4 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: pos.top,
            left: pos.left,
            maxHeight: pos.maxHeight,
            maxWidth: 'calc(100vw - 24px)',
            transformOrigin: pos.origin,
            visibility: pos.ready ? 'visible' : 'hidden',
          }}
          className={cn(
            'ui-glass-menu z-[80] overflow-y-auto overscroll-contain border p-1.5',
            className
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
