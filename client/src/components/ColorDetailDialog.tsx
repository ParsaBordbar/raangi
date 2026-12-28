import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, Copy, Trash } from '@phosphor-icons/react';
import type { ColorItem } from '../types';
import { api, ApiError } from '../lib/api';
import { currentUrl, signInPath } from '../lib/auth';
import {
  contrastRatio,
  copyText,
  formatDate,
  hslString,
  readableOn,
  rgbString,
} from '../lib/color';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';
import { DeleteConfirm } from './DeleteConfirm';
import { LikeButton } from './LikeButton';

interface ColorDetailDialogProps {
  color: ColorItem;
  onClose: () => void;
  onChanged: (color: ColorItem) => void;
  onDeleted: (hex: string) => void;
}

function contrastVerdict(ratio: number) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA large';
  return 'Decorative';
}

export function ColorDetailDialog({ color, onClose, onChanged, onDeleted }: ColorDetailDialogProps) {
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [copied, setCopied] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const tone = readableOn(color.hex);
  const isOwner = user?.username === color.createdBy.username;
  const onWhite = contrastRatio(color.hex, '#FFFFFF');
  const onInk = contrastRatio(color.hex, '#101014');

  const handleCopy = async () => {
    try {
      await copyText(color.hex);
      setCopied(true);
      toast(`${color.hex} copied`, 'success');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast('Could not copy. Select the hex code and copy it manually.', 'error');
    }
  };

  const handleLike = async () => {
    if (!user) {
      toast('Sign in to love colors.', 'info');
      navigate(signInPath(currentUrl(location)));
      return;
    }
    setLikeBusy(true);
    try {
      const result = await api.likeColor(color.hex);
      onChanged({ ...color, likes: result.likes, likedByMe: result.liked });
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not update your love. Try again.', 'error');
    } finally {
      setLikeBusy(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.deleteColor(color.hex);
      await refresh();
      toast(`${color.hex} was removed from the public library.`, 'success');
      onDeleted(color.hex);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not remove this color. Try again.', 'error');
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <Modal title={color.name} onClose={onClose} size="lg">
      <div className="cd">
        <div className="cd-swatch" style={{ background: color.hex }}>
          <span className="cd-swatch-hex" style={{ color: tone.text }}>
            {color.hex}
          </span>
          <button
            type="button"
            className="cd-copy"
            onClick={handleCopy}
            style={{ color: tone.chipText, background: tone.chipBg }}
          >
            {copied ? <Check size={16} weight="bold" aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy hex'}
          </button>
        </div>

        {color.description ? (
          <p className="cd-desc">{color.description}</p>
        ) : (
          <p className="cd-desc cd-desc-empty">No notes from the collector yet.</p>
        )}

        {color.tags.length > 0 && (
          <div className="tag-row" aria-label="Tags">
            {color.tags.map((tag) => (
              <span key={tag} className="tag">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <dl className="cd-facts">
          <div>
            <dt>RGB</dt>
            <dd>{rgbString(color.hex)}</dd>
          </div>
          <div>
            <dt>HSL</dt>
            <dd>{hslString(color.hex)}</dd>
          </div>
          <div>
            <dt>On white</dt>
            <dd>
              {onWhite.toFixed(2)}:1 <small>{contrastVerdict(onWhite)}</small>
            </dd>
          </div>
          <div>
            <dt>On ink</dt>
            <dd>
              {onInk.toFixed(2)}:1 <small>{contrastVerdict(onInk)}</small>
            </dd>
          </div>
        </dl>

        {confirmingDelete && (
          <DeleteConfirm
            title={`Remove ${color.name} (${color.hex})?`}
            description="Anyone using it will lose access to this entry. This cannot be undone."
            busy={deleting}
            onCancel={() => setConfirmingDelete(false)}
            onConfirm={handleDelete}
          />
        )}

        <div className="cd-footer">
          <div className="cd-credit">
            <Link to={`/u/${color.createdBy.username}`} className="creator-link" onClick={onClose}>
              Added by {color.createdBy.name}
            </Link>
            <span className="dot-sep" aria-hidden="true">
              ·
            </span>
            <span>{formatDate(color.createdAt)}</span>
          </div>
          <div className="cd-actions">
            {isOwner && (
              <button
                type="button"
                className="btn btn-danger-ghost btn-sm"
                onClick={() => setConfirmingDelete(true)}
                disabled={confirmingDelete || deleting}
              >
                <Trash size={16} aria-hidden="true" />
                Remove
              </button>
            )}
            <LikeButton
              liked={color.likedByMe}
              likes={color.likes}
              onToggle={handleLike}
              busy={likeBusy}
              label={`Love ${color.name}`}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
