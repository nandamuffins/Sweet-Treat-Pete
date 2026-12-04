import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import world from '../data/world.json';
import { COUNTRIES, SEA_IDS } from '../game/content.js';
import { CLAY_COLORS, applyClayLights, buildClayTextures, makeClayMaterial, makeCountryFinder, shade } from './clayGlobe.js';

// Style test: 'clay' (toy globe) or 'classic' (draft 1). ?look=classic overrides.
export const LOOK = (() => {
  const q = new URLSearchParams(window.location.search).get('look') || window.location.hash.slice(1);
  if (q === 'clay' || q === 'classic') return q;
  try {
    return localStorage.getItem('stp-look') || 'clay';
  } catch {
    return 'clay';
  }
})();
const CLAY = LOOK === 'clay';
const SEA_FEATURES = world.features.filter((f) => SEA_IDS.has(f.id));
let clayMaterial = null; // built once, on first use
const findCountry = makeCountryFinder(world.features);

export const NORTH_POLE = { lat: 88, lng: 110 };
export const SEA_CENTER = { lat: 7, lng: 113 };

const CLASSIC_COLORS = {
  land: 'rgba(235, 241, 246, 0.92)',
  sea: '#ffc23d',
  done: '#4fc98a',
  learned: '#7cc6ff',
  later: '#e9d9a6',
  focus: '#ff6fae',
  quiz: '#ffd77a',
  wrong: '#e63946',
  right: '#4fc98a',
};
const COLORS = CLAY ? { land: CLASSIC_COLORS.land, ...CLAY_COLORS } : CLASSIC_COLORS;

function useWindowSize() {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

/**
 * The 3D globe that sits behind every screen.
 * mode: 'intro' | 'pick' | 'learn' | 'tap' | 'won' | 'shelf'
 */
const GlobeView = forwardRef(function GlobeView(
  { mode, legIds, doneIds, visitedIds, focusId, flash, arcs, rightInset = 0, onCountryTap, onOceanTap },
  ref,
) {
  const { w, h } = useWindowSize();
  const globeRef = useRef(null);
  useImperativeHandle(ref, () => globeRef.current, []);
  // Always call the latest handlers (the globe library can hold on to old ones).
  const tapRef = useRef(onCountryTap);
  tapRef.current = onCountryTap;
  const oceanRef = useRef(onOceanTap);
  oceanRef.current = onOceanTap;
  const interactiveRef = useRef(false);
  const material = useMemo(() => {
    if (!CLAY) return new THREE.MeshPhongMaterial({ color: '#2f78c4', shininess: 8 });
    if (!clayMaterial) {
      const tex = buildClayTextures(world.features);
      window.__clayBuildMs = tex.ms;
      clayMaterial = makeClayMaterial(tex);
    }
    return clayMaterial;
  }, []);
  const onReady = () => {
    const g = globeRef.current;
    if (!g) return;
    // Phones with 3x screens don't need 3x the pixels; 2x looks the same and is much cheaper.
    g.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (CLAY) applyClayLights(g);
    window.__stpGlobe = g; // test hook (perf checks)
  };
  const quiz = mode === 'tap';
  const interactive = mode === 'pick' || mode === 'tap' || rightInset > 0;
  interactiveRef.current = interactive;
  const onPolygonClick = useMemo(() => (f) => interactiveRef.current && tapRef.current(f.id), []);
  const onGlobeClick = useMemo(
    () => (coords) => {
      if (!interactiveRef.current) return;
      // Clay look: only SEA countries are 3D tiles, so find other countries from the tap point.
      const id = CLAY && coords ? findCountry(coords.lat, coords.lng) : null;
      if (id) tapRef.current(id);
      else oceanRef.current();
    },
    [],
  );

  const capColor = (f) => {
    if (flash && flash.id === f.id) return flash.kind === 'right' ? COLORS.right : COLORS.wrong;
    if (!SEA_IDS.has(f.id)) return COLORS.land;
    if (quiz) return COLORS.quiz;
    if (f.id === focusId) return COLORS.focus;
    if (doneIds.has(f.id)) return COLORS.done;
    if (!legIds.has(f.id)) return COLORS.later;
    return visitedIds.has(f.id) ? COLORS.learned : COLORS.sea;
  };
  const altitude = CLAY ? (f) => {
    // Tiles sit just above the puffy land; the selected one pops up.
    if (flash && flash.id === f.id) return 0.045;
    if (f.id === focusId && !quiz) return 0.045;
    return legIds.has(f.id) || quiz ? 0.028 : 0.024;
  } : (f) => {
    if (flash && flash.id === f.id) return 0.04;
    if (!SEA_IDS.has(f.id)) return 0.004;
    if (f.id === focusId && !quiz) return 0.035;
    return legIds.has(f.id) || quiz ? 0.016 : 0.008;
  };

  // HTML overlays: country labels on the pick screen, enlarged tap zones for tiny
  // countries in the tap quiz, and Pete's café at the North Pole.
  const markers = useMemo(() => {
    const list = [{ kind: 'cafe', ...NORTH_POLE }];
    if (mode === 'pick') {
      COUNTRIES.filter((c) => legIds.has(c.id) || doneIds.has(c.id)).forEach((c) =>
        list.push({ kind: 'label', id: c.id, name: c.name, done: doneIds.has(c.id), learned: visitedIds.has(c.id), lat: c.labelLat ?? c.lat, lng: c.labelLng ?? c.lng }),
      );
    } else if (mode === 'tap') {
      COUNTRIES.filter((c) => c.small).forEach((c) => list.push({ kind: 'zone', id: c.id, lat: c.lat, lng: c.lng }));
    }
    return list;
  }, [mode, legIds, doneIds, visitedIds]);

  const makeMarker = (d) => {
    const el = document.createElement('div');
    if (d.kind === 'cafe') {
      el.className = 'globe-cafe';
      el.textContent = "🏠 Pete's café";
      return el;
    }
    el.className = d.kind === 'zone' ? 'globe-zone' : `globe-label${d.done ? ' done' : d.learned ? ' learned' : ''}`;
    if (d.kind === 'label') el.textContent = (d.done ? '✓ ' : d.learned ? '📖 ' : '') + d.name;
    el.style.pointerEvents = 'auto';
    const tap = (e) => {
      e.stopPropagation();
      e.preventDefault();
      tapRef.current(d.id);
    };
    el.addEventListener('click', tap);
    return el;
  };

  return (
    <div className={`globe-wrap mode-${mode} look-${LOOK}`} style={{ right: rightInset }}>
      <Globe
        ref={globeRef}
        onGlobeReady={onReady}
        width={w - rightInset}
        height={h}
        backgroundColor={CLAY ? 'rgba(0,0,0,0)' : '#0b1d3a'}
        globeMaterial={material}
        globeCurvatureResolution={CLAY ? 1.5 : 4}
        showAtmosphere
        atmosphereColor={CLAY ? '#ffffff' : '#a8d8ff'}
        atmosphereAltitude={CLAY ? 0.12 : 0.18}
        polygonsData={CLAY ? SEA_FEATURES : world.features}
        polygonCapColor={capColor}
        polygonSideColor={CLAY ? (f) => shade(capColor(f), 0.66) : () => 'rgba(20, 40, 70, 0.35)'}
        polygonStrokeColor={CLAY ? (f) => shade(capColor(f), 0.6) : (f) => (SEA_IDS.has(f.id) ? '#7a4a00' : 'rgba(80, 100, 130, 0.5)')}
        polygonAltitude={altitude}
        polygonsTransitionDuration={CLAY ? 380 : 250}
        polygonLabel={() => ''}
        onPolygonClick={onPolygonClick}
        onGlobeClick={onGlobeClick}
        arcsData={arcs}
        arcColor={(a) => a.color}
        arcStroke={0.8}
        arcAltitudeAutoScale={0.45}
        arcDashLength={0.35}
        arcDashGap={0.15}
        arcDashInitialGap={1}
        arcDashAnimateTime={1600}
        arcsTransitionDuration={0}
        htmlElementsData={markers}
        htmlAltitude={(d) => (d.kind === 'cafe' ? 0.02 : 0.03)}
        htmlElement={makeMarker}
      />
    </div>
  );
});

export default GlobeView;

/** Style-test switch: flips between the clay globe and the draft 1 globe. */
export function LookSwitch() {
  const [fps, setFps] = useState(null);
  const showFps = true; // style test: always show the frame rate
  useEffect(() => {
    if (!showFps) return;
    let frames = 0;
    let last = performance.now();
    let raf;
    const tick = (now) => {
      frames++;
      if (now - last >= 1000) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [showFps]);
  const flip = () => {
    const next = CLAY ? 'classic' : 'clay';
    try {
      localStorage.setItem('stp-look', next);
    } catch {
      /* ignore */
    }
    // The hash also carries the choice, for previews where storage is blocked.
    window.location.hash = next;
    window.location.reload();
  };
  return (
    <button className="look-switch" onClick={flip} aria-label="Switch globe style">
      {CLAY ? '🧸 Clay' : '🗺️ Classic'}
      {fps !== null && <span> · {fps} fps</span>}
    </button>
  );
}
