import world from '../data/world.json';
import { SEA_IDS } from '../game/content.js';

// A tiny flat map of the region with the current country highlighted ("you are here").
const BOX = { west: 90, east: 142, north: 29, south: -12 };
const W = 120;
const H = Math.round((W * (BOX.north - BOX.south)) / (BOX.east - BOX.west));

const project = ([lng, lat]) => [
  (((lng - BOX.west) / (BOX.east - BOX.west)) * W).toFixed(1),
  (((BOX.north - lat) / (BOX.north - BOX.south)) * H).toFixed(1),
];

const ringPath = (ring) => 'M' + ring.map((p) => project(p).join(',')).join('L') + 'Z';
const featurePath = (f) => {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  return polys.map((poly) => poly.map(ringPath).join('')).join('');
};

const inBox = (f) => {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  return polys.some((poly) => poly[0].some(([lng, lat]) => lng > BOX.west - 5 && lng < BOX.east + 5 && lat > BOX.south - 5 && lat < BOX.north + 5));
};

const SHAPES = world.features.filter(inBox).map((f) => ({ id: f.id, d: featurePath(f), sea: SEA_IDS.has(f.id) }));

export default function LocatorMap({ countryId, country }) {
  const [x, y] = project([country.lng, country.lat]);
  return (
    <div className="locator" aria-label={`${country.name} on a map of Southeast Asia`}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <rect width={W} height={H} fill="#cfe6fb" />
        {SHAPES.map((s) => (
          <path key={s.id} d={s.d} className={s.id === countryId ? 'here' : s.sea ? 'sea' : 'other'} />
        ))}
        {country.small && <circle cx={x} cy={y} r="5" className="here-ring" />}
      </svg>
      <span>you are here</span>
    </div>
  );
}
