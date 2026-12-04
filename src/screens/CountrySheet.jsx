import { Button, Flag, TreatArt } from '../components/ui.jsx';

// 3.1 Country sheet (mobile): slides up over the globe when a country is tapped.
export default function CountrySheet({ country, treats, position, legSize, inLeg, onTreat, onBack }) {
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
        <h2 className="country-name">
          <Flag country={country} /> {country.name}
        </h2>
        <div className="tagline">{country.tagline}</div>
        <div className="sheet-sub">
          {treats.length} {treats.length === 1 ? 'treat' : 'treats'} to discover
        </div>
        <div className="treat-cards">
          {treats.map((t, i) => (
            <button key={t.name} type="button" className="treat-card" onClick={() => onTreat(i)}>
              <TreatArt treat={t} shape="card" />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
        <Button onClick={() => onTreat(0)}>Discover the treats</Button>
        <button type="button" className="link" onClick={onBack}>
          Back to the globe
        </button>
      </div>
    </div>
  );
}
