import { ArrowUpRight, Envelope } from '@phosphor-icons/react';
import { usePageTitle } from '../lib/hooks';

export function ContactPage() {
  usePageTitle('Contact us — Raangi');

  return (
    <section className="page-head">
      <div className="shell">
        <div className="page-head-split rise">
          <h1 className="page-title">
            Contact <span className="title-accent">us.</span>
          </h1>
          <div className="page-lead-wrap">
            <p className="page-lead" lang="fa" dir="rtl">
              رنگی جا افتاده؟ ایده‌ای دارید؟ یا فقط دوست دارید چیزی به ما بگویید؟ برایمان
              بنویسید، با خوشحالی می‌خوانیم.
            </p>
            <p className="page-lead">
              A color missing? Have an idea? Or just feel like telling us something? Write to
              us — we&rsquo;ll gladly read it.
            </p>
            <div className="page-head-actions">
              <a className="btn btn-primary btn-lg" href="mailto:parsab71@gmail.com">
                <Envelope size={18} weight="bold" aria-hidden="true" />
                parsab71@gmail.com
                <span className="btn-chip" aria-hidden="true">
                  <ArrowUpRight size={15} weight="bold" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
