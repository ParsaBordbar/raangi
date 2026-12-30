import type { CSSProperties } from 'react';
import { avatarPalette, initials } from '../lib/color';

interface AvatarProps {
  name: string;
  username: string;
  avatar?: string | null;
  className?: string;
}

/** Initial circle, or the account's picture when one is set. */
export function Avatar({ name, username, avatar, className = 'avatar' }: AvatarProps) {
  if (avatar) {
    return <img className={`${className} avatar-photo`} src={avatar} alt="" aria-hidden="true" />;
  }
  const [bg, fg] = avatarPalette(username);
  const style: CSSProperties = { background: bg, color: fg };
  return (
    <span className={className} style={style} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
