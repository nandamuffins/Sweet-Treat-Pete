import countries from '../data/countries.json';
import world from '../data/world.json';
import legs from '../data/legs.json';

export const COUNTRIES = countries;
export const SEA_IDS = new Set(countries.map((c) => c.id));
export const byId = Object.fromEntries(countries.map((c) => [c.id, c]));
export const worldName = Object.fromEntries(world.features.map((f) => [f.id, f.properties.name]));

// The trip is split into legs. Players visit every country in a leg, then one quiz
// round on the whole leg wins its treats.
export const LEGS = legs;
export const legOf = Object.fromEntries(legs.flatMap((l, i) => l.countries.map((id) => [id, i])));
// Country order everywhere (shelf, lists) follows the legs.
export const ORDERED = legs.flatMap((l) => l.countries.map((id) => byId[id]));

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
