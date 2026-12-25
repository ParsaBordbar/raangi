import { Link } from 'react-router-dom';
import { Copy } from '@phosphor-icons/react';
import type { ColorItem } from '../types';
import { copyText } from '../lib/color';
import { useToast } from '../context/ToastContext';
import { LikeButton } from './LikeButton';

interface ColorCardProps {
  color: ColorItem;
  onOpen: () => void;
  onLike: () => void;
  likeBusy?: boolean;
}

export function ColorCard({ color, onOpen, onLike, likeBusy = false }: ColorCardProps) {
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await copyText(color.hex);
      toast(`${color.hex} copied`, 'success');
    } catch {
      toast('Could not copy. Select the hex code and copy it manually.', 'error');
    }
  };

  return (
    <article className="color-card">
      <div className="color-card-swatch" style={{ background: color.hex }}>
        <button
          type="button"
          className="color-card-hit"
          onClick={onOpen}
          aria-label={`View ${color.name}, ${color.hex}`}
        />
        <button
          type="button"
          className="swatch-action"
          onClick={handleCopy}
          aria-label={`Copy ${color.hex}`}
          title={`Copy ${color.hex}`}
        >
          <Copy size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <div className="color-card-body">
        <div className="color-card-heading">
          <button type="button" className="color-card-name" onClick={onOpen}>
            {color.name}
          </button>
          <span className="color-card-hex">{color.hex}</span>
        </div>
        <div className="color-card-meta">
          <Link to={`/u/${color.createdBy.username}`} className="creator-link">
            {color.createdBy.name}
          </Link>
          <LikeButton
            liked={color.likedByMe}
            likes={color.likes}
            onToggle={onLike}
            busy={likeBusy}
            compact
            label={`Love ${color.name}`}
          />
        </div>
      </div>
    </article>
  );
}
