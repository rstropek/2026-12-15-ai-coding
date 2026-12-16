import type { Conflict } from "@/domain/assess";
import type { NameProblem, PersonId, RuleProblem } from "@/domain/round";

const list = new Intl.ListFormat("de", { type: "conjunction" });

/** Explains in one or two sentences why the rules do not work out. */
export function describeConflict(
  conflict: Conflict,
  nameOf: (id: PersonId) => string,
): string {
  const names = (ids: readonly PersonId[]) => list.format(ids.map(nameOf));
  switch (conflict.reason) {
    case "sameReceiver":
      return `${names(conflict.givers)} sollen beide fix ${nameOf(conflict.receiver)} beschenken. Entferne eine der beiden Regeln.`;
    case "sameGiver":
      return `${nameOf(conflict.giver)} soll zwei Personen fix beschenken: ${names(conflict.receivers)}. Entferne eine der beiden Regeln.`;
    case "fixedButExcluded":
      return `${nameOf(conflict.giver)} soll ${nameOf(conflict.receiver)} fix beschenken, aber die beiden dürfen einander nicht ziehen. Entferne eine der beiden Regeln.`;
    case "noReceiver":
      return `Für ${nameOf(conflict.giver)} bleibt niemand zum Beschenken übrig. Entferne eine Regel.`;
    case "noGiver":
      return `${nameOf(conflict.receiver)} würde kein Geschenk bekommen. Entferne eine Regel.`;
    case "bottleneck": {
      const verb = conflict.receivers.length === 1 ? "bleibt" : "bleiben";
      return `Für ${names(conflict.givers)} ${verb} zusammen nur ${names(conflict.receivers)} zum Beschenken übrig. Entferne eine Regel.`;
    }
  }
}

export function describeNameProblem(
  problem: NameProblem,
  name: string,
): string {
  return problem === "empty"
    ? "Bitte gib einen Namen ein."
    : `${name} ist schon dabei.`;
}

export function describeRuleProblem(problem: RuleProblem): string {
  return problem === "samePerson"
    ? "Wähle zwei verschiedene Personen."
    : "Diese Regel gibt es schon.";
}
