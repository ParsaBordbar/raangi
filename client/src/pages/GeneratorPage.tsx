import { Keyboard, LockSimple, ShareNetwork } from '@phosphor-icons/react';
import { PaletteGenerator } from '../components/PaletteGenerator';
import { Reveal } from '../components/Reveal';
import { usePageTitle } from '../lib/hooks';

const TIPS = [
  {
    number: '01',
    title: 'Shuffle',
    body: 'Press the spacebar or hit Generate for a fresh set of five colors.',
    icon: Keyboard,
  },
  {
    number: '02',
    title: 'Lock',
    body: 'Found a shade that sings? Lock it and shuffle the rest around it.',
    icon: LockSimple,
  },
  {
    number: '03',
    title: 'Share',
    body: 'Copy any hex, send the link, or save the palette to your public profile.',
    icon: ShareNetwork,
  },
];

export function GeneratorPage() {
  usePageTitle('Palette Generator — Perisan Colors');

  return (
    <div className="generator-page">
      <section className="generator-page-head">
        <div className="shell">
          <div className="page-head-split rise">
            <h1 className="page-title display">
              Five colors,
              <br />
              zero blank canvas.
            </h1>
            <p className="page-lead">
              Shuffle with the spacebar, lock what works, and copy a hex code. No account needed to play —
              sign in only when you want to save a palette.
            </p>
          </div>
          <div className="generator-stage rise delay-1">
            <PaletteGenerator studio />
          </div>
        </div>
      </section>

      <section className="section generator-tips" aria-label="How the generator works">
        <div className="shell">
          <div className="tips-grid">
            {TIPS.map((tip, index) => {
              const Icon = tip.icon;
              return (
                <Reveal key={tip.number} className="tip" delay={index * 80}>
                  <div className="tip-top">
                    <span className="tip-icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <span className="tip-number">{tip.number}</span>
                  </div>
                  <h2 className="tip-title display">{tip.title}</h2>
                  <p>{tip.body}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
