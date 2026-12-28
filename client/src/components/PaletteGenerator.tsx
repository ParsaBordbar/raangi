import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowsClockwise,
  BookmarkSimple,
  Copy,
  Keyboard,
  Palette,
  ShareNetwork,
} from '@phosphor-icons/react';
import {
  GEN_MODES,
  generatePalette,
  paletteParam,
  parsePaletteParam,
  type GenMode,
} from '../lib/generator';
import { copyText } from '../lib/color';
import { animateShuffle } from '../lib/motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { InteractivePalette } from './PaletteBars';
import { SavePaletteDialog } from './SavePaletteDialog';

interface PaletteGeneratorProps {
  /** Studio mode lives on /generator: enables the spacebar shortcut and larger presentation. */
  studio?: boolean;
}

const DEFAULT_COUNT = 5;

function freshColors(count = DEFAULT_COUNT) {
  return generatePalette(
    'balanced',
    Array.from({ length: count }, () => '#808080'),
    Array.from({ length: count }, () => false)
  );
}

export function PaletteGenerator({ studio = false }: PaletteGeneratorProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const initial = useMemo(() => parsePaletteParam(searchParams.get('p')) ?? freshColors(), []);
  const [colors, setColors] = useState<string[]>(initial);
  const [locked, setLocked] = useState<boolean[]>(() => initial.map(() => false));
  const [mode, setMode] = useState<GenMode>('balanced');
  const [saveOpen, setSaveOpen] = useState(false);
  const saveIntentHandled = useRef(false);
  const rootRef = useRef<HTMLElement>(null);
  const shuffleCleanup = useRef<(() => void) | null>(null);

  useEffect(() => () => shuffleCleanup.current?.(), []);

  // Keep the URL shareable as the palette changes.
  useEffect(() => {
    const encoded = paletteParam(colors);
    if (searchParams.get('p') === encoded) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('p', encoded);
        return next;
      },
      { replace: true }
    );
  }, [colors, searchParams, setSearchParams]);

  // Coming back from sign-in with "save=1" reopens the share dialog automatically.
  useEffect(() => {
    if (saveIntentHandled.current || authLoading) return;
    if (searchParams.get('save') !== '1') return;
    saveIntentHandled.current = true;
    if (user) setSaveOpen(true);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('save');
        return next;
      },
      { replace: true }
    );
  }, [authLoading, searchParams, setSearchParams, user]);

  const regenerate = useCallback(
    (nextMode: GenMode = mode) => {
      if (locked.length > 0 && locked.every(Boolean)) {
        toast('Every color is locked. Unlock one to shuffle.', 'info');
        return;
      }
      setColors((current) => generatePalette(nextMode, current, locked));
      shuffleCleanup.current?.();
      shuffleCleanup.current = animateShuffle(rootRef.current);
    },
    [locked, mode, toast]
  );

  // Spacebar shuffles on the studio page, except while typing or inside a dialog.
  useEffect(() => {
    if (!studio) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' && event.key !== ' ') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.closest('input, textarea, select, [contenteditable="true"]') || target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('dialog[open], .mobile-menu')) return;
      event.preventDefault();
      regenerate();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [regenerate, studio]);

  const handleModeChange = (nextMode: GenMode) => {
    setMode(nextMode);
    if (locked.length > 0 && locked.every(Boolean)) {
      toast('Every color is locked. Unlock one to shuffle.', 'info');
      return;
    }
    setColors((current) => generatePalette(nextMode, current, locked));
    shuffleCleanup.current?.();
    shuffleCleanup.current = animateShuffle(rootRef.current);
  };

  const toggleLock = (index: number) => {
    setLocked((current) => current.map((value, i) => (i === index ? !value : value)));
  };

  const handleCopy = async (hex: string) => {
    try {
      await copyText(hex);
      toast(`${hex} copied`, 'success');
    } catch {
      toast('Could not copy. Try again.', 'error');
    }
  };

  const handleCopyAll = async () => {
    try {
      await copyText(colors.join(', '));
      toast(`${colors.length} hex codes copied`, 'success');
    } catch {
      toast('Could not copy. Try again.', 'error');
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}${location.pathname}?p=${paletteParam(colors)}`;
    try {
      await copyText(url);
      toast('Shareable link copied', 'success');
    } catch {
      toast('Could not copy the link. Try again.', 'error');
    }
  };

  const handleSaveClick = () => {
    if (user) {
      setSaveOpen(true);
      return;
    }
    toast('Sign in to save a palette to your profile.', 'info');
    const next = `${location.pathname}?p=${paletteParam(colors)}&save=1`;
    navigate(`/auth?mode=signin&next=${encodeURIComponent(next)}`);
  };

  const handleSaved = () => {
    setSaveOpen(false);
  };

  return (
    <section
      ref={rootRef}
      className={`generator-card${studio ? ' is-studio' : ''}`}
      aria-label="Palette generator"
    >
      <div className="generator-inner">
        <div className="generator-top">
          <div className="generator-title">
            <span className="generator-title-icon" aria-hidden="true">
              <Palette size={17} weight="bold" />
            </span>
            <span>Palette generator</span>
          </div>

          <div className="generator-modes" role="group" aria-label="Palette vibe">
            {GEN_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`mode-chip${mode === item.id ? ' is-active' : ''}`}
                aria-pressed={mode === item.id}
                onClick={() => handleModeChange(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="generator-count">{colors.length} colors</span>
        </div>

        <InteractivePalette
          colors={colors}
          locked={locked}
          onToggleLock={toggleLock}
          onCopy={handleCopy}
        />

        <div className="generator-bottom">
          <p className="generator-hint">
            {studio ? <Keyboard size={17} aria-hidden="true" /> : null}
            <span>
              <span className={studio ? 'hint-shuffle' : undefined}>
                {studio ? 'Press spacebar to shuffle' : 'Tap a hex code to copy it'}
              </span>
              <span className="hint-dot" aria-hidden="true">
                ·
              </span>
              Lock colors to keep them
            </span>
          </p>
          <div className="generator-actions">
            <button type="button" className="btn btn-primary gen-btn" onClick={() => regenerate()}>
              <ArrowsClockwise size={17} weight="bold" aria-hidden="true" />
              Generate
            </button>
            <button type="button" className="btn btn-ghost gen-btn gen-btn-quiet" onClick={handleCopyAll}>
              <Copy size={17} aria-hidden="true" />
              <span className="gen-btn-label">Copy all</span>
            </button>
            <button type="button" className="btn btn-ghost gen-btn gen-btn-quiet" onClick={handleShare}>
              <ShareNetwork size={17} aria-hidden="true" />
              <span className="gen-btn-label">Share</span>
            </button>
            <button type="button" className="btn btn-dark gen-btn" onClick={handleSaveClick}>
              <BookmarkSimple size={17} weight="bold" aria-hidden="true" />
              Save palette
            </button>
          </div>
        </div>
      </div>

      {saveOpen && (
        <SavePaletteDialog colors={colors} onClose={() => setSaveOpen(false)} onSaved={handleSaved} />
      )}
    </section>
  );
}
