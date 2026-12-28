import { useId, useMemo, useState, type FormEvent } from 'react';
import { ArrowUpRight, WarningCircle } from '@phosphor-icons/react';
import type { PaletteItem } from '../types';
import { api, ApiError } from '../lib/api';
import { slugTags } from '../lib/color';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';
import { PalettePreview } from './PaletteBars';

interface SavePaletteDialogProps {
  colors: string[];
  onClose: () => void;
  onSaved: (palette: PaletteItem) => void;
}

const TAG_RE = /^[a-z0-9][a-z0-9 -]{0,19}$/;

export function SavePaletteDialog({ colors, onClose, onSaved }: SavePaletteDialogProps) {
  const baseId = useId();
  const { refresh } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const tags = useMemo(() => slugTags(tagsInput), [tagsInput]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Give your palette a name of at least 2 characters.';
    else if (name.trim().length > 48) next.name = 'Keep the name to 48 characters or fewer.';
    if (description.trim().length > 200) next.description = 'Keep the description to 200 characters or fewer.';
    if (tags.length > 5) next.tags = 'Add up to 5 tags.';
    else if (tags.some((tag) => !TAG_RE.test(tag))) {
      next.tags = 'Tags can use letters, numbers, spaces and dashes (20 characters max).';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const { palette } = await api.addPalette({
        name: name.trim(),
        description: description.trim(),
        colors,
        tags,
      });
      await refresh();
      toast(`“${palette.name}” is now on your profile for everyone to see.`, 'success');
      onSaved(palette);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.field ? { [error.field]: error.message } : { general: error.message });
      } else {
        setErrors({ general: 'Could not save your palette. Please try again.' });
      }
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Share this palette" onClose={onClose} size="md" busy={submitting}>
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <PalettePreview colors={colors} height={148} radius={18} label="Palette you are about to share" />

        <div className="field">
          <div className="field-top">
            <label className="field-label" htmlFor={`${baseId}-name`}>
              Palette name
            </label>
            <span className="field-counter">{name.length}/48</span>
          </div>
          <input
            id={`${baseId}-name`}
            className="field-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Late Night Citrus"
            maxLength={48}
            autoFocus
            autoComplete="off"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${baseId}-name-error` : undefined}
          />
          {errors.name && (
            <p className="field-error" id={`${baseId}-name-error`} role="alert">
              <WarningCircle size={15} weight="fill" aria-hidden="true" />
              {errors.name}
            </p>
          )}
        </div>

        <div className="field">
          <div className="field-top">
            <label className="field-label" htmlFor={`${baseId}-desc`}>
              Description (optional)
            </label>
            <span className="field-counter">{description.length}/200</span>
          </div>
          <textarea
            id={`${baseId}-desc`}
            className="field-input field-textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What was the mood or starting point?"
            rows={2}
            maxLength={200}
            aria-invalid={Boolean(errors.description)}
          />
          {errors.description && (
            <p className="field-error" role="alert">
              <WarningCircle size={15} weight="fill" aria-hidden="true" />
              {errors.description}
            </p>
          )}
        </div>

        <div className="field">
          <div className="field-top">
            <label className="field-label" htmlFor={`${baseId}-tags`}>
              Tags (optional)
            </label>
          </div>
          <input
            id={`${baseId}-tags`}
            className="field-input"
            value={tagsInput}
            onChange={(event) => setTagsInput(event.target.value)}
            placeholder="citrus, night, bold"
            autoComplete="off"
            aria-invalid={Boolean(errors.tags)}
            aria-describedby={errors.tags ? `${baseId}-tags-error` : `${baseId}-tags-help`}
          />
          {errors.tags ? (
            <p className="field-error" id={`${baseId}-tags-error`} role="alert">
              <WarningCircle size={15} weight="fill" aria-hidden="true" />
              {errors.tags}
            </p>
          ) : (
            <p className="field-helper" id={`${baseId}-tags-help`}>
              Separate up to 5 tags with commas.
            </p>
          )}
        </div>

        {tags.length > 0 && tags.length <= 8 && (
          <div className="tag-row" aria-label="Tags preview">
            {tags.map((tag, index) => (
              <span key={`${tag}-${index}`} className={`tag${index >= 5 || !TAG_RE.test(tag) ? ' tag-invalid' : ''}`}>
                #{tag}
              </span>
            ))}
          </div>
        )}

        {errors.general && (
          <p className="form-error" role="alert">
            <WarningCircle size={17} weight="fill" aria-hidden="true" />
            {errors.general}
          </p>
        )}

        <p className="form-note">
          Saved palettes live on your public profile and appear in the palette wall.
        </p>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Sharing…' : 'Share palette'}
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
