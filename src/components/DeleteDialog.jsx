import { useState } from 'react';

// Centred confirmation dialog for removing a user.
export default function DeleteDialog({ user, onCancel, onConfirm }) {
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="uv-confirm-overlay" role="dialog" aria-modal="true">
      <div className="uv-confirm-bg" onClick={busy ? undefined : onCancel} />
      <div className="uv-confirm">
        <div className="uv-confirm-title">Remove {user.name}?</div>
        <div className="uv-confirm-body">
          They will immediately lose access to the workspace. This action can&apos;t be undone.
        </div>
        <div className="uv-confirm-actions">
          <button className="uv-btn-cancel uv-btn-cancel--sm" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button className="uv-btn-danger" onClick={handleConfirm} disabled={busy}>
            {busy ? 'Removing…' : 'Remove user'}
          </button>
        </div>
      </div>
    </div>
  );
}
