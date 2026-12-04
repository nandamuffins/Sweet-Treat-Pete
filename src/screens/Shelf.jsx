import { useState } from 'react';
import { COUNTRIES, LEGS, byId, treatByName } from '../game/content.js';
import { Button, Confetti, PeteSays, TreatArt } from '../components/ui.jsx';

export default function Shelf({ done, visited, allDone, onGlobe, onReset }) {
  const [open, setOpen] = useState(null);
  const left = COUNTRIES.length - Object.keys(done).length;

  const share = async () => {
    const text = "I collected all 11 Southeast Asian treats for Pete's café! 🧁";
    try {
      if (navigator.share) await navigator.share({ title: "Pete's Sweet Treat Trip", text, url: location.href });
      else await navigator.clipboard.writeText(`${text} ${location.href}`);
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="screen screen-solid shelf">
      {allDone && <Confetti pieces={60} />}
      <h2 className="big">{allDone ? 'Holiday party! 🎉' : "Pete's café"}</h2>
      <PeteSays>
        {allDone
          ? 'Every shelf is full! Thank you for helping me. Happy holidays!'
          : left === COUNTRIES.length
            ? 'My shelves are empty. Visit the countries on each leg, then win their treats!'
            : `Yum! ${left} more ${left === 1 ? 'treat' : 'treats'} to find.`}
      </PeteSays>
      {LEGS.map((leg, li) => (
        <section key={leg.id} className="shelf-leg">
          <div className="shelf-leg-title">
            Leg {li + 1} · {leg.name}
          </div>
          <div className="shelf-grid">
            {leg.countries.map((id) => {
              const c = byId[id];
              const t = done[id] && treatByName(c, done[id]);
              return t ? (
                <button key={id} type="button" className="slot filled" onClick={() => setOpen({ c, t })}>
                  <TreatArt treat={t} size={44} />
                  <span>{t.name}</span>
                </button>
              ) : (
                <div key={id} className="slot empty">
                  <span className="q">{visited.has(id) ? '📖' : '?'}</span>
                  <span>{c.name}</span>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <div className="spacer" />
      {allDone && <Button onClick={share}>Share with a friend</Button>}
      <Button variant={allDone ? 'secondary' : 'primary'} onClick={onGlobe}>
        Back to the globe
      </Button>
      <button type="button" className="link small" onClick={onReset}>
        Start over
      </button>

      {open && (
        <div className="modal" onClick={() => setOpen(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <TreatArt treat={open.t} size={90} />
            <h2>{open.t.name}</h2>
            <div className="tagline">
              from {open.c.flag} {open.c.name}
            </div>
            <ul className="facts">
              <li>{open.t.kid}</li>
              {open.t.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <Button onClick={() => setOpen(null)}>Close</Button>
          </div>
        </div>
      )}
    </div>
  );
}
