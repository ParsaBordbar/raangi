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

/**
 * Native <dialog> wrapper: focus trapping, Escape handling and top-layer rendering come from the browser.
 * Mount this component to open it, unmount it to close it.
 */
export function Modal({ title, onClose, children, size = 'md', busy = false }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<Element | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    previousFocus.current = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    document.body.classList.add('modal-open');
    const firstField = dialog?.querySelector<HTMLElement>(
      'input:not([type="hidden"]), textarea, select'
    );
    (firstField ?? closeRef.current)?.focus({ preventScroll: true });
    return () => {
      document.body.classList.remove('modal-open');
      if (dialog?.open) dialog.close();
      const previous = previousFocus.current;
      if (previous instanceof HTMLElement && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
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
