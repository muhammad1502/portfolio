import type { Flow as FlowData } from './resume-data';

/**
 * A write-up's steps as numbered cards joined by connectors. It is a real
 * ordered list, so screen readers announce "list, N items" and each position;
 * the visible numbers are decoration on top of that.
 */
export function Flow({ flow }: { flow: FlowData }) {
  // Wide screens lay the steps out in rows; the column count keeps rows full
  // where it can (4 steps in one row, 5 or 6 as rows of three).
  const columns = flow.steps.length <= 4 ? flow.steps.length : 3;
  return (
    <section className="modal-section">
      <h3 className="modal-section-title">{flow.title}</h3>
      <ol className="flow" aria-label={flow.title} data-columns={columns}>
        {flow.steps.map((step, i) => (
          <li className="flow-step" key={step}>
            <span className="flow-number" aria-hidden="true">
              {i + 1}
            </span>
            <span className="flow-text">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
