import { useEffect, useRef } from 'react';
import { Flag, TreatArt } from '../components/ui.jsx';
import LocatorMap from '../components/LocatorMap.jsx';

/**
 * 3.2–3.4 Treat detail. On phones (variant "page") it is a full page with a map
 * button, locator map, pager dots and a pinned bottom bar. On desktop and landscape
 * tablets (variant "panel") the same content sits in a 400px side panel.
 */
export default function TreatPage({
  variant,
  country,
  treats,
  page,
  position,
  legSize,
  inLeg,
  nextName,
  onPage,
  onClose,
  onFly,
}) {
  const treat = treats[page];
  const last = page === treats.length - 1;
  const touch = useRef(null);
  const scroller = useRef(null);

  useEffect(() => {
    scroller.current?.scrollTo?.(0, 0);
  }, [page, country.id]);

  useEffect(() => {
    if (variant !== 'panel') return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && !last) onPage(page + 1);
      if (e.key === 'ArrowLeft' && page > 0) onPage(page - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [variant, page, last, onClose, onPage]);

  const onTouchStart = (e) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return;
    if (dx < 0 && !last) onPage(page + 1);
    if (dx > 0 && page > 0) onPage(page - 1);
  };

  const flyLabel = !inLeg ? 'Back to the globe' : nextName ? `Fly to ${nextName}` : 'Quiz time! 🧁';

  return (
    <div className={`treat-page treat-v-${variant}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {variant === 'panel' && (
        <div className="panel-head">
          <span className="panel-kicker">
            <Flag country={country} /> {country.name}
            {inLeg ? ` · Country ${position} of ${legSize} in this leg` : ''}
          </span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
      )}

      <div className="treat-scroll" ref={scroller}>
        <div className="treat-hero-wrap">
          {variant === 'page' && (
            <>
              <button type="button" className="icon-btn map-btn" onClick={onClose} aria-label="Back to the map">
                🗺️
              </button>
              <LocatorMap countryId={country.id} country={country} />
            </>
          )}
          <TreatArt treat={treat} shape="fill" key={treat.name} />
        </div>
        <div className="pager" aria-label={`Treat ${page + 1} of ${treats.length}`}>
          {treats.map((t, i) => (
            <button key={t.name} type="button" className={i === page ? 'on' : ''} onClick={() => onPage(i)} aria-label={t.name} />
          ))}
        </div>
        <div className="treat-body">
          <div className="treat-kicker">
            {variant === 'page' && (
              <>
                <Flag country={country} /> {country.name} ·{' '}
              </>
            )}
            Treat {page + 1} of {treats.length}
          </div>
          <h2 className="treat-title">{treat.name}</h2>
          <ul className="facts">
            <li>{treat.kid}</li>
            {treat.facts.filter(Boolean).map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="treat-bar">
        {page > 0 && (
          <button type="button" className="icon-btn" onClick={() => onPage(page - 1)} aria-label="Previous treat">
            ‹
          </button>
        )}
        {last ? (
          <button type="button" className="btn btn-dark" onClick={onFly}>
            {flyLabel}
          </button>
        ) : (
          <>
            <span className="bar-note">
              {variant === 'panel' ? `Next: ${treats[page + 1].name}` : 'Swipe or tap → for the next treat'}
            </span>
            <button type="button" className="icon-btn" onClick={() => onPage(page + 1)} aria-label="Next treat">
              ›
            </button>
          </>
        )}
      </div>
    </div>
  );
}
