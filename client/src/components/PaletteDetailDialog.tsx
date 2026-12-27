import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Copy, LinkSimple, Trash } from '@phosphor-icons/react';
import type { PaletteItem } from '../types';
import { api, ApiError } from '../lib/api';
import { currentUrl, signInPath } from '../lib/auth';
import { copyText, formatDate } from '../lib/color';
import { paletteParam } from '../lib/generator';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Modal } from './Modal';
import { DeleteConfirm } from './DeleteConfirm';
import { PalettePreview } from './PaletteBars';
import { LikeButton } from './LikeButton';

interface PaletteDetailDialogProps {
  palette: PaletteItem;
  onClose: () => void;
  onChanged: (palette: PaletteItem) => void;
  onDeleted: (id: number) => void;
}

export function PaletteDetailDialog({ palette, onClose, onChanged, onDeleted }: PaletteDetailDialogProps) {
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [likeBusy, setLikeBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = user?.username === palette.createdBy.username;

  const handleLike = async () => {
    if (!user) {
      toast('Sign in to love palettes.', 'info');
      navigate(signInPath(currentUrl(location)));
      return;
    }
    setLikeBusy(true);
    try {
      const result = await api.likePalette(palette.id);
      onChanged({ ...palette, likes: result.likes, likedByMe: result.liked });
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not update your love. Try again.', 'error');
    } finally {
      setLikeBusy(false);
    }
  };

  const handleCopyHexes = async () => {
    try {
      await copyText(palette.colors.join(', '));
      toast('Hex codes copied', 'success');
    } catch {
      toast('Could not copy. Try again.', 'error');
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/generator?p=${paletteParam(palette.colors)}`;
    try {
      await copyText(url);
      toast('Shareable link copied', 'success');
    } catch {
      toast('Could not copy the link. Try again.', 'error');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.deletePalette(palette.id);
      await refresh();
      toast('Palette removed.', 'success');
      onDeleted(palette.id);
    } catch (error) {
      toast(error instanceof ApiError ? error.message : 'Could not remove this palette. Try again.', 'error');
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <Modal title={palette.name} onClose={onClose} size="lg">
      <div className="pd">
        <PalettePreview colors={palette.colors} height={252} radius={22} label={`${palette.name} palette`} />

        {palette.description ? (
          <p className="pd-desc">{palette.description}</p>
        ) : (
          <p className="pd-desc pd-desc-empty">No description for this palette yet.</p>
        )}

        {palette.tags.length > 0 && (
          <div className="tag-row" aria-label="Tags">
            {palette.tags.map((tag) => (
              <span key={tag} className="tag">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="pd-meta">
          <span>
            by{' '}
            <Link to={`/u/${palette.createdBy.username}`} className="creator-link" onClick={onClose}>
              {palette.createdBy.name}
            </Link>
          </span>
          <span className="dot-sep" aria-hidden="true">
            ·
          </span>
          <span>{formatDate(palette.createdAt)}</span>
        </div>

        <div className="pd-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onClose();
              navigate(`/generator?p=${paletteParam(palette.colors)}`);
            }}
          >
            Open in generator
            <span className="btn-chip" aria-hidden="true">
              <ArrowUpRight size={15} weight="bold" />
            </span>
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleCopyHexes}>
            <Copy size={16} aria-hidden="true" />
            Copy hex codes
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleShare}>
            <LinkSimple size={16} aria-hidden="true" />
            Share link
          </button>
        </div>

        {confirmingDelete && (
          <DeleteConfirm
            title={`Remove “${palette.name}”?`}
            description="It will disappear from your profile and the public palette wall. This cannot be undone."
            confirmLabel="Yes, remove palette"
            busy={deleting}
            onCancel={() => setConfirmingDelete(false)}
            onConfirm={handleDelete}
          />
        )}

        <div className="pd-footer">
          <LikeButton
            liked={palette.likedByMe}
            likes={palette.likes}
            onToggle={handleLike}
            busy={likeBusy}
            label={`Love ${palette.name}`}
          />
          {isOwner && (
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={() => setConfirmingDelete(true)}
              disabled={confirmingDelete || deleting}
            >
              <Trash size={16} aria-hidden="true" />
              Remove palette
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
