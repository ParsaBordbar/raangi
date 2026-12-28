import { WarningCircle } from '@phosphor-icons/react';

interface DeleteConfirmProps {
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirm({
  title,
  description,
  confirmLabel = 'Yes, remove',
  busy = false,
  onCancel,
  onConfirm,
}: DeleteConfirmProps) {
  return (
    <div className="confirm-panel" role="alert">
      <WarningCircle size={20} weight="fill" className="confirm-icon" aria-hidden="true" />
      <div className="confirm-copy">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
      <div className="confirm-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} disabled={busy} autoFocus>
          Cancel
        </button>
        <button type="button" className="btn btn-danger btn-sm" onClick={onConfirm} disabled={busy}>
          {busy ? 'Removing…' : confirmLabel}
        </button>
      </div>
    </div>
  );
}
