import { LEGS, byId } from '../game/content.js';
import { Button, Confetti, TreatArt } from '../components/ui.jsx';

export default function LegDone({ legIdx, count, total, allDone, onNext, onShelf }) {
  const leg = LEGS[legIdx];
  const next = LEGS[legIdx + 1];
  return (
    <div className="screen screen-fade leg-done">
      <Confetti />
      <h2 className="big">Leg {legIdx + 1} complete!</h2>
      <div className="plus-one">
        You won {leg.countries.length} treats for Pete's café · {count}/{total}
      </div>
      <div className="won-row">
        {leg.countries.map((id, i) => (
          <div key={id} className="won-treat" style={{ animationDelay: `${i * 0.15}s` }}>
            <TreatArt country={byId[id]} size={leg.countries.length > 3 ? 72 : 90} />
            <div className="won-name">{byId[id].treat.name}</div>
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
