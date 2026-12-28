import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Restrained entrance stagger for a container's children.
 * Uses gsap.matchMedia so reduced-motion users get no animation at all,
 * and every tween is reverted when the component unmounts.
 */
export function animateEntrance(container: HTMLElement | null, selector = ':scope > *') {
  if (!container || reducedMotion()) return () => {};
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const items = Array.from(container.querySelectorAll<HTMLElement>(selector));
    if (items.length === 0) return;
    const tween = gsap.from(items, {
      opacity: 0,
      y: 14,
      duration: 0.45,
      ease: 'power2.out',
      stagger: 0.045,
      clearProps: 'opacity,transform',
      overwrite: 'auto',
    });
    return () => {
      tween.kill();
      gsap.set(items, { clearProps: 'opacity,transform' });
    };
  });
  return () => mm.revert();
}

/** Short ripple across generator bars when a new palette is generated; no layout animation. */
export function animateShuffle(container: HTMLElement | null) {
  if (!container || reducedMotion()) return () => {};
  const bars = container.querySelectorAll<HTMLElement>('.gen-bar');
  if (bars.length === 0) return () => {};
  const tween = gsap.fromTo(
    bars,
    { y: 8 },
    {
      y: 0,
      duration: 0.36,
      ease: 'power2.out',
      stagger: 0.04,
      clearProps: 'transform',
      overwrite: 'auto',
    }
  );
  return () => {
    tween.kill();
    gsap.set(bars, { clearProps: 'transform' });
  };
}

export function useEntranceMotion<T extends HTMLElement>(selector?: string, dep?: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => animateEntrance(ref.current, selector), [selector, dep]);
  return ref;
}
