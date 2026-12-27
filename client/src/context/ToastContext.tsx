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

const DURATION = 3400;

interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

interface ToastContextValue {
  toast: (message: string, tone?: Tone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

function ToastRow({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  const remaining = useRef(DURATION);
  const startedAt = useRef(0);
  const timer = useRef<number | null>(null);

  const pause = () => {
    if (timer.current === null) return;
    window.clearTimeout(timer.current);
    timer.current = null;
    remaining.current = Math.max(300, remaining.current - (Date.now() - startedAt.current));
  };

  const resume = () => {
    if (timer.current !== null || remaining.current <= 0) return;
    startedAt.current = Date.now();
    timer.current = window.setTimeout(() => onDismiss(item.id), remaining.current);
  };

  useEffect(() => {
    resume();
    return () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
    };
    // Each toast owns its timer for its entire lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Icon = item.tone === 'success' ? CheckCircle : item.tone === 'error' ? WarningCircle : Info;
  return (
    <div
      className={`toast toast-${item.tone}`}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <Icon size={18} weight="fill" aria-hidden="true" />
      <span>{item.message}</span>
      <button
        type="button"
        className="toast-close"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
      >
        <X size={14} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const viewportRef = useRef<HTMLDivElement>(null);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((message: string, tone: Tone = 'info') => {
    const id = nextId.current;
    nextId.current += 1;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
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
  const polite = toasts.filter((item) => item.tone !== 'error');
  const errors = toasts.filter((item) => item.tone === 'error');

  const renderToast = (item: ToastItem) => (
    <ToastRow key={item.id} item={item} onDismiss={dismiss} />
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div ref={viewportRef} popover="manual" className="toast-viewport">
        <div className="toast-stack" role="status" aria-live="polite">
          {polite.map(renderToast)}
        </div>
        <div className="toast-stack" role="alert" aria-live="assertive">
          {errors.map(renderToast)}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
