import { LEGS, byId, treatByName } from '../game/content.js';
import { Button, Confetti, TreatArt } from '../components/ui.jsx';

export default function LegDone({ legIdx, done, count, total, allDone, onNext, onShelf }) {
  const leg = LEGS[legIdx];
  const next = LEGS[legIdx + 1];
  const won = leg.countries.filter((id) => done[id]).map((id) => treatByName(byId[id], done[id]));
  return (
    <div className="screen screen-fade leg-done">
      <Confetti />
      <h2 className="big">Leg {legIdx + 1} complete!</h2>
      <div className="plus-one">
        You won {won.length} treats for Pete's café · {count}/{total}
      </div>
      <div className="won-row">
        {won.map((t, i) => (
          <div key={t.name} className="won-treat" style={{ animationDelay: `${i * 0.15}s` }}>
            <TreatArt treat={t} size={won.length > 3 ? 72 : 90} />
            <div className="won-name">{t.name}</div>
          </div>
        ))}
      </div>
      <div className="fly-note">The treats are flying back to the North Pole!</div>
      <div className="spacer" />
      {allDone ? (
        <Button onClick={onNext}>🎉 All 11! Go to the party</Button>
      ) : (
        <>
          {next && (
            <div className="next-leg">
              Next: Leg {legIdx + 2} · {next.name} ({next.countries.length} countries)
            </div>
          )}
          <Button onClick={onNext}>{next ? `${next.flyTo} ✈️` : 'Back to the globe'}</Button>
          <Button variant="secondary" onClick={onShelf}>
            Visit Pete's café
          </Button>
        </>
      )}
    </div>
  );
}
