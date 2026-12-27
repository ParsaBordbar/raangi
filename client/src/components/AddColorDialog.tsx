import { useId, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUpRight, Check, WarningCircle } from '@phosphor-icons/react';
import type { ColorItem } from '../types';
import { api, ApiError } from '../lib/api';
import { normalizeHex, readableOn, slugTags } from '../lib/color';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';

interface AddColorDialogProps {
  onClose: () => void;
  onCreated: (color: ColorItem) => void;
  initialHex?: string;
}

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  helper?: string;
  children: ReactNode;
  counter?: string;
}

function Field({ id, label, error, helper, children, counter }: FieldProps) {
  return (
    <div className="field">
      <div className="field-top">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        {counter && <span className="field-counter">{counter}</span>}
      </div>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-error`} role="alert">
          <WarningCircle size={15} weight="fill" aria-hidden="true" />
          {error}
        </p>
      ) : helper ? (
        <p className="field-helper" id={`${id}-help`}>
          {helper}
        </p>
      ) : null}
    </div>
  );
}

const TAG_RE = /^[a-z0-9][a-z0-9 -]{0,19}$/;

export function AddColorDialog({ onClose, onCreated, initialHex }: AddColorDialogProps) {
  const baseId = useId();
  const { refresh } = useAuth();
  const { toast } = useToast();
  const [hexInput, setHexInput] = useState(initialHex ?? '#2F5BFF');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const preview = normalizeHex(hexInput);
  const tone = preview ? readableOn(preview) : null;
  const tags = useMemo(() => slugTags(tagsInput), [tagsInput]);

  const handleHexChange = (raw: string) => {
    const next = raw.startsWith('#') ? raw : `#${raw}`;
    setHexInput(next.toUpperCase().slice(0, 7));
    if (errors.hex) setErrors((current) => ({ ...current, hex: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!preview) next.hex = 'Enter a 6-digit hex color, like #2F5BFF.';
    const trimmedName = name.trim();
    if (trimmedName.length < 2) next.name = 'Give your color a name of at least 2 characters.';
    else if (trimmedName.length > 36) next.name = 'Keep the name to 36 characters or fewer.';
    if (description.trim().length > 180) next.description = 'Keep the note to 180 characters or fewer.';
    if (tags.length > 5) next.tags = 'Add up to 5 tags.';
    else if (tags.some((tag) => !TAG_RE.test(tag))) {
      next.tags = 'Tags can use letters, numbers, spaces and dashes (20 characters max).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || !validate() || !preview) return;
    setSubmitting(true);
    setErrors({});
    try {
      const { color } = await api.addColor({
        hex: preview,
        name: name.trim(),
        description: description.trim(),
        tags,
      });
      await refresh();
      toast(`${color.hex} is now public. Anyone can use it.`, 'success');
      onCreated(color);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.field) setErrors({ [error.field]: error.message });
        else setErrors({ general: error.message });
      } else {
        setErrors({ general: 'Could not add your color. Please try again.' });
      }
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Add a color to the library" onClose={onClose} size="md" busy={submitting}>
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="add-color-top">
          <div
            className={`add-color-preview${preview ? '' : ' is-empty'}`}
            style={preview ? { background: preview } : undefined}
          >
            {preview && tone ? (
              <>
                <span className="add-preview-name" style={{ color: tone.text }}>
                  {name.trim() || 'Your color name'}
                </span>
                <span className="add-preview-hex" style={{ color: tone.text }}>
                  {preview}
                </span>
              </>
            ) : (
              <span className="add-preview-empty">Live preview</span>
            )}
          </div>

          <div className="form-stack form-stack-tight">
            <Field id={`${baseId}-hex`} label="Hex code" error={errors.hex}>
              <div className="hex-input-row">
                <input
                  id={`${baseId}-hex`}
                  className="field-input mono hex-input"
                  value={hexInput}
                  onChange={(event) => handleHexChange(event.target.value)}
                  onBlur={() => {
                    if (preview) setHexInput(preview);
                  }}
                  placeholder="#2F5BFF"
                  inputMode="text"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={7}
                  aria-invalid={Boolean(errors.hex)}
                  aria-describedby={errors.hex ? `${baseId}-hex-error` : undefined}
                />
                <label className="color-picker">
                  <input
                    type="color"
                    value={preview ?? '#2F5BFF'}
                    onChange={(event) => {
                      setHexInput(event.target.value.toUpperCase());
                      if (errors.hex) setErrors((current) => ({ ...current, hex: '' }));
                    }}
                    aria-label="Pick a color visually"
                  />
                  <span>Pick</span>
                </label>
              </div>
            </Field>

            <Field
              id={`${baseId}-name`}
              label="Color name"
              error={errors.name}
              counter={`${name.length}/36`}
            >
              <input
                id={`${baseId}-name`}
                className="field-input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Ultramarine"
                maxLength={36}
                autoComplete="off"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${baseId}-name-error` : undefined}
              />
            </Field>
          </div>
        </div>

        <Field
          id={`${baseId}-desc`}
          label="Description (optional)"
          error={errors.description}
          counter={`${description.length}/180`}
        >
          <textarea
            id={`${baseId}-desc`}
            className="field-input field-textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Where would you use it? What does it feel like?"
            rows={2}
            maxLength={180}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? `${baseId}-desc-error` : undefined}
          />
        </Field>

        <Field
          id={`${baseId}-tags`}
          label="Tags (optional)"
          error={errors.tags}
          helper="Separate up to 5 tags with commas, like calm, ocean, blue."
        >
          <input
            id={`${baseId}-tags`}
            className="field-input"
            value={tagsInput}
            onChange={(event) => setTagsInput(event.target.value)}
            placeholder="calm, ocean, blue"
            autoComplete="off"
            aria-invalid={Boolean(errors.tags)}
            aria-describedby={errors.tags ? `${baseId}-tags-error` : `${baseId}-tags-help`}
          />
        </Field>

        {tags.length > 0 && tags.length <= 8 && (
          <div className="tag-row add-tag-preview" aria-label="Tags preview">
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
          <Check size={15} weight="bold" aria-hidden="true" />
          Everything added here is public: credited to your profile and free for anyone to use.
        </p>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Adding color…' : 'Add to public library'}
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
