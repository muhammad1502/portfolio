import { BookOpen } from 'lucide-react';
import { strengths } from './resume-data';
import type { ResumeEntry } from './resume-data';
import { renderMetrics } from '../lib/metrics';

/** The two things to remember, straight after the hero. Each card opens the work that backs it up. */
export function Strengths({ onOpen }: { onOpen: (entry: ResumeEntry) => void }) {
  return (
    <section id="strengths" className="section" aria-labelledby="strengths-title">
      <div className="viewport-content">
        <h2 id="strengths-title" className="section-headline" data-settle="">
          What I bring
        </h2>
        <div className="card-grid">
          {strengths.map((s) => (
            <article className="card project-card" key={s.id} data-settle="" aria-labelledby={`${s.id}-title`}>
              <p className="tile-eyebrow">{s.kind}</p>
              <h3 id={`${s.id}-title`} className="card-title">
                {s.title}
              </h3>
              <p className="tile-description">{renderMetrics(s.text)}</p>
              <div className="button-group">
                <button type="button" className="button" aria-haspopup="dialog" onClick={() => onOpen(s.proof)}>
                  <BookOpen size={17} strokeWidth={2} aria-hidden="true" />
                  See the proof
                  <span className="visually-hidden">: {s.title}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
