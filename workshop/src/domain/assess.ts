import { candidatesFor, findMatching, isOnlyMatching } from "./matching";
import type { Person, PersonId, Rule } from "./round";

/** Why no valid distribution exists. `rules` lists every rule involved. */
export type Conflict = { readonly rules: readonly Rule[] } & (
  | {
      readonly reason: "sameReceiver";
      readonly givers: readonly [PersonId, PersonId];
      readonly receiver: PersonId;
    }
  | {
      readonly reason: "sameGiver";
      readonly giver: PersonId;
      readonly receivers: readonly [PersonId, PersonId];
    }
  | {
      readonly reason: "fixedButExcluded";
      readonly giver: PersonId;
      readonly receiver: PersonId;
    }
  | { readonly reason: "noReceiver"; readonly giver: PersonId }
  | { readonly reason: "noGiver"; readonly receiver: PersonId }
  | {
      readonly reason: "bottleneck";
      readonly givers: readonly PersonId[];
      readonly receivers: readonly PersonId[];
    }
);

export type Assessment =
  | { readonly status: "ok" }
  /** Only one distribution is possible, so everyone can work it out. */
  | { readonly status: "predictable" }
  | { readonly status: "impossible"; readonly conflict: Conflict };

/** Checks before the draw whether the rules work, most tangible reason first. */
export function assessRules(
  people: readonly Person[],
  rules: readonly Rule[],
): Assessment {
  const conflict =
    findRuleClash(rules) ?? findLeftOver(people, rules) ?? undefined;
  if (conflict) return { status: "impossible", conflict };

  const candidates = candidatesFor(people, rules);
  const matching = findMatching(candidates);
  if (!matching.ok) {
    const { givers, receivers } = matching.bottleneck;
    return {
      status: "impossible",
      conflict: {
        reason: "bottleneck",
        givers,
        receivers,
        rules: rulesNarrowing(givers, receivers, rules),
      },
    };
  }
  return {
    status: isOnlyMatching(candidates, matching.lots) ? "predictable" : "ok",
  };
}

/** Two rules that contradict each other directly. */
function findRuleClash(rules: readonly Rule[]): Conflict | null {
  const fixed = rules.filter((r) => r.type === "fixed");
  for (const [i, one] of fixed.entries()) {
    for (const other of fixed.slice(i + 1)) {
      if (one.b === other.b)
        return {
          reason: "sameReceiver",
          givers: [one.a, other.a],
          receiver: one.b,
          rules: [one, other],
        };
      if (one.a === other.a)
        return {
          reason: "sameGiver",
          giver: one.a,
          receivers: [one.b, other.b],
          rules: [one, other],
        };
    }
    const exclusion = rules.find(
      (r) =>
        r.type === "exclude" &&
        [r.a, r.b].includes(one.a) &&
        [r.a, r.b].includes(one.b),
    );
    if (exclusion)
      return {
        reason: "fixedButExcluded",
        giver: one.a,
        receiver: one.b,
        rules: [one, exclusion],
      };
  }
  return null;
}

/** A single person who could give to nobody or receive from nobody. */
function findLeftOver(
  people: readonly Person[],
  rules: readonly Rule[],
): Conflict | null {
  const candidates = candidatesFor(people, rules);
  for (const [giver, receivers] of candidates) {
    if (!receivers.length)
      return {
        reason: "noReceiver",
        giver,
        rules: rulesNarrowing([giver], [], rules),
      };
  }
  const reachable = new Set([...candidates.values()].flat());
  for (const { id } of people) {
    if (!reachable.has(id))
      return {
        reason: "noGiver",
        receiver: id,
        rules: rules.filter(
          (r) => r.type === "fixed" || r.a === id || r.b === id,
        ),
      };
  }
  return null;
}

/** The rules that keep these givers from anyone outside the given receivers. */
function rulesNarrowing(
  givers: readonly PersonId[],
  receivers: readonly PersonId[],
  rules: readonly Rule[],
): Rule[] {
  const blocks = (giver: PersonId, receiver: PersonId) =>
    givers.includes(giver) && !receivers.includes(receiver);
  return rules.filter((r) =>
    r.type === "exclude"
      ? blocks(r.a, r.b) || blocks(r.b, r.a)
      : givers.includes(r.a) || !receivers.includes(r.b),
  );
}
