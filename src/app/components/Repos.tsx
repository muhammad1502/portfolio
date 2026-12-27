import { ArrowUpRight } from 'lucide-react';
import { repoGroups } from './resume-data';

/** Every public repository, as plain lists: own work first, then university coursework. */
export function Repos() {
  return (
    <section id="github" className="section" aria-labelledby="github-title">
      <div className="viewport-content">
        <h2 id="github-title" className="section-headline" data-settle="">
          GitHub
        </h2>
        {repoGroups.map((g) => (
          <div className="repo-group" key={g.id}>
            <h3 id={`repos-${g.id}`} className="card-title repo-group-title">
              {g.label}
            </h3>
            <ul className="card cert-list" data-settle="" aria-labelledby={`repos-${g.id}`}>
              {g.repos.map((r) => (
                <li className="cert-row" key={r.slug}>
                  <div>
                    <a
                      className="cert-name repo-name"
                      href={`https://github.com/muhammad1502/${r.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {r.name}
                      <ArrowUpRight size={17} strokeWidth={2} aria-hidden="true" />
                      <span className="visually-hidden">, opens in a new tab</span>
                    </a>
                    <p className="repo-description">{r.description}</p>
                    <p className="cert-meta">{r.tech}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
