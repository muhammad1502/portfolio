import { useEffect, useRef, useState } from 'react';
import { sections } from '../lib/sections';
import { useActiveSection } from '../lib/useActiveSection';

/**
 * Phones only (site.css): a slim sticky strip of section chips under the
 * global nav, like the "local nav" on Apple's product pages. The current
 * section's chip is filled and kept in view as you scroll. One pill glides
 * from chip to chip; until it is placed, the current chip fills itself.
 */
export function SectionChips() {
  const active = useActiveSection();
  const trackRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useEffect(() => {
    const place = () => {
      const label = active ? trackRef.current?.querySelector<HTMLElement>(`a[href="#${active}"] span`) : null;
      setPill(label && label.offsetParent ? { x: label.offsetLeft, y: label.offsetTop, w: label.offsetWidth, h: label.offsetHeight } : null);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [active]);

  // Keep the active chip visible by scrolling the strip itself (never the page).
  useEffect(() => {
    const track = trackRef.current;
    const chip = active ? track?.querySelector<HTMLElement>(`a[href="#${active}"]`) : null;
    if (!track || !chip || track.offsetParent === null) return;
    const left = chip.offsetLeft - (track.clientWidth - chip.offsetWidth) / 2;
    track.scrollTo({ left, behavior: 'smooth' });
  }, [active]);

  return (
    <nav className="section-chips" aria-label="Sections">
      <div className="section-chips-track" ref={trackRef} data-glide={pill ? '' : undefined}>
        <span
          className="section-chips-pill"
          aria-hidden="true"
          style={pill ? { transform: `translate(${pill.x}px, ${pill.y}px)`, width: pill.w, height: pill.h } : { opacity: 0 }}
        />
        {sections.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={`section-chip${active === s.id ? ' is-current' : ''}`}
            aria-current={active === s.id ? 'location' : undefined}
          >
            <span>{s.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
