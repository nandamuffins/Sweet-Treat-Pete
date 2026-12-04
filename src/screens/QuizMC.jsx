import { useState } from 'react';
import { LEGS, byId } from '../game/content.js';
import { Button, PeteSays } from '../components/ui.jsx';

// Question counter, progress dots, and the leg's treat slots (lit once won).
export function Progress({ quiz }) {
  const ids = LEGS[quiz.leg].countries;
  return (
    <div className="q-progress">
      <div className="q-row">
        <span>
          Question {quiz.pos + 1} of {quiz.queue.length}
        </span>
        <span className="dots">
          {quiz.queue.map((_, i) => (
            <span key={i} className={i < quiz.pos ? 'on' : i === quiz.pos ? 'now' : ''} />
          ))}
        </span>
      </div>
      <div className="treat-slots">
        {ids.map((id) => {
          const won = (quiz.answered[id] || 0) >= byId[id].questions.length;
          return (
            <span key={id} className={`slot-mini${won ? ' won' : ''}`} title={byId[id].treat.name}>
              {won ? byId[id].treat.emoji : '?'}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function QuizMC({ quiz, question, onCorrect }) {
  const [wrong, setWrong] = useState([]);
  const [right, setRight] = useState(false);
  const [shake, setShake] = useState(null);
  const [hint, setHint] = useState(false);

  const choose = (i) => {
    if (right || wrong.includes(i)) return;
    if (i === question.answer) {
      setRight(true);
      setTimeout(onCorrect, 900);
    } else {
      setWrong([...wrong, i]);
      setShake(i);
      setHint(true);
      setTimeout(() => setShake(null), 500);
    }
  };

  const says = right ? 'Yes! You got it!' : hint ? `Hmm, not that one. Hint: ${question.hint}` : 'Think back to your notes!';

  return (
    <div className="screen screen-solid quiz">
      <Progress quiz={quiz} />
      <PeteSays mood={hint && !right ? 'thinking' : 'happy'}>{says}</PeteSays>
      <h2 className="question">{question.q}</h2>
      <div className="answers">
        {question.options.map((o, i) => {
          const state = right && i === question.answer ? 'right' : wrong.includes(i) ? 'wrong' : '';
          return (
            <Button key={o} variant="secondary" className={`answer ${state}${shake === i ? ' shake' : ''}`} onClick={() => choose(i)}>
              {o}
            </Button>
          );
        })}
      </div>
      <div className="spacer" />
      {!hint && !right && (
        <button type="button" className="link" onClick={() => setHint(true)}>
          Need a hint?
        </button>
      )}
    </div>
  );
}
