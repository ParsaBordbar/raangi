import type { CSSProperties } from 'react';
import { LockSimple, LockSimpleOpen } from '@phosphor-icons/react';
import { readableOn } from '../lib/color';

interface PalettePreviewProps {
  colors: string[];
  height?: number | string;
  radius?: number;
  className?: string;
  label?: string;
  onOpen?: () => void;
}

export function PalettePreview({
  colors,
  height = 220,
  radius = 22,
  className = '',
  label,
  onOpen,
}: PalettePreviewProps) {
  const style = {
    '--strip-height': typeof height === 'number' ? `${height}px` : height,
    '--strip-radius': `${radius}px`,
  } as CSSProperties;
  const bars = (
    <span className="pp-bars">
      {colors.map((hex, index) => {
        const tone = readableOn(hex);
        return (
          <span key={`${hex}-${index}`} className="pp-bar" style={{ background: hex }}>
            <span className="pp-bar-hex" style={{ color: tone.text }}>
              {hex}
            </span>
          </span>
        );
      })}
    </span>
  );

  if (onOpen) {
    return (
      <button
        type="button"
        className={`pp pp-button ${className}`}
        style={style}
        onClick={onOpen}
        aria-label={label ?? `Open palette ${colors.join(', ')}`}
      >
        {bars}
      </button>
    );
  }
  return (
    <div className={`pp ${className}`} style={style} role="img" aria-label={label ?? `Palette: ${colors.join(', ')}`}>
      {bars}
    </div>
  );
}

interface InteractivePaletteProps {
  colors: string[];
  selected: number;
  locked: boolean[];
  onSelect: (index: number) => void;
  onToggleLock: (index: number) => void;
  onCopy: (hex: string) => void;
}

export function InteractivePalette({
  colors,
  selected,
  locked,
  onSelect,
  onToggleLock,
  onCopy,
}: InteractivePaletteProps) {
  return (
    <div
      className="gen-bars"
      style={{ '--bar-count': colors.length } as CSSProperties}
      role="group"
      aria-label="Generated palette colors"
    >
      {colors.map((hex, index) => {
        const tone = readableOn(hex);
        const isLocked = Boolean(locked[index]);
        return (
          <div
            key={index}
            className={`gen-bar${selected === index ? ' is-selected' : ''}`}
            style={{ background: hex }}
          >
            <button
              type="button"
              className="gen-bar-select"
              onClick={() => onSelect(index)}
              aria-label={`Select color ${index + 1}, ${hex}`}
              aria-pressed={selected === index}
            />
            <span className="gen-bar-index" style={{ color: tone.text }} aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <button
              type="button"
              className={`gen-bar-icon gen-bar-lock${isLocked ? ' is-locked' : ''}`}
              onClick={() => onToggleLock(index)}
              aria-label={isLocked ? `Unlock ${hex}` : `Lock ${hex}`}
              aria-pressed={isLocked}
              style={{ color: tone.text, background: tone.chipBg }}
            >
              {isLocked ? (
                <LockSimple size={16} weight="fill" aria-hidden="true" />
              ) : (
                <LockSimpleOpen size={16} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="gen-bar-hex"
              onClick={() => onCopy(hex)}
              aria-label={`Copy ${hex}`}
              style={{ color: tone.chipText, background: tone.chipBg }}
            >
              {hex}
            </button>
          </div>
        );
      })}
    </div>
  );
}
