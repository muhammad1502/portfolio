import { BookOpen } from 'lucide-react';
import { featured } from './resume-data';
import type { ResumeEntry } from './resume-data';
import { CountUp } from './CountUp';

/** The strongest piece of work, shown straight after About, with its numbers up front. */
export function Featured({ onOpen }: { onOpen: (entry: ResumeEntry) => void }) {
  const f = featured;
  return (
    <section id="featured" className="section" aria-labelledby="featured-title">
      <div className="viewport-content">
        <h2 id="featured-title" className="section-headline" data-settle="">
          Featured
        </h2>
        <article className="card featured-card" data-settle="" aria-labelledby={`${f.id}-title`}>
          <p className="tile-eyebrow">{f.kind}</p>
          <h3 id={`${f.id}-title`} className="card-title">
            {f.title}
          </h3>
          <p className="tile-description">{f.line}</p>
          <dl className="stats" data-count={f.stats.length}>
            {f.stats.map((s) => (
              <div className="stat" key={s.label}>
                <dt className="stat-label">{s.label}</dt>
                <dd>
                  <CountUp value={s.value} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="featured-guardrails">{f.guardrails}</p>
          <div className="button-group">
            <button type="button" className="button" aria-haspopup="dialog" onClick={() => onOpen(f.writeup)}>
              <BookOpen size={17} strokeWidth={2} aria-hidden="true" />
              Read write-up
              <span className="visually-hidden">: {f.title}</span>
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
