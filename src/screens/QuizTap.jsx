import { Pete } from '../components/ui.jsx';
import { Progress } from './QuizMC.jsx';

export default function QuizTap({ quiz, country, message, onHint }) {
  return (
    <div className="screen screen-clear quiz-tap">
      <div className="tap-header">
        <Progress quiz={quiz} />
        <h2 className="question">Tap {country.name} on the map</h2>
      </div>
      <div className="spacer" />
      {message ? (
        <div className={`toast${message.ok ? ' ok' : ''}`} key={message.text}>
          <Pete size={44} mood={message.ok ? 'happy' : 'thinking'} />
          <span>{message.text}</span>
        </div>
      ) : (
        <button type="button" className="link link-light" onClick={onHint}>
          Need a hint?
        </button>
      )}
    </div>
  );
}
