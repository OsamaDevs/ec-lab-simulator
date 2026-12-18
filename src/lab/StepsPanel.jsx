import { useState } from 'react';

// Runs of Latin letters, digits and symbols (values, units, names like +15V, I₁, µA/mA) are
// isolated left-to-right inside Arabic text, so the sentence direction never breaks.
const LTR_RUN = /([A-Za-z0-9+\-−µΩ°₀-₉.,/()~=×]+(?:[ ][A-Za-z0-9+\-−µΩ°₀-₉.,/()~=×]+)*)/g;

function Inline({ text }) {
  const parts = text.split(LTR_RUN);
  // sentence punctuation at the end of a run belongs to the Arabic sentence, not the token
  for (let i = 1; i < parts.length; i += 2) {
    const m = parts[i].match(/^(.*?)([.,]+)$/);
    if (m && m[1]) { parts[i] = m[1]; parts[i + 1] = m[2] + (parts[i + 1] ?? ''); }
  }
  return parts.map((p, i) => (i % 2 === 1 ? <bdi key={i} dir="ltr" className="tok">{p}</bdi> : p));
}

// Step text format (display only — the wording itself is the manual's):
//   a line starting with "→ " is one connection, shown on its own row
//   a line starting with "• " is a bullet
//   any other line is a paragraph
export function StepText({ text }) {
  const lines = text.split('\n').filter((l) => l.trim());
  const out = [];
  let conns = [], bullets = [];
  const flush = () => {
    if (conns.length) out.push(<ul key={`c${out.length}`} className="conn-list">{conns}</ul>);
    if (bullets.length) out.push(<ul key={`b${out.length}`} className="bullet-list">{bullets}</ul>);
    conns = []; bullets = [];
  };
  lines.forEach((l, i) => {
    if (l.startsWith('→ ')) { if (bullets.length) flush(); conns.push(<li key={i}><Inline text={l.slice(2)} /></li>); }
    else if (l.startsWith('• ')) { if (conns.length) flush(); bullets.push(<li key={i}><Inline text={l.slice(2)} /></li>); }
    else { flush(); out.push(<p key={i}><Inline text={l} /></p>); }
  });
  flush();
  return <div className="step-text">{out}</div>;
}

export default function StepsPanel({ exp, lang, t, stepIndex, setStepIndex }) {
  const { steps, Schematic } = exp;
  const [tab, setTab] = useState('steps');
  const [open, setOpen] = useState(false); // phone: bottom sheet opened / collapsed
  const step = steps[stepIndex];
  const hints = [];
  if (step.expect) {
    if (step.expect.mains !== undefined) hints.push(step.expect.mains ? t.mainsOn : t.mainsOff);
    for (const [id, st] of Object.entries(step.expect.switches || {})) {
      const name = exp.circuit.modules.find((m) => m.id === id)?.name ?? id;
      hints.push(st === 'closed' ? t.swClosed(name) : t.swOpen(name));
    }
  }
  if (step.need) hints.push(...step.need[lang]);
  return (
    <aside className={`panel ${open ? 'open' : ''}`}>
      {/* phone only (CSS): the handle of the bottom sheet */}
      <button type="button" className="sheet-handle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>{t.sheet}</span>
        <span dir="ltr">{t.step} {stepIndex + 1}/{steps.length} {open ? '▾' : '▴'}</span>
      </button>
      {/* the circuit diagram is always visible above the tabs */}
      <section className="diagram">
        <h3>{t.diagram}</h3>
        <Schematic which={step.circuit} />
        <p className="ref" dir="ltr">{t.manual}: {exp.manualRef}</p>
      </section>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'steps'} className={tab === 'steps' ? 'active' : ''} onClick={() => setTab('steps')}>{t.tabSteps}</button>
        <button role="tab" aria-selected={tab === 'info'} className={tab === 'info' ? 'active' : ''} onClick={() => setTab('info')}>{t.tabInfo}</button>
      </div>

      {tab === 'steps' ? (
        <section className="steps">
          <ol className="step-dots" dir="ltr">
            {steps.map((_, i) => (
              <li key={i}>
                <button className={i === stepIndex ? 'active' : ''} onClick={() => setStepIndex(i)}>{i + 1}</button>
              </li>
            ))}
          </ol>
          <div className="step-card">
            <div className="step-head">{t.step} {stepIndex + 1} {t.of} {steps.length}</div>
            <StepText text={step.text[lang]} />
            {hints.length > 0 && (
              <div className="need">
                <strong>{t.checklist}</strong>
                <ul>{hints.map((h) => <li key={h}><Inline text={h} /></li>)}</ul>
              </div>
            )}
            {(step.readings || step.cases) && <p className="note">{t.readingsNote}</p>}
          </div>
          <div className="step-nav">
            <button className="btn secondary" disabled={stepIndex === 0} onClick={() => setStepIndex(stepIndex - 1)}>{t.prev}</button>
            <button className="btn primary" disabled={stepIndex === steps.length - 1} onClick={() => setStepIndex(stepIndex + 1)}>{t.next}</button>
          </div>
        </section>
      ) : (
        <section className="info">
          <h3>{t.objective}</h3>
          <p><Inline text={exp.objective[lang]} /></p>
          <h3>{t.components}</h3>
          <ul className="bullet-list" dir="ltr">{exp.components.map((c) => <li key={c}>{c}</li>)}</ul>
          <h3>{t.instruments}</h3>
          <ul className="bullet-list" dir="ltr">{exp.instruments.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>
      )}
    </aside>
  );
}
