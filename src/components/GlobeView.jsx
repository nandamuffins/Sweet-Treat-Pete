import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import * as THREE from 'three';
import world from '../data/world.json';
import { COUNTRIES, SEA_IDS } from '../game/content.js';

export const NORTH_POLE = { lat: 88, lng: 110 };
export const SEA_CENTER = { lat: 7, lng: 113 };

const COLORS = {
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
  // Always call the latest handlers (the globe library can hold on to old ones).
  const tapRef = useRef(onCountryTap);
  tapRef.current = onCountryTap;
  const oceanRef = useRef(onOceanTap);
  oceanRef.current = onOceanTap;
  const interactiveRef = useRef(false);
  const material = useMemo(
    () => new THREE.MeshPhongMaterial({ color: '#2f78c4', shininess: 8 }),
    [],
  );
  const quiz = mode === 'tap';
  const interactive = mode === 'pick' || mode === 'tap' || rightInset > 0;
  interactiveRef.current = interactive;
  const onPolygonClick = useMemo(() => (f) => interactiveRef.current && tapRef.current(f.id), []);
  const onGlobeClick = useMemo(() => () => interactiveRef.current && oceanRef.current(), []);

  const capColor = (f) => {
    if (flash && flash.id === f.id) return flash.kind === 'right' ? COLORS.right : COLORS.wrong;
    if (!SEA_IDS.has(f.id)) return COLORS.land;
    if (quiz) return COLORS.quiz;
    if (f.id === focusId) return COLORS.focus;
    if (doneIds.has(f.id)) return COLORS.done;
    if (!legIds.has(f.id)) return COLORS.later;
    return visitedIds.has(f.id) ? COLORS.learned : COLORS.sea;
  };
  const altitude = (f) => {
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
    <div className={`globe-wrap mode-${mode}`} style={{ right: rightInset }}>
      <Globe
        ref={ref}
        width={w - rightInset}
        height={h}
        backgroundColor="#0b1d3a"
        globeMaterial={material}
        showAtmosphere
        atmosphereColor="#a8d8ff"
        atmosphereAltitude={0.18}
        polygonsData={world.features}
        polygonCapColor={capColor}
        polygonSideColor={() => 'rgba(20, 40, 70, 0.35)'}
        polygonStrokeColor={(f) => (SEA_IDS.has(f.id) ? '#7a4a00' : 'rgba(80, 100, 130, 0.5)')}
        polygonAltitude={altitude}
        polygonsTransitionDuration={250}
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
