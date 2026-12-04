import { LEGS, byId } from '../game/content.js';
import { Button, PeteSays } from '../components/ui.jsx';

export function LegDots({ ids, isOn }) {
  return (
    <span className="dots">
      {ids.map((id) => (
        <span key={id} className={isOn(id) ? 'on' : ''} />
      ))}
    </span>
  );
}

export default function Pick({ leg, legIdx, doneIds: done, visited, allDone, ready, message, onPick, onQuizTime }) {
  const seen = (id) => visited.has(id) || done.has(id);
  const seenCount = leg.countries.filter(seen).length;
  const next = leg.countries.find((id) => !seen(id));

  let says;
  if (message) says = message;
  else if (allDone) says = 'We did it! Every treat is on the shelf. Tap any country to visit again.';
  else if (ready) says = `You visited every country on this leg. Ready to win their treats?`;
  else
    says = (
      <>
        {seenCount === 0
          ? `First stop: ${leg.name.toLowerCase()}! Visit all ${leg.countries.length} countries, then I'll quiz you to win their treats. `
          : `${leg.countries.length - seenCount} more to visit before quiz time! `}
        Try{' '}
        <button type="button" className="inline-link" onClick={() => onPick(next)}>
          {byId[next].name}
        </button>
        .
      </>
    );

  return (
    <div className="screen screen-clear pick">
      {!allDone && (
        <div className="leg-header">
          <div className="leg-title">
            Leg {legIdx + 1} of {LEGS.length} · {leg.name}
          </div>
          <div className="leg-progress">
            <LegDots ids={leg.countries} isOn={seen} />
            <span>
              {seenCount} of {leg.countries.length} visited
            </span>
          </div>
        </div>
      )}
      <PeteSays>{says}</PeteSays>
      {ready && (
        <Button className="round-cta" onClick={onQuizTime}>
          🧁 Quiz time!
        </Button>
      )}
      <div className="spacer" />
      <div className="chips-wrap">
        <div className="chips-label">Or pick from the list</div>
        <div className="chips">
          {leg.countries.map((id) => {
            const state = done.has(id) ? 'done' : visited.has(id) ? 'learned' : '';
            return (
              <button key={id} type="button" className={`chip ${state}`} onClick={() => onPick(id)}>
                {state === 'done' ? '✓ ' : state === 'learned' ? '📖 ' : ''}
                {byId[id].name}
              </button>
            );
          })}
        </div>
        <div className="gesture-hint">Drag to spin · pinch to zoom</div>
      </div>
    </div>
  );
}
