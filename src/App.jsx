import { useEffect, useState } from 'react';
import { STRINGS } from './i18n.js';
import { EXPERIMENTS } from './experiments/index.js';
import LabBench from './lab/LabBench.jsx';
import StepsPanel from './lab/StepsPanel.jsx';

// Hash routing (#/exp/1) keeps the site fully static for Cloudflare Pages.
function useRoute() {
  const read = () => {
    const m = window.location.hash.match(/^#\/exp\/(\d+)/);
    return m ? +m[1] : null;
  };
  const [id, setId] = useState(read);
  useEffect(() => {
    const on = () => setId(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return id;
}

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'ar');
  const t = STRINGS[lang];
  const expId = useRoute();
  const entry = EXPERIMENTS.find((e) => e.id === expId);
  // the step number belongs to one experiment: opening another one starts at step 1 in the same render
  // (a later reset would first render the new experiment with a step it may not have)
  const [stepAt, setStepAt] = useState({ exp: null, i: 0 });
  // An experiment may be split into separate parts (exp.parts, e.g. Exp 8: 8a unloaded / 8b loaded).
  // The chosen part has its own steps and circuit; switching parts starts at its step 1 on a clean bench.
  const [partAt, setPartAt] = useState({ exp: null, key: null });
  const parts = entry?.data?.parts;
  const part = parts ? (parts.find((p) => partAt.exp === expId && p.key === partAt.key) ?? parts[0]) : null;
  const view = part ? { ...entry.data, steps: part.steps, circuit: part.circuit, jumpPicks: part.jumpPicks, startValues: partAt.values } : entry?.data;
  // a pick that belongs to another part (e.g. R3 chosen in 8a) opens that part with the value set,
  // at the first step that uses that value
  const jumpTo = (key, values) => {
    const target = parts.find((p) => p.key === key);
    const i = Math.max(0, target.steps.findIndex((s) => Object.entries(values).every(([k, v]) => s.expect?.values?.[k] === v)));
    setPartAt({ exp: expId, key, values });
    setStepAt({ exp: `${expId}:${key}`, i });
  };
  const stepIndex = stepAt.exp === `${expId}:${part?.key ?? ''}` ? stepAt.i : 0;
  const setStepIndex = (i) => setStepAt({ exp: `${expId}:${part?.key ?? ''}`, i });

  // a newly opened experiment (or the home page) starts at the top of the page
  useEffect(() => { window.scrollTo(0, 0); }, [expId]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('lang', lang);
  }, [lang]);

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1><a href="#/">{t.appTitle}</a></h1>
          {!entry && <p className="sub">{t.subtitle}</p>}
        </div>
        <button className="btn lang" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{t.switchLang}</button>
      </header>

      {!entry && (
        <main className="home">
          <h2>{t.experiments}</h2>
          <div className="cards">
            {EXPERIMENTS.map((e) => (
              e.data ? (
                <a key={e.id} className="card" href={`#/exp/${e.id}`}>
                  <span className="num">{e.id}</span>
                  <span className="title">{e.title[lang]}</span>
                </a>
              ) : (
                <div key={e.id} className="card disabled">
                  <span className="num">{e.id}</span>
                  <span className="title">{e.title[lang]}</span>
                  <span className="soon">{t.comingSoon}</span>
                </div>
              )
            ))}
          </div>
        </main>
      )}

      {entry?.data && (
        <main className="exp">
          <div className="exp-head">
            <a className="back" href="#/">{t.back}</a>
            <h2>{t.exp} {entry.id}: <span dir="ltr">{entry.data.title[lang]}</span></h2>
            {parts && (
              <div className="part-pick" role="tablist" aria-label={t.part}>
                <span className="part-label">{t.part}</span>
                {parts.map((p) => (
                  <button key={p.key} type="button" role="tab" aria-selected={p.key === part.key}
                    className={`btn ${p.key === part.key ? 'primary' : 'secondary'}`}
                    onClick={() => setPartAt({ exp: expId, key: p.key })}>{p.title[lang]}</button>
                ))}
              </div>
            )}
          </div>
          <div className="exp-body">
            <LabBench key={`bench-${entry.id}-${part?.key ?? ''}`} exp={view} stepIndex={stepIndex} t={t} lang={lang} onJump={jumpTo} />
            <StepsPanel key={`panel-${entry.id}-${part?.key ?? ''}`} exp={view} lang={lang} t={t} stepIndex={stepIndex} setStepIndex={setStepIndex} />
          </div>
        </main>
      )}
    </div>
  );
}
