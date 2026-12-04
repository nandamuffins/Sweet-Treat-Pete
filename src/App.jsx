import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GlobeView, { NORTH_POLE } from './components/GlobeView.jsx';
import { COUNTRIES, LEGS, byId, legOf, shuffle, worldName } from './game/content.js';
import { TopBar } from './components/ui.jsx';
import Intro from './screens/Intro.jsx';
import Pick from './screens/Pick.jsx';
import Learn from './screens/Learn.jsx';
import QuizTime from './screens/QuizTime.jsx';
import QuizMC from './screens/QuizMC.jsx';
import QuizTap from './screens/QuizTap.jsx';
import LegDone from './screens/LegDone.jsx';
import Shelf from './screens/Shelf.jsx';

const STORAGE_KEY = 'stp-progress-v3';
const TOTAL = COUNTRIES.length;

function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    return { visited: new Set(p.visited || []), done: new Set(p.done || []) };
  } catch {
    return { visited: new Set(), done: new Set() };
  }
}
const saved = loadProgress();

// Portrait phones need the camera further out to fit the same area.
function fit(view) {
  const aspect = window.innerWidth / window.innerHeight;
  const k = aspect < 0.7 ? 1 : aspect < 1.1 ? 0.8 : 0.62;
  return { ...view, altitude: view.altitude * k };
}

export default function App() {
  const globe = useRef();
  const [screen, setScreen] = useState('intro');
  const [countryId, setCountryId] = useState(null);
  const [visited, setVisited] = useState(saved.visited);
  const [done, setDone] = useState(saved.done);
  const [quiz, setQuiz] = useState(null); // { leg, queue: [{ id, qi }], pos, answered: { id: n } }
  const [lastLeg, setLastLeg] = useState(null); // leg index just completed
  const [flash, setFlash] = useState(null);
  const [tapMsg, setTapMsg] = useState(null);
  const [pickMsg, setPickMsg] = useState(null);
  const [hasFlown, setHasFlown] = useState(false);

  const allDone = done.size === TOTAL;
  const legIdx = allDone ? LEGS.length - 1 : LEGS.findIndex((l) => l.countries.some((id) => !done.has(id)));
  const leg = LEGS[legIdx];
  const legIds = useMemo(() => new Set(leg.countries), [leg]);
  const legVisited = leg.countries.filter((id) => visited.has(id) || done.has(id));
  const legReady = !allDone && legVisited.length === leg.countries.length;

  const country = countryId ? byId[countryId] : null;
  const current = screen === 'quiz' && quiz ? quiz.queue[quiz.pos] : null;
  const qCountry = current ? byId[current.id] : null;
  const question = current ? qCountry.questions[current.qi] : null;
  const globeMode = screen === 'quiz' ? (question?.type === 'tap' ? 'tap' : 'mc') : screen;

  // Test hook: lets automated playtests find a country on screen.
  useEffect(() => {
    window.__stp = { screenCoords: (lat, lng) => globe.current?.getScreenCoords(lat, lng) };
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ visited: [...visited], done: [...done] }));
  }, [visited, done]);

  // Camera moves for each screen.
  useEffect(() => {
    const g = globe.current;
    if (!g) return;
    const controls = g.controls();
    controls.autoRotate = screen === 'intro';
    controls.autoRotateSpeed = 0.6;
    controls.enableZoom = screen === 'pick' || globeMode === 'tap';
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
    if (screen === 'learn' && country)
      g.pointOfView({ lat: country.lat - 14, lng: country.lng, altitude: 1.35 }, 1000);
    if (globeMode === 'tap' && quiz) g.pointOfView(fit(LEGS[quiz.leg].view), 1000);
    if (screen === 'legDone') g.pointOfView({ lat: 42, lng: 112, altitude: 2.7 }, 1800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, countryId, globeMode, legIdx]);

  const arcs = useMemo(() => {
    if (screen === 'pick' || screen === 'intro')
      return [{ startLat: NORTH_POLE.lat, startLng: NORTH_POLE.lng, endLat: leg.view.lat, endLng: leg.view.lng, color: ['#ffffff', '#ffc23d'] }];
    if (screen === 'legDone' && lastLeg !== null)
      return LEGS[lastLeg].countries.map((id) => ({
        startLat: byId[id].lat, startLng: byId[id].lng, endLat: NORTH_POLE.lat, endLng: NORTH_POLE.lng, color: ['#ff6fae', '#ffffff'],
      }));
    return [];
  }, [screen, leg, lastLeg]);

  const go = useCallback((s) => {
    setTapMsg(null);
    setFlash(null);
    setPickMsg(null);
    setScreen(s);
  }, []);

  const openCountry = useCallback(
    (id) => {
      setCountryId(id);
      go('learn');
    },
    [go],
  );

  // Learn card button: stamp the visit, then the next country or quiz time.
  const finishLearning = () => {
    const nextVisited = new Set([...visited, country.id]);
    setVisited(nextVisited);
    const next = leg.countries.find((id) => !nextVisited.has(id) && !done.has(id));
    if (next) openCountry(next);
    else go('quizTime');
  };

  const startQuiz = () => {
    const ids = leg.countries.filter((id) => !done.has(id));
    // Mix questions from every country in the leg so players recall, not repeat.
    const queue = shuffle(ids.flatMap((id) => byId[id].questions.map((_, qi) => ({ id, qi }))));
    // Avoid two questions about the same country back to back where possible.
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].id === queue[i - 1].id) {
        const j = queue.findIndex((q, k) => k > i && q.id !== queue[i].id);
        if (j > 0) [queue[i], queue[j]] = [queue[j], queue[i]];
      }
    }
    setQuiz({ leg: legIdx, queue, pos: 0, answered: {} });
    go('quiz');
  };

  // A treat is won once all of its country's questions are answered (retries allowed).
  const answerCorrect = () => {
    setTapMsg(null);
    setFlash(null);
    const { id } = quiz.queue[quiz.pos];
    const answered = { ...quiz.answered, [id]: (quiz.answered[id] || 0) + 1 };
    if (answered[id] === byId[id].questions.length) setDone((d) => new Set([...d, id]));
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
    if (screen === 'pick') {
      if (!byId[id]) return;
      if (legOf[id] === legIdx || done.has(id)) openCountry(id);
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
      setTapMsg({ ok: false, text: `Not quite, that's ${name}. Hint: ${question.hint}` });
    }
  };

  const onOceanTap = () => {
    if (globeMode !== 'tap' || tapMsg?.ok) return;
    setTapMsg({ ok: false, text: `That's the sea! Hint: ${question.hint}` });
  };

  const resetProgress = () => {
    setDone(new Set());
    setVisited(new Set());
    setQuiz(null);
    setHasFlown(false);
    go('intro');
  };

  const learnStatus = (c) => {
    if (done.has(c.id)) return 'won';
    if (legOf[c.id] !== legIdx) return 'later';
    const remaining = leg.countries.filter((id) => id !== c.id && !visited.has(id) && !done.has(id));
    return remaining.length ? 'next' : 'last';
  };

  return (
    <div className="app">
      <GlobeView
        ref={globe}
        mode={globeMode}
        legIds={legIds}
        doneIds={done}
        visitedIds={visited}
        focusId={screen === 'learn' ? countryId : null}
        flash={flash}
        arcs={arcs}
        onCountryTap={onCountryTap}
        onOceanTap={onOceanTap}
      />

      {screen !== 'intro' && (
        <TopBar count={done.size} total={TOTAL} onHome={() => go('pick')} onShelf={() => go('shelf')} />
      )}

      {screen === 'intro' && <Intro onStart={() => go('pick')} />}
      {screen === 'pick' && (
        <Pick
          leg={leg}
          legIdx={legIdx}
          done={done}
          visited={visited}
          allDone={allDone}
          ready={legReady}
          message={pickMsg}
          onPick={openCountry}
          onQuizTime={() => go('quizTime')}
        />
      )}
      {screen === 'learn' && country && (
        <Learn
          country={country}
          status={learnStatus(country)}
          position={leg.countries.indexOf(country.id) + 1}
          legSize={leg.countries.length}
          onNext={finishLearning}
          onBack={() => go('pick')}
        />
      )}
      {screen === 'quizTime' && <QuizTime leg={leg} done={done} onStart={startQuiz} />}
      {screen === 'quiz' && question?.type === 'mc' && (
        <QuizMC key={quiz.pos} quiz={quiz} question={question} onCorrect={answerCorrect} />
      )}
      {screen === 'quiz' && question?.type === 'tap' && (
        <QuizTap
          quiz={quiz}
          country={qCountry}
          message={tapMsg}
          onHint={() => setTapMsg({ ok: false, text: `Hint: ${question.hint}` })}
        />
      )}
      {screen === 'legDone' && lastLeg !== null && (
        <LegDone
          legIdx={lastLeg}
          count={done.size}
          total={TOTAL}
          allDone={allDone}
          onNext={() => go(allDone ? 'shelf' : 'pick')}
          onShelf={() => go('shelf')}
        />
      )}
      {screen === 'shelf' && (
        <Shelf done={done} visited={visited} allDone={allDone} onOpen={openCountry} onGlobe={() => go('pick')} onReset={resetProgress} />
      )}
    </div>
  );
}
