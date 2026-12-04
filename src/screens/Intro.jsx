import { useState } from 'react';
import { Button, PeteSays } from '../components/ui.jsx';

const HOW = [
  { icon: '🌏', title: 'Spin the globe', text: 'Drag to spin and pinch to zoom. The glowing countries are in Southeast Asia.' },
  { icon: '📖', title: 'Learn a treat', text: 'Visit every glowing country on this leg of the trip. Each one has 2 treats to discover, with fun facts.' },
  { icon: '🧁', title: 'Win it for Pete', text: 'Then it’s quiz time! Answer questions about the countries you visited to send their treats to Pete’s café. Wrong answers get a hint, so keep trying!' },
];

export default function Intro({ canResume, legName, legNumber, onResume, onNew }) {
  const onStart = onNew;
  const [how, setHow] = useState(null);
  return (
    <div className="screen screen-solid intro">
      <h1 className="title">Pete's Sweet Treat Trip</h1>
      <div className="cafe-art" aria-label="North Pole café with empty shelves">
        <div className="cafe-sign">❄️ Pete's North Pole Café ❄️</div>
        <div className="shelf-line" />
        <div className="shelf-line" />
        <div className="shelf-line" />
      </div>
      <PeteSays>
        My café shelves are empty! Let's fly to Southeast Asia. We'll visit a few countries at a time, then you win their treats in a quiz.
      </PeteSays>
      <div className="spacer" />
      {canResume ? (
        <>
          <Button onClick={onResume}>
            Resume trip · Leg {legNumber}, {legName.toLowerCase()}
          </Button>
          <Button variant="secondary" onClick={onNew}>
            Start a new trip
          </Button>
        </>
      ) : (
        <Button onClick={onNew}>Let's fly! ✈️</Button>
      )}
      <button type="button" className="link" onClick={() => setHow(0)}>
        How to play
      </button>

      {how !== null && (
        <div className="modal" onClick={() => setHow(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="how-icon">{HOW[how].icon}</div>
            <h2>{HOW[how].title}</h2>
            <p>{HOW[how].text}</p>
            <div className="dots">
              {HOW.map((_, i) => (
                <span key={i} className={i === how ? 'on' : ''} />
              ))}
            </div>
            {how < HOW.length - 1 ? (
              <Button onClick={() => setHow(how + 1)}>Next</Button>
            ) : (
              <Button onClick={() => setHow(null)}>Got it!</Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
