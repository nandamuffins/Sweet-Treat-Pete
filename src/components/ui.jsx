// Shared UI pieces. Art comes from src/art (placeholders until the final art lands).
import { PETE } from '../art/index.js';

export function Pete({ size = 72, mood = 'happy' }) {
  const src = PETE[mood] || PETE.happy;
  return (
    <div className={`pete pete-${mood}`} style={{ width: size, height: size, fontSize: size * 0.5 }} aria-label="Pete">
      {src ? <img src={src} alt="" /> : '🧑‍🍳'}
    </div>
  );
}

export function Bubble({ children }) {
  return <div className="bubble">{children}</div>;
}

export function PeteSays({ children, mood }) {
  return (
    <div className="pete-says">
      <Pete mood={mood} />
      <Bubble>{children}</Bubble>
    </div>
  );
}

export function Button({ variant = 'primary', className = '', ...props }) {
  return <button type="button" className={`btn btn-${variant} ${className}`} {...props} />;
}

export function TopBar({ count, total, onHome, onShelf }) {
  return (
    <header className="topbar">
      <button type="button" className="topbar-btn" onClick={onHome} aria-label="Back to the globe">
        🌏
      </button>
      <div className="topbar-title">Pete's Sweet Treat Trip</div>
      <button type="button" className="pill" onClick={onShelf} aria-label="Open Pete's café">
        🧁 {count}/{total}
      </button>
    </header>
  );
}

const CONFETTI = ['#ff6fae', '#ffc23d', '#4fc98a', '#7cc6ff', '#ffffff'];
export function Confetti({ pieces = 40 }) {
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: pieces }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 97) % 100}%`,
            background: CONFETTI[i % CONFETTI.length],
            animationDelay: `${(i % 10) * 0.12}s`,
            animationDuration: `${2.2 + (i % 5) * 0.35}s`,
          }}
        />
      ))}
    </div>
  );
}

// Treat illustration slot: shows treat.image when set, otherwise a placeholder.
export function TreatArt({ treat, size = 140, shape = 'circle' }) {
  const style = shape === 'fill' ? undefined : { width: size, height: size, fontSize: size * 0.45 };
  return (
    <div className={`treat-art treat-art-${shape}`} style={style}>
      {treat.image ? <img src={treat.image} alt={treat.name} /> : <span aria-hidden>{treat.emoji}</span>}
      {shape === 'fill' && !treat.image && <span className="art-label">Treat illustration: {treat.name}</span>}
    </div>
  );
}

export function Flag({ country }) {
  return (
    <span className="flag" aria-hidden>
      {country.flag}
    </span>
  );
}
