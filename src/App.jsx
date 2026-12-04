import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GlobeView, { LookSwitch, NORTH_POLE } from './components/GlobeView.jsx';
import { COUNTRIES, LEGS, buildQuiz, byId, legOf, treatsFor, worldName } from './game/content.js';
import { TopBar } from './components/ui.jsx';
import Intro from './screens/Intro.jsx';
import Pick from './screens/Pick.jsx';
import CountrySheet from './screens/CountrySheet.jsx';
import TreatPage from './screens/TreatPage.jsx';
import QuizTime from './screens/QuizTime.jsx';
import QuizMC from './screens/QuizMC.jsx';
import QuizTap from './screens/QuizTap.jsx';
import LegDone from './screens/LegDone.jsx';
import Shelf from './screens/Shelf.jsx';

const STORAGE_KEY = 'stp-trip-v4';
const TOTAL = COUNTRIES.length;
const PANEL_QUERY = '(min-width: 900px) and (min-aspect-ratio: 1/1)';

// Saved trip: treats won in finished legs, and which treats this trip shows.
// A resumed trip starts at the beginning of the current leg.
function loadTrip() {
  try {
    const t = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (t && typeof t === 'object') return { active: !!t.active, rotation: t.rotation || 0, done: t.done || {} };
  } catch {
    /* no saved trip */
  }
  return { active: false, rotation: 0, done: {} };
}
const saved = loadTrip();

function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(PANEL_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(PANEL_QUERY);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

// Portrait phones need the camera further out to fit the same area.
function fit(view) {
  const aspect = window.innerWidth / window.innerHeight;
  // Wider screens: zoom in a little, and aim slightly north so the region sits below
  // the question card at the top.
  if (aspect < 0.7) return view;
  if (aspect < 1.1) return { ...view, lat: view.lat + 3, altitude: view.altitude * 0.9 };
  return { ...view, lat: view.lat + 6, altitude: view.altitude * 0.85 };
}

export default function App() {
  const globe = useRef();
  const wide = useWide();
  const [screen, setScreen] = useState('intro');
  const [countryId, setCountryId] = useState(null);
  const [page, setPage] = useState(0);
  const [visited, setVisited] = useState(new Set());
  const [done, setDone] = useState(saved.done); // { countryId: treat name won }
  const [rotation, setRotation] = useState(saved.rotation);
  const [hasTrip, setHasTrip] = useState(saved.active);
  const [quiz, setQuiz] = useState(null); // { leg, queue, pos, answered: { id: n } }
  const [lastLeg, setLastLeg] = useState(null);
  const [flash, setFlash] = useState(null);
  const [tapMsg, setTapMsg] = useState(null);
  const [pickMsg, setPickMsg] = useState(null);
  const [hasFlown, setHasFlown] = useState(false);

  const doneIds = useMemo(() => new Set(Object.keys(done)), [done]);
  const allDone = doneIds.size === TOTAL;
  const legIdx = allDone ? LEGS.length - 1 : LEGS.findIndex((l) => l.countries.some((id) => !doneIds.has(id)));
  const leg = LEGS[legIdx];
  const legIds = useMemo(() => new Set(leg.countries), [leg]);
  const seen = (id) => visited.has(id) || doneIds.has(id);
  const legReady = !allDone && leg.countries.every(seen);

  const country = countryId ? byId[countryId] : null;
  const treats = country ? treatsFor(country, rotation) : [];
  const inLeg = !!country && legOf[country.id] === legIdx && !doneIds.has(country.id);
  const current = screen === 'quiz' && quiz ? quiz.queue[quiz.pos] : null;
  const qCountry = current ? byId[current.id] : null;
  const globeMode = screen === 'quiz' ? (current?.type === 'tap' ? 'tap' : 'mc') : screen;
  const panelOpen = wide && screen === 'treat';

  // ---- Persistence ---------------------------------------------------------
  useEffect(() => {
    // Only finished legs are saved, so a resumed trip restarts the current leg.
    const finished = Object.fromEntries(
      Object.entries(done).filter(([id]) => LEGS[legOf[id]].countries.every((c) => c in done)),
    );
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ active: hasTrip, rotation, done: finished }));
    } catch {
      /* storage unavailable: the trip just won't be saved */
    }
  }, [done, rotation, hasTrip]);

  // Test hook: lets automated playtests find a country on screen.
  useEffect(() => {
    window.__stp = { screenCoords: (lat, lng) => globe.current?.getScreenCoords(lat, lng) };
  }, []);

  // ---- Camera --------------------------------------------------------------
  useEffect(() => {
    const g = globe.current;
    if (!g) return;
    const controls = g.controls();
    controls.autoRotate = screen === 'intro';
    controls.autoRotateSpeed = 0.6;
    controls.enableZoom = screen === 'pick' || globeMode === 'tap' || panelOpen;
    const legView = fit(leg.view);
    if (screen === 'intro') g.pointOfView({ lat: 35, lng: 100, altitude: 2.6 }, 0);
    if (screen === 'pick') {
      if (!hasFlown) {
        g.pointOfView({ lat: 70, lng: legView.lng, altitude: 2.8 }, 0);
        setTimeout(() => g.pointOfView(legView, 2600), 100);
        setHasFlown(true);
      } else {
        g.pointOfView(legView, 1000);
      }
    }
    if ((screen === 'country' || screen === 'treat') && country) {
      if (panelOpen) g.pointOfView({ lat: country.lat, lng: country.lng, altitude: 1.2 }, 1000);
      else g.pointOfView({ lat: country.lat - 13, lng: country.lng, altitude: 1.4 }, 1000);
    }
    if (globeMode === 'tap' && quiz) g.pointOfView(fit(LEGS[quiz.leg].view), 1000);
    if (screen === 'legDone') g.pointOfView({ lat: 42, lng: 112, altitude: 2.7 }, 1800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, countryId, globeMode, legIdx, panelOpen]);

  const arcs = useMemo(() => {
    if (screen === 'pick' || screen === 'intro')
      return [{ startLat: NORTH_POLE.lat, startLng: NORTH_POLE.lng, endLat: leg.view.lat, endLng: leg.view.lng, color: ['#ffffff', '#ffc23d'] }];
    if (screen === 'legDone' && lastLeg !== null)
      return LEGS[lastLeg].countries.map((id) => ({
        startLat: byId[id].lat, startLng: byId[id].lng, endLat: NORTH_POLE.lat, endLng: NORTH_POLE.lng, color: ['#ff6fae', '#ffffff'],
      }));
    return [];
  }, [screen, leg, lastLeg]);

  // ---- Navigation ----------------------------------------------------------
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const wideRef = useRef(wide);
  wideRef.current = wide;
  const skipPop = useRef(false);

  const go = useCallback((s) => {
    setTapMsg(null);
    setFlash(null);
    setPickMsg(null);
    setScreen(s);
  }, []);

  // The treat page (or desktop panel) gets its own history entry, so the browser's
  // back button or a back swipe closes it.
  useEffect(() => {
    const onPop = () => {
      if (skipPop.current) {
        skipPop.current = false;
        return;
      }
      if (screenRef.current === 'treat') go(wideRef.current ? 'pick' : 'country');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [go]);

  const leaveTreatHistory = () => {
    if (screenRef.current === 'treat' && history.state?.stp === 'treat') {
      skipPop.current = true;
      history.back();
    }
  };

  const openTreat = (id, p = 0) => {
    if (screenRef.current !== 'treat') {
      try {
        history.pushState({ stp: 'treat' }, '');
      } catch {
        /* history unavailable (some embedded viewers) */
      }
    }
    setCountryId(id);
    setPage(p);
    go('treat');
    const n = treatsFor(byId[id], rotation).length;
    if (p === n - 1) setVisited((v) => new Set([...v, id]));
  };

  const openCountry = (id) => {
    if (wide) return openTreat(id, 0);
    leaveTreatHistory();
    setCountryId(id);
    go('country');
  };

  const closeTreat = () => {
    if (history.state?.stp === 'treat') history.back();
    else go(wide ? 'pick' : 'country');
  };

  const turnPage = (p) => {
    setPage(p);
    if (p === treats.length - 1) setVisited((v) => new Set([...v, country.id]));
  };

  // Last treat's main button: fly to the next country in the leg, or quiz time.
  const flyNext = () => {
    if (!inLeg) {
      leaveTreatHistory();
      return go('pick');
    }
    const nextVisited = new Set([...visited, country.id]);
    setVisited(nextVisited);
    const next = leg.countries.find((id) => !nextVisited.has(id) && !doneIds.has(id));
    if (next) {
      if (wide) openTreat(next, 0);
      else openCountry(next);
    } else {
      leaveTreatHistory();
      go('quizTime');
    }
  };

  const nextInLeg = inLeg ? leg.countries.find((id) => id !== country.id && !visited.has(id) && !doneIds.has(id)) : null;

  const startTrip = (fresh) => {
    if (fresh) {
      if (hasTrip || Object.keys(done).length) setRotation((r) => r + 1);
      setDone({});
    }
    setVisited(new Set());
    setHasTrip(true);
    setHasFlown(false);
    go('pick');
  };

  // ---- Quiz ----------------------------------------------------------------
  const startQuiz = () => {
    const ids = leg.countries.filter((id) => !doneIds.has(id));
    setQuiz({ leg: legIdx, queue: buildQuiz(ids, rotation), pos: 0, answered: {} });
    go('quiz');
  };

  // A treat is won once both of its country's questions are answered (retries allowed).
  const answerCorrect = () => {
    setTapMsg(null);
    setFlash(null);
    const q = quiz.queue[quiz.pos];
    const answered = { ...quiz.answered, [q.id]: (quiz.answered[q.id] || 0) + 1 };
    if (answered[q.id] === 2) {
      const mc = quiz.queue.find((x) => x.id === q.id && x.type === 'mc');
      setDone((d) => ({ ...d, [q.id]: mc.treat }));
    }
    if (quiz.pos + 1 >= quiz.queue.length) {
      setLastLeg(quiz.leg);
      setQuiz(null);
      setScreen('legDone');
    } else {
      setQuiz({ ...quiz, answered, pos: quiz.pos + 1 });
    }
  };

  const flashTimer = useRef();
  const doFlash = (id, kind, ms = 1100) => {
    clearTimeout(flashTimer.current);
    setFlash({ id, kind });
    flashTimer.current = setTimeout(() => setFlash(null), ms);
  };

  const onCountryTap = (id) => {
    if (screen === 'pick' || (panelOpen && byId[id])) {
      if (!byId[id]) return;
      if (legOf[id] === legIdx || doneIds.has(id)) openCountry(id);
      else setPickMsg(`That's ${byId[id].name}! We'll visit it on a later leg. Let's explore ${leg.name.toLowerCase()} first.`);
      return;
    }
    if (globeMode !== 'tap' || tapMsg?.ok) return;
    if (id === qCountry.id) {
      doFlash(id, 'right');
      setTapMsg({ ok: true, text: `Yes! That's ${qCountry.name}!` });
      setTimeout(answerCorrect, 1100);
    } else {
      doFlash(id, 'wrong');
      const name = byId[id]?.name || worldName[id] || 'somewhere else';
      setTapMsg({ ok: false, text: `Not quite, that's ${name}. Hint: ${current.hint}` });
    }
  };

  const onOceanTap = () => {
    if (globeMode !== 'tap' || tapMsg?.ok) return;
    setTapMsg({ ok: false, text: `That's the sea! Hint: ${current.hint}` });
  };

  const resetProgress = () => {
    setRotation((r) => r + 1);
    setDone({});
    setVisited(new Set());
    setQuiz(null);
    setHasTrip(false);
    setHasFlown(false);
    go('intro');
  };

  return (
    <div className={`app${panelOpen ? ' panel-open' : ''}`}>
      <GlobeView
        ref={globe}
        mode={globeMode === 'treat' ? 'country' : globeMode}
        legIds={legIds}
        doneIds={doneIds}
        visitedIds={visited}
        focusId={screen === 'country' || screen === 'treat' ? countryId : null}
        flash={flash}
        arcs={arcs}
        rightInset={panelOpen ? 400 : 0}
        onCountryTap={onCountryTap}
        onOceanTap={onOceanTap}
      />
      <LookSwitch />

      {screen !== 'intro' && !(screen === 'treat' && !wide) && (
        <TopBar count={doneIds.size} total={TOTAL} onHome={() => { leaveTreatHistory(); go('pick'); }} onShelf={() => { leaveTreatHistory(); go('shelf'); }} />
      )}

      {screen === 'intro' && (
        <Intro canResume={hasTrip && !allDone} legName={leg.name} legNumber={legIdx + 1} onResume={() => startTrip(false)} onNew={() => startTrip(true)} />
      )}
      {(screen === 'pick' || panelOpen) && (
        <Pick
          leg={leg}
          legIdx={legIdx}
          doneIds={doneIds}
          visited={visited}
          allDone={allDone}
          ready={legReady}
          message={pickMsg}
          onPick={openCountry}
          onQuizTime={() => { leaveTreatHistory(); go('quizTime'); }}
        />
      )}
      {screen === 'country' && country && (
        <CountrySheet
          country={country}
          treats={treats}
          position={leg.countries.indexOf(country.id) + 1}
          legSize={leg.countries.length}
          inLeg={inLeg}
          onTreat={(p) => openTreat(country.id, p)}
          onBack={() => go('pick')}
        />
      )}
      {screen === 'treat' && country && (
        <TreatPage
          variant={wide ? 'panel' : 'page'}
          country={country}
          treats={treats}
          page={page}
          position={leg.countries.indexOf(country.id) + 1}
          legSize={leg.countries.length}
          inLeg={inLeg}
          nextName={nextInLeg ? byId[nextInLeg].name : null}
          onPage={turnPage}
          onClose={closeTreat}
          onFly={flyNext}
        />
      )}
      {screen === 'quizTime' && <QuizTime leg={leg} doneIds={doneIds} rotation={rotation} onStart={startQuiz} />}
      {screen === 'quiz' && current?.type === 'mc' && (
        <QuizMC key={quiz.pos} quiz={quiz} question={current} onCorrect={answerCorrect} />
      )}
      {screen === 'quiz' && current?.type === 'tap' && (
        <QuizTap
          quiz={quiz}
          country={qCountry}
          message={tapMsg}
          onHint={() => setTapMsg({ ok: false, text: `Hint: ${current.hint}` })}
        />
      )}
      {screen === 'legDone' && lastLeg !== null && (
        <LegDone
          legIdx={lastLeg}
          done={done}
          count={doneIds.size}
          total={TOTAL}
          allDone={allDone}
          onNext={() => go(allDone ? 'shelf' : 'pick')}
          onShelf={() => go('shelf')}
        />
      )}
      {screen === 'shelf' && (
        <Shelf done={done} visited={visited} allDone={allDone} onGlobe={() => go('pick')} onReset={resetProgress} />
      )}
    </div>
  );
}
