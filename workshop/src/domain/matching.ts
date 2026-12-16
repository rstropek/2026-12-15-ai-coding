import type { Lots, Person, PersonId, Rule } from "./round";

/** For every giver, the receivers the rules leave open. */
export type Candidates = ReadonlyMap<PersonId, readonly PersonId[]>;

export function candidatesFor(
  people: readonly Person[],
  rules: readonly Rule[],
): Candidates {
  const ids = people.map((p) => p.id);
  const allows = (giver: PersonId, receiver: PersonId) =>
    giver !== receiver &&
    rules.every((r) =>
      r.type === "fixed"
        ? (r.a === giver) === (r.b === receiver)
        : !(
            (r.a === giver && r.b === receiver) ||
            (r.b === giver && r.a === receiver)
          ),
    );
  return new Map(ids.map((g) => [g, ids.filter((r) => allows(g, r))]));
}

/** These givers together have fewer receivers than they need. */
export interface Bottleneck {
  readonly givers: readonly PersonId[];
  readonly receivers: readonly PersonId[];
}

export type Matching =
  | { readonly ok: true; readonly lots: Lots }
  | { readonly ok: false; readonly bottleneck: Bottleneck };

/**
 * Finds one valid distribution, or proves that there is none (Kuhn's algorithm).
 * If a giver cannot be placed, everyone reached during the search forms a
 * bottleneck in the sense of Hall's theorem.
 */
export function findMatching(candidates: Candidates): Matching {
  const giverOf = new Map<PersonId, PersonId>();

  for (const start of candidates.keys()) {
    const visited = new Set<PersonId>();
    const place = (giver: PersonId): boolean => {
      for (const receiver of candidates.get(giver) ?? []) {
        if (visited.has(receiver)) continue;
        visited.add(receiver);
        const current = giverOf.get(receiver);
        if (current === undefined || place(current)) {
          giverOf.set(receiver, giver);
          return true;
        }
      }
      return false;
    };
    if (!place(start)) {
      const displaced = [...visited].flatMap((r) => giverOf.get(r) ?? []);
      const stuck = new Set([start, ...displaced]);
      return {
        ok: false,
        bottleneck: {
          givers: [...candidates.keys()].filter((id) => stuck.has(id)),
          receivers: [...candidates.keys()].filter((id) => visited.has(id)),
        },
      };
    }
  }
  return {
    ok: true,
    lots: Object.fromEntries([...giverOf].map(([r, g]) => [g, r])),
  };
}

/** True if no other valid distribution exists besides the given one. */
export function isOnlyMatching(candidates: Candidates, lots: Lots): boolean {
  // A different distribution must differ for at least one giver, so it is enough
  // to forbid each pair once. This stays fast where counting would explode.
  return [...candidates.keys()].every((giver) => {
    const without = new Map(candidates);
    without.set(
      giver,
      (candidates.get(giver) ?? []).filter((r) => r !== lots[giver]),
    );
    return !findMatching(without).ok;
  });
}
