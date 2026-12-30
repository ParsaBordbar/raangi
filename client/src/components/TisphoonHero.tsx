import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight } from '@phosphor-icons/react';
import './TisphoonHero.css';

export function TisphoonHero() {
  const scene = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = scene.current;
    if (!element) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let target = 0;
    let current = 0;
    let frame = 0;
    let running = false;

    function measure() {
      if (!element) return;
      target = Math.min(element.offsetHeight, Math.max(0, -element.getBoundingClientRect().top));
      if (!running) {
        running = true;
        frame = requestAnimationFrame(tick);
      }
    }

    // Damped follow: each frame closes 12% of the gap, so layers glide
    // to their scroll position instead of snapping to it.
    function tick() {
      if (!element) return;
      current += (target - current) * 0.12;
      if (Math.abs(target - current) < 0.1) current = target;
      const progress = element.offsetHeight > 0 ? current / element.offsetHeight : 0;
      element.style.setProperty('--travel', current.toFixed(2) + 'px');
      element.style.setProperty('--p', Math.min(1, progress).toFixed(4));
      if (current !== target) frame = requestAnimationFrame(tick);
      else running = false;
    }

    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <section className="tisphoon" ref={scene} aria-labelledby="tisphoon-title">
      <div className="tis-sun" aria-hidden="true" />
      <svg className="tis-city" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <pattern id="tis-arcade" width="21" height="31" patternUnits="userSpaceOnUse">
            <path fill="#a63643" d="M4 29V17Q4 10 10 7Q17 10 17 17V29Z"/>
          </pattern>
        </defs>
        <path className="tis-ridge" fill="#4aa9ad" d="m0 112 83-23 51 9 88-27 56 13 89-28 74 9 59-18 83 21 54-7 80 20 85-24 88 17 75-14 145 33 90-18v165H0Z"/>
        <g fill="#d7a23f">
          <path d="M0 133h83v-13h34v11h70v-20h36v14h91v-16h55v14h99v-24h22V88q11-18 22 0v11h19v26h91v-16h62v19h516v112H0Z"/>
          <path fill="#f3d380" d="M719 183V78l84-5v-9l71-4 30 12v105h-70v-44q0-34-18-48-20 14-20 49v50Z"/>
          <path fill="#9c5a3c" d="m874 60 30 12v105h-30Z"/>
          <path fill="url(#tis-arcade)" d="M727 81h62v87h-62Zm112-12h29v101h-29Z"/>
        </g>
        <path fill="#8d3348" d="M0 160q120-33 277-12t288 0q130-21 272-6t363-14v112H0Z"/>
        <path className="tis-river" fill="#59c7bd" d="M0 171q202-26 428-8t388-9q-140 38-351 26T0 201Z"/>
        <path fill="#2b1733" d="M0 201q170-39 358-6t372-4q204-37 470-26v75H0Z"/>
      </svg>
      {/* The royal hunt at Tisphoon — scene by Zarei, via library.eranshahr.com. */}
      <div className="tis-hunt" aria-hidden="true" />
      <div className="tis-dusk" aria-hidden="true" />
      <div className="tis-copy shell">
        <p className="tis-location">Tisphoon <span aria-hidden="true">/</span> The royal hunt</p>
        <h1 id="tisphoon-title">Find your<br/>favorite <i>Raang.</i></h1>
        <p className="tis-sub">
          The open library of Persian colors — lajvard, firouzeh, zaaferani — named in the
          language that named them.
        </p>
        <div className="tis-links">
          <Link to="/palettes">Explore palettes <ArrowUpRight aria-hidden="true" /></Link>
          <Link to="/colors">Browse colors</Link>
        </div>
      </div>
      <div className="tis-foot shell">
        <a href="#home-generator"><ArrowDown aria-hidden="true" /> Scroll to mix a palette</a>
        <span className="tis-swatches" aria-hidden="true" />
      </div>
    </section>
  );
}
