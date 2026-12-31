import { ArrowUpRight } from '@phosphor-icons/react';
import { usePageTitle } from '../lib/hooks';

export function CreditsPage() {
  usePageTitle('Contributions Raangi used — Raangi');

  return (
    <>
      <section className="page-head">
        <div className="shell">
          <div className="page-head-split rise">
            <h1 className="page-title">
              Contributions Raangi <span className="title-accent">used</span>
            </h1>
            <div className="page-lead-wrap">
              <p className="page-lead" lang="fa" dir="rtl">
                رنگی بر پایهٔ تلاش‌ها و آثار جامعهٔ متن‌باز شکل گرفته است. این‌جا می‌خواهیم به دو
                مشارکت ارزشمند، به‌طور ویژه ادای احترام کنیم.
              </p>
              <p className="page-lead">
                Raangi is built on the efforts and work of the open-source community. Here, we
                want to pay special tribute to two valuable contributions.
              </p>
              <div className="page-head-actions">
                <a
                  className="btn btn-ghost"
                  href="https://github.com/ParsaBordbar/raangi"
                  target="_blank"
                  rel="noreferrer"
                >
                  Raangi on GitHub
                  <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="credits-section">
        <div className="shell">
          <ol className="specimens">
            {/* Vazirmatn — the typeface's own face is its logo. */}
            <li className="specimen">
              <div className="specimen-mark">
                <p className="specimen-role">
                  Persian typeface <span lang="fa">فونت فارسی</span>
                </p>
                <p className="specimen-wordmark specimen-wordmark-vazir">Vazirmatn</p>
                <p className="specimen-wordmark-fa" lang="fa" dir="rtl">
                  وزیرمتن
                </p>
              </div>
              <div className="specimen-info">
                <p className="specimen-desc" lang="fa" dir="rtl">
                  تمام واژه‌های فارسی در این وب‌سایت با فونت وزیرمتن نمایش داده می‌شوند؛ فونتی
                  ساده، خوش‌خوان و طراحی‌شده برای زبان‌های فارسی و عربی که نخستین نسخهٔ آن در
                  سال ۲۰۱۵ با نام Vazir منتشر شد.
                </p>
                <p className="specimen-desc">
                  Every Persian word on this website is set in Vazirmatn — a simple, legible
                  typeface designed for Persian and Arabic, whose first version was released in
                  2015 as Vazir.
                </p>
                <p className="specimen-desc" lang="fa" dir="rtl">
                  نامی که در بالا می‌بینید، خودش با همین فونت نوشته شده است. نشانگر را روی آن
                  ببرید تا گسترهٔ وزن‌های مختلف این فونت را ببینید.
                </p>
                <p className="specimen-desc">
                  The name you see above is written in the font itself. Rest your cursor on it to
                  see its full range of weights.
                </p>
                <p className="specimen-meta" lang="fa" dir="rtl">
                  صابر رستیکردار
                </p>
                <p className="specimen-meta">Saber Rastikerdar</p>
                <p className="specimen-meta">SIL Open Font License 1.1</p>
                <div className="specimen-links">
                  <a
                    className="btn btn-ghost"
                    href="https://github.com/rastikerdar/vazirmatn"
                    target="_blank"
                    rel="noreferrer"
                  >
                    GitHub
                    <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                  </a>
                  <a
                    className="btn btn-ghost"
                    href="https://rastikerdar.github.io/vazirmatn/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Website
                    <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </li>

            {/* Naardoon — Eranshahr's open library of Persian visual elements; ناردون, "where pomegranate seeds gather". */}
            <li className="specimen">
              <div className="specimen-mark">
                <p className="specimen-role">
                  Motif patterns <span lang="fa">نقش‌مایه‌های تزئینی</span>
                </p>
                <img
                  className="specimen-icon"
                  src="/eranshahr/Eranshahr+NaarDoon.webp"
                  alt="ناردون"
                  width="265"
                  height="263"
                />
                <p className="specimen-wordmark specimen-wordmark-naardoon">Naardoon</p>
              </div>
              <div className="specimen-info">
                <p className="specimen-desc" lang="fa" dir="rtl">
                  بخشی از نقش‌مایه‌های ساسانی که در این وب‌سایت می‌بینید، از ناردون برگرفته
                  شده‌اند؛ کتابخانهٔ آزاد عناصر بصری ایرانی از ایرانشهر.
                </p>
                <p className="specimen-desc">
                  Some of the Sasanian motifs you see on this site are borrowed from Naardoon —
                  Eranshahr&rsquo;s open library of Iranian visual elements.
                </p>
                <p className="specimen-desc" lang="fa" dir="rtl">
                  در رنگی، از الگوهای این مجموعه استفاده کرده‌ایم و باقی هویت بصری پروژه را
                  مستقل از آن شکل داده‌ایم.
                </p>
                <p className="specimen-desc">
                  In Raangi, we used the patterns from this collection; the rest of the
                  project&rsquo;s visual identity stands on its own.
                </p>
                <p className="specimen-meta">eranshahr.com/projects/naardoon</p>
                <div className="specimen-links">
                  <a
                    className="btn btn-ghost"
                    href="https://www.eranshahr.com/projects/naardoon"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Visit Naardoon
                    <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                  </a>
                  <a
                    className="btn btn-ghost"
                    href="https://library.eranshahr.com"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Eranshahr library
                    <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </li>
          </ol>
        </div>
      </section>
    </>
  );
}
