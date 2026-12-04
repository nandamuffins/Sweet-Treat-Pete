import { useState } from 'react';
import { COUNTRIES, LEGS, byId } from '../game/content.js';
import { Button, Confetti, PeteSays, TreatArt } from '../components/ui.jsx';

export default function Shelf({ done, visited, allDone, onOpen, onGlobe, onReset }) {
  const [open, setOpen] = useState(null);
  const left = COUNTRIES.length - done.size;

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
          : done.size === 0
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
              return done.has(id) ? (
                <button key={id} type="button" className="slot filled" onClick={() => setOpen(c)}>
                  <TreatArt country={c} size={44} />
                  <span>{c.treat.name}</span>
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
            <TreatArt country={open} size={90} />
            <h2>{open.treat.name}</h2>
            <div className="tagline">from {open.name}</div>
            <ul className="facts">
              {open.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <Button onClick={() => setOpen(null)}>Close</Button>
            <button type="button" className="link small" onClick={() => onOpen(open.id)}>
              See it on the globe
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
