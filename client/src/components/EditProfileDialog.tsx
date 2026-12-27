import { useId, useState, type FormEvent } from 'react';
import { ArrowUpRight, WarningCircle } from '@phosphor-icons/react';
import type { AuthUser } from '../types';
import { ApiError } from '../lib/api';
import { avatarPalette, initials } from '../lib/color';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';

interface EditProfileDialogProps {
  user: AuthUser;
  onClose: () => void;
  onSaved: (user: AuthUser) => void;
}

export function EditProfileDialog({ user, onClose, onSaved }: EditProfileDialogProps) {
  const baseId = useId();
  const { updateProfile } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [avatarBg, avatarFg] = avatarPalette(user.username);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Your display name needs at least 2 characters.';
    if (name.trim().length > 40) next.name = 'Keep your display name to 40 characters or fewer.';
    if (bio.trim().length > 200) next.bio = 'Keep your bio to 200 characters or fewer.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSubmitting(true);
    try {
      const updated = await updateProfile({ name: name.trim(), bio: bio.trim() });
      toast('Profile updated.', 'success');
      onSaved(updated);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.field ? { [error.field]: error.message } : { general: error.message });
      } else {
        setErrors({ general: 'Could not update your profile. Try again.' });
      }
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Edit your profile" onClose={onClose} size="sm" busy={submitting}>
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="edit-profile-id">
          <span className="avatar avatar-lg" style={{ background: avatarBg, color: avatarFg }} aria-hidden="true">
            {initials(name.trim() || user.name)}
          </span>
          <div>
            <strong>@{user.username}</strong>
            <p>Usernames are permanent so your profile link never breaks.</p>
          </div>
        </div>

        <div className="field">
          <div className="field-top">
            <label className="field-label" htmlFor={`${baseId}-name`}>
              Display name
            </label>
            <span className="field-counter">{name.length}/40</span>
          </div>
          <input
            id={`${baseId}-name`}
            className="field-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && (
            <p className="field-error" role="alert">
              <WarningCircle size={15} weight="fill" aria-hidden="true" />
              {errors.name}
            </p>
          )}
        </div>

        <div className="field">
          <div className="field-top">
            <label className="field-label" htmlFor={`${baseId}-bio`}>
              Bio (optional)
            </label>
            <span className="field-counter">{bio.length}/200</span>
          </div>
          <textarea
            id={`${baseId}-bio`}
            className="field-input field-textarea"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            placeholder="What kind of color are you drawn to?"
            rows={3}
            maxLength={200}
            aria-invalid={Boolean(errors.bio)}
          />
          {errors.bio && (
            <p className="field-error" role="alert">
              <WarningCircle size={15} weight="fill" aria-hidden="true" />
              {errors.bio}
            </p>
          )}
        </div>

        {errors.general && (
          <p className="form-error" role="alert">
            <WarningCircle size={17} weight="fill" aria-hidden="true" />
            {errors.general}
          </p>
        )}

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save changes'}
            {!submitting && (
              <span className="btn-chip" aria-hidden="true">
                <ArrowUpRight size={15} weight="bold" />
              </span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
