import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from '@phosphor-icons/react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Keep the dialog open while a submit request is in flight. */
  busy?: boolean;
}

// Reference-counted scroll lock with deferred release. React StrictMode mounts,
// cleans up and remounts effects synchronously; removing the class immediately
// in cleanup caused a visible add → remove → add flicker on touch viewports.
let activeModals = 0;
let releaseQueued = false;

function lockBodyScroll() {
  activeModals += 1;
  releaseQueued = false;
  document.body.classList.add('modal-open');
}

function unlockBodyScroll() {
  activeModals = Math.max(0, activeModals - 1);
  if (activeModals > 0) return;
  releaseQueued = true;
  queueMicrotask(() => {
    if (!releaseQueued) return;
    releaseQueued = false;
    if (activeModals === 0) document.body.classList.remove('modal-open');
  });
}

/**
 * Native <dialog> wrapper: focus trapping, Escape handling and top-layer rendering come from the browser.
 * Mount this component to open it, unmount it to close it.
 */
export function Modal({ title, onClose, children, size = 'md', busy = false }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<Element | null>(null);
  const cancelCleanup = useRef<(() => void) | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (previousFocus.current === null) previousFocus.current = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    lockBodyScroll();

    const firstField = dialog?.querySelector<HTMLElement>(
      'input:not([type="hidden"]), textarea, select'
    );
    (firstField ?? closeRef.current)?.focus({ preventScroll: true });

    let cancelled = false;
    cancelCleanup.current = () => {
      cancelled = true;
    };

    return () => {
      cancelCleanup.current = null;
      unlockBodyScroll();
      const element = dialog;
      const previous = previousFocus.current;
      queueMicrotask(() => {
        if (cancelled) return;
        if (element?.open) element.close();
        if (previous instanceof HTMLElement && document.contains(previous)) {
          previous.focus({ preventScroll: true });
        }
      });
    };
  }, []);

  const requestClose = () => {
    if (!busy) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className={`modal modal-${size}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) requestClose();
      }}
    >
      <div className="modal-card">
        <header className="modal-head">
          <h2 id={titleId} className="modal-title">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="icon-btn modal-close"
            onClick={requestClose}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={20} weight="bold" aria-hidden="true" />
          </button>
        </header>
        <div className="modal-content">{children}</div>
      </div>
    </dialog>
  );
}
