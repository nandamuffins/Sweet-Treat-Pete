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

export const TREATS_PER_VISIT = 2;

export const treatByName = (country, name) => country.treats.find((t) => t.name === name) || country.treats[0];

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/**
 * The 2 treats a country shows on this trip. Each new trip (rotation + 1) moves on to
 * the next pair in the country's pool, so replays show different treats.
 */
export function treatsFor(country, rotation = 0) {
  const pool = country.treats;
  const n = Math.min(TREATS_PER_VISIT, pool.length);
  return Array.from({ length: n }, (_, i) => pool[(rotation * TREATS_PER_VISIT + i) % pool.length]);
}

/**
 * Builds a leg's quiz round: 2 questions per country (one multiple choice about the
 * treats the player saw, one tap-the-map), mixed so the same country never comes twice
 * in a row where that can be avoided. Every question uses only the verified content.
 */
export function buildQuiz(ids, rotation) {
  const shown = Object.fromEntries(ids.map((id) => [id, treatsFor(byId[id], rotation)]));
  const otherTreats = (id) =>
    shuffle(
      [
        ...ids.filter((o) => o !== id).flatMap((o) => shown[o]),
        ...COUNTRIES.filter((c) => !ids.includes(c.id)).flatMap((c) => treatsFor(c, rotation)),
      ].map((t) => t.name),
    );

  const questions = ids.flatMap((id) => {
    const c = byId[id];
    const treat = pick(shown[id]);
    let mc;
    if (Math.random() < 0.5) {
      const ownNames = new Set(shown[id].map((t) => t.name));
      const wrong = [...new Set(otherTreats(id).filter((n) => !ownNames.has(n)))].slice(0, 3);
      const options = shuffle([treat.name, ...wrong]);
      mc = {
        type: 'mc',
        id,
        treat: treat.name,
        q: `Which treat did you find in ${c.name}?`,
        options,
        answer: options.indexOf(treat.name),
        hint: `Think back to ${c.name}. One of its treats is "${treat.kid}"`,
      };
    } else {
      const others = shuffle(COUNTRIES.filter((o) => o.id !== id));
      const legOthers = others.filter((o) => ids.includes(o.id));
      const rest = others.filter((o) => !ids.includes(o.id));
      const options = shuffle([c, ...[...legOthers, ...rest].slice(0, 3)]).map((o) => o.name);
      mc = {
        type: 'mc',
        id,
        treat: treat.name,
        q: `Where did you find ${treat.name}?`,
        options,
        answer: options.indexOf(c.name),
        hint: `It was the stop described as "${c.tagline}".`,
      };
    }
    return [mc, { type: 'tap', id, treat: treat.name, hint: c.tapHint }];
  });

  const queue = shuffle(questions);
  for (let i = 1; i < queue.length; i++) {
    if (queue[i].id === queue[i - 1].id) {
      const j = queue.findIndex((q, k) => k > i && q.id !== queue[i].id && (!queue[k + 1] || queue[k + 1].id !== queue[i - 1].id));
      if (j > 0) [queue[i], queue[j]] = [queue[j], queue[i]];
    }
  }
  return queue;
}
