import { Button, TreatArt } from '../components/ui.jsx';

export default function Learn({ country, status, position, legSize, onNext, onBack }) {
  const inLeg = status === 'next' || status === 'last';
  return (
    <div className="screen screen-clear learn">
      <div className="spacer" />
      <div className="sheet">
        <div className="grabber" />
        {inLeg && (
          <div className="sheet-kicker">
            Country {position} of {legSize} in this leg
          </div>
        )}
        <h2 className="country-name">{country.name}</h2>
        <div className="tagline">{country.tagline}</div>
        <div className="treat-hero">
          <TreatArt country={country} size={96} />
          <div>
            <div className="treat-name">{country.treat.name}</div>
            <div className="treat-what">{country.treat.what}</div>
          </div>
        </div>
        <ul className="facts">
          {country.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        {status === 'won' && <div className="status-note">✓ This treat is already on Pete's shelf.</div>}
        {inLeg ? (
          <>
            <Button onClick={onNext}>{status === 'last' ? 'Quiz time! 🧁' : 'Next country →'}</Button>
            <button type="button" className="link" onClick={onBack}>
              Back to the globe
            </button>
          </>
        ) : (
          <Button onClick={onBack}>Back to the globe</Button>
        )}
      </div>
    </div>
  );
}
