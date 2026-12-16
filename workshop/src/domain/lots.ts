import { type Candidates, candidatesFor } from "./matching";
import { type Random, secureRandom } from "./random";
import type { Lots, Person, PersonId, Rule } from "./round";

const SHUFFLE_ATTEMPTS = 100_000;
const LISTED_MAX = 10_000;

/**
 * Draws one of all valid distributions, each with the same probability.
 *
 * Shuffles and rejects invalid results, because repairing an invalid shuffle or
 * assigning person by person would favour some distributions. See docs/auslosung.md.
 * Throws if the rules cannot be satisfied; call assessRules first.
 */
export function drawLots(
  people: readonly Person[],
  rules: readonly Rule[],
  random: Random = secureRandom,
  attempts = SHUFFLE_ATTEMPTS,
): Lots {
  const candidates = candidatesFor(people, rules);
  const fixed = rules.filter((r) => r.type === "fixed");
  const givers = people
    .map((p) => p.id)
    .filter((id) => !fixed.some((r) => r.a === id));
  const receivers = people
    .map((p) => p.id)
    .filter((id) => !fixed.some((r) => r.b === id));
  const fixedPairs = fixed.map((r) => [r.a, r.b] as const);

  for (let i = 0; i < attempts; i++) {
    const pairs = shuffleOnce(givers, receivers, candidates, random);
    if (pairs) return Object.fromEntries([...fixedPairs, ...pairs]);
  }

  // Rules so tight that shuffling hardly ever hits: few distributions are left,
  // so list them and pick one.
  const all = listLots(candidates, LISTED_MAX);
  const chosen = all.length ? all[random(all.length)] : undefined;
  if (!chosen) throw new Error("The rules allow no valid distribution");
  return chosen;
}

/** One Fisher-Yates shuffle, given up at the first forbidden pair. */
function shuffleOnce(
  givers: readonly PersonId[],
  receivers: readonly PersonId[],
  candidates: Candidates,
  random: Random,
): [PersonId, PersonId][] | null {
  const pool = [...receivers];
  const pairs: [PersonId, PersonId][] = [];
  for (const giver of givers) {
    const [receiver] = pool.splice(random(pool.length), 1);
    if (!receiver || !candidates.get(giver)?.includes(receiver)) return null;
    pairs.push([giver, receiver]);
  }
  return pairs;
}

/** Lists valid distributions, most constrained giver first, up to a maximum. */
export function listLots(candidates: Candidates, max: number): Lots[] {
  const found: Lots[] = [];
  const search = (open: Candidates, lots: Lots) => {
    if (found.length >= max) return;
    const [next] = [...open].sort(([, a], [, b]) => a.length - b.length);
    if (!next) {
      found.push(lots);
      return;
    }
    const [giver, receivers] = next;
    for (const receiver of receivers) {
      const rest = [...open]
        .filter(([id]) => id !== giver)
        .map(([id, left]) => [id, left.filter((r) => r !== receiver)] as const);
      search(new Map(rest), { ...lots, [giver]: receiver });
    }
  };
  search(candidates, {});
  return found;
}
