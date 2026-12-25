import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle, Info, WarningCircle, X } from '@phosphor-icons/react';

type Tone = 'info' | 'success' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

interface ToastContextValue {
  toast: (message: string, tone?: Tone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, number>());
  const nextId = useRef(1);
  const viewportRef = useRef<HTMLDivElement>(null);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const toast = useCallback(
    (message: string, tone: Tone = 'info') => {
      const id = nextId.current;
      nextId.current += 1;
      setToasts((current) => [...current.slice(-2), { id, message, tone }]);
      const timer = window.setTimeout(() => dismiss(id), 3400);
      timers.current.set(id, timer);
    },
    [dismiss]
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      for (const timer of map.values()) window.clearTimeout(timer);
      map.clear();
    };
  }, []);

  // The popover API puts toasts in the browser's top layer, above any open <dialog>.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof el.showPopover !== 'function') return;
    try {
      if (toasts.length > 0 && !el.matches(':popover-open')) el.showPopover();
      if (toasts.length === 0 && el.matches(':popover-open')) el.hidePopover();
    } catch {
      // Older browsers without popover support fall back to fixed positioning.
    }
  }, [toasts.length]);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div ref={viewportRef} popover="manual" className="toast-viewport" role="status" aria-live="polite">
        {toasts.map((item) => {
          const Icon =
            item.tone === 'success' ? CheckCircle : item.tone === 'error' ? WarningCircle : Info;
          return (
            <div key={item.id} className={`toast toast-${item.tone}`}>
              <Icon size={18} weight="fill" aria-hidden="true" />
              <span>{item.message}</span>
              <button type="button" className="toast-close" onClick={() => dismiss(item.id)} aria-label="Dismiss notification">
                <X size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
