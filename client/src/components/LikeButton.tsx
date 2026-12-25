import { Heart } from '@phosphor-icons/react';

interface LikeButtonProps {
  liked: boolean;
  likes: number;
  onToggle: () => void;
  busy?: boolean;
  label?: string;
  compact?: boolean;
}

export function LikeButton({ liked, likes, onToggle, busy = false, label, compact = false }: LikeButtonProps) {
  const accessibleLabel = label ?? (liked ? 'Remove your love' : 'Love this');
  return (
    <button
      type="button"
      className={`like-btn${liked ? ' is-liked' : ''}${compact ? ' like-btn-compact' : ''}`}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      disabled={busy}
      aria-pressed={liked}
      aria-label={`${accessibleLabel}. ${likes} ${likes === 1 ? 'love' : 'loves'}.`}
    >
      <Heart size={17} weight={liked ? 'fill' : 'regular'} aria-hidden="true" />
      <span>{likes}</span>
    </button>
  );
}
