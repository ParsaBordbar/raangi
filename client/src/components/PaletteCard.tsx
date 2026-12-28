import { Link } from 'react-router-dom';
import { ArrowUpRight } from '@phosphor-icons/react';
import type { PaletteItem } from '../types';
import { PalettePreview } from './PaletteBars';
import { LikeButton } from './LikeButton';

interface PaletteCardProps {
  palette: PaletteItem;
  onOpen: () => void;
  onLike: () => void;
  likeBusy?: boolean;
  height?: number | string;
  featured?: boolean;
  selected?: boolean;
}

export function PaletteCard({
  palette,
  onOpen,
  onLike,
  likeBusy = false,
  height = 216,
  featured = false,
  selected = false,
}: PaletteCardProps) {
  return (
    <article className={`palette-card${featured ? ' is-featured' : ''}${selected ? ' is-selected' : ''}`}>
      <div className="palette-card-visual">
        <PalettePreview
          colors={palette.colors}
          height={height}
          radius={24}
          onOpen={onOpen}
          label={`Open ${palette.name} palette`}
        />
        <span className="palette-arrow" aria-hidden="true">
          <ArrowUpRight size={18} weight="bold" />
        </span>
      </div>
      <div className="palette-card-info">
        <div className="palette-card-text">
          <button type="button" className="palette-card-name" onClick={onOpen}>
            {palette.name}
          </button>
          <p className="palette-card-by">
            by{' '}
            <Link to={`/u/${palette.createdBy.username}`} className="creator-link">
              {palette.createdBy.name}
            </Link>
          </p>
        </div>
        <LikeButton
          liked={palette.likedByMe}
          likes={palette.likes}
          onToggle={onLike}
          busy={likeBusy}
          label={`Love ${palette.name}`}
        />
      </div>
    </article>
  );
}
