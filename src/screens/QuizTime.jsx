import { useState } from 'react';
import { byId, treatsFor } from '../game/content.js';
import { Button, Flag, PeteSays, TreatArt } from '../components/ui.jsx';

export default function QuizTime({ leg, doneIds, rotation, onStart }) {
  const [notes, setNotes] = useState(false);
  const list = leg.countries.filter((id) => !doneIds.has(id)).map((id) => byId[id]);
  return (
    <div className="screen screen-solid quiz-time">
      <h2 className="big">Quiz time!</h2>
      <p className="lede">
        You visited all {list.length} countries on this leg. Answer questions about them to win their treats for Pete.
      </p>
      <div className="stamps">
        {list.map((c) => {
          const [first, second] = treatsFor(c, rotation);
          return (
            <div key={c.id} className="stamp">
              <TreatArt treat={first} size={52} />
              <div className="stamp-name">
                <Flag country={c} /> {c.name}
              </div>
              <div className="stamp-treat">
                {first.name}
                {second ? ` · ${second.name}` : ''}
              </div>
            </div>
          );
        })}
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
                  <div className="note-country">
                    <Flag country={c} /> <strong>{c.name}</strong> · {c.tagline}
                  </div>
                  {treatsFor(c, rotation).map((t) => (
                    <div key={t.name} className="note-treat">
                      <TreatArt treat={t} size={40} />
                      <div>
                        <strong>{t.name}</strong>
                        <div className="note-kid">{t.kid}</div>
                      </div>
                    </div>
                  ))}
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
