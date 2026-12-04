import { useState } from 'react';
import { byId } from '../game/content.js';
import { Button, PeteSays, TreatArt } from '../components/ui.jsx';

export default function QuizTime({ leg, done, onStart }) {
  const [notes, setNotes] = useState(false);
  const list = leg.countries.filter((id) => !done.has(id)).map((id) => byId[id]);
  return (
    <div className="screen screen-solid quiz-time">
      <h2 className="big">Quiz time!</h2>
      <p className="lede">
        You visited all {list.length} countries on this leg. Answer questions about them to win their treats for Pete.
      </p>
      <div className="stamps">
        {list.map((c) => (
          <div key={c.id} className="stamp">
            <TreatArt country={c} size={56} />
            <div className="stamp-name">{c.name}</div>
            <div className="stamp-treat">{c.treat.name}</div>
          </div>
        ))}
      </div>
      <PeteSays>There are 2 questions for each country. Wrong answers get a hint, so keep trying!</PeteSays>
      <div className="spacer" />
      <Button onClick={onStart}>Start the quiz</Button>
      <Button variant="secondary" onClick={() => setNotes(true)}>
        Review my notes
      </Button>

      {notes && (
        <div className="modal" onClick={() => setNotes(false)}>
          <div className="modal-card notes" onClick={(e) => e.stopPropagation()}>
            <h2>Pete's notebook</h2>
            <div className="notes-list">
              {list.map((c) => (
                <div key={c.id} className="note">
                  <div className="note-head">
                    <TreatArt country={c} size={40} />
                    <div>
                      <strong>{c.name}</strong> · {c.treat.name}
                      <div className="tagline">{c.tagline}</div>
                    </div>
                  </div>
                  <ul className="facts">
                    {c.facts.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Button onClick={() => setNotes(false)}>I'm ready!</Button>
          </div>
        </div>
      )}
    </div>
  );
}
