// Builds src/data/world.json: the world at 1:110m, with the 11 Southeast Asian
// countries swapped in at the more detailed 1:50m (Singapore is missing from 110m).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';

const require = createRequire(import.meta.url);
const SEA = ['096', '116', '360', '418', '458', '104', '608', '702', '764', '626', '704'];

const load = (res) => {
  const topo = require(`world-atlas/countries-${res}.json`);
  return feature(topo, topo.objects.countries).features;
};

const round = (c) => (typeof c[0] === 'number' ? [+c[0].toFixed(2), +c[1].toFixed(2)] : c.map(round));
const slim = (f) => ({
  type: 'Feature',
  id: f.id,
  properties: { name: f.properties.name },
  geometry: { type: f.geometry.type, coordinates: round(f.geometry.coordinates) },
});

const world = load('110m').filter((f) => f.id && !SEA.includes(f.id) && f.properties.name !== 'Antarctica');
const sea = load('50m').filter((f) => SEA.includes(f.id));
const out = { type: 'FeatureCollection', features: [...world, ...sea].map(slim) };
writeFileSync(new URL('../src/data/world.json', import.meta.url), JSON.stringify(out));
console.log(`wrote ${out.features.length} countries`);
