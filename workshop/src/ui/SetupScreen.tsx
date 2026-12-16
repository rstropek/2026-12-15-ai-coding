import { useRef, useState } from "react";
import { type Assessment, assessRules } from "@/domain/assess";
import { drawLots } from "@/domain/lots";
import { checkRule, MIN_PEOPLE, personById, type Round } from "@/domain/round";
import { useGame } from "@/game/GameProvider";
import { Icon } from "./Icon";
import { describeConflict, describeRuleProblem } from "./messages";
import { barWidth, NameBar, NameField } from "./NameList";
import { ChapterStrip, cssVars, Rails, ScreenTitle } from "./parts";
import { NEW_RULE, type RuleDraft, RuleForm, RuleList } from "./Rules";

const RULE_FORM = "rule-form";

/** Chapter one: names, rules and the draw on a single screen. */
export function SetupScreen() {
  const { state, dispatch, saved } = useGame();
  const { round } = state;
  const { people, rules } = round;
  const missing = MIN_PEOPLE - people.length;
  const assessment = missing > 0 ? null : assessRules(people, rules);

  const [draft, setDraft] = useState<RuleDraft | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const rulesArea = useRef<HTMLDivElement>(null);
  const rulesTitle = useRef<HTMLHeadingElement>(null);

  const goToNameField = () => {
    nameField.current?.focus({ preventScroll: true });
    nameField.current?.form?.scrollIntoView({ block: "nearest" });
  };
  const goToRules = () => {
    rulesTitle.current?.focus({ preventScroll: true });
    rulesArea.current?.scrollIntoView({ block: "start" });
  };

  const saveRule = () => {
    if (!draft) return;
    const { type, a, b } = draft;
    const problem = checkRule(round, { type, a, b });
    if (problem) {
      setDraft({ ...draft, error: describeRuleProblem(problem) });
      return;
    }
    dispatch({ type: "addRule", rule: { type, a, b } });
    setDraft(null);
    rulesTitle.current?.focus({ preventScroll: true });
  };

  return (
    <section className="screen">
      <ChapterStrip now="Vorbereiten" />
      <div className="scroll">
        <div className="names">
          <ScreenTitle>Wer macht beim Wichteln mit?</ScreenTitle>
          {people.length === 0 && (
            <p className="lead">
              Trag alle Namen ein und lose aus. Dann geht das Handy reihum, und
              jede Person packt ihr Geschenk aus.
            </p>
          )}
          {!saved && (
            <p className="status boxed" role="status">
              <Icon name="warning" />
              <span>
                Dieser Browser speichert nichts. Schließ die Seite erst, wenn
                alle dran waren.
              </span>
            </p>
          )}
          <div className="name-bars">
            <Rails direction="down" />
            <ol className="bar-list">
              {people.map((person, i) => (
                <NameBar
                  key={person.id}
                  person={person}
                  position={i}
                  fresh={fresh === i}
                  onRemove={() => {
                    dispatch({ type: "removePerson", person: person.id });
                    setDraft(null);
                    setFresh(null);
                    nameField.current?.focus({ preventScroll: true });
                  }}
                />
              ))}
            </ol>
            <NameField
              ref={nameField}
              onAdded={() => {
                setFresh(people.length);
                // Wait until the new bar has pushed the field down.
                requestAnimationFrame(goToNameField);
              }}
            />
            {missing > 1 && <FreePlaces from={people.length + 1} />}
          </div>
          {people.length > 0 && (
            <p className="hint">
              Tipp auf einen Wichtel, dann wechselt er das Instrument.
            </p>
          )}
        </div>
        <div className="rules" ref={rulesArea}>
          <h2 tabIndex={-1} ref={rulesTitle}>
            Regeln
          </h2>
          <p>
            {missing > 0
              ? "Wenn ihr welche braucht: Sobald 3 Personen dabei sind, kannst du sie hier festlegen."
              : "Du kannst auch ohne Regeln auslosen."}
          </p>
          <RuleList
            assessment={assessment}
            onRemoved={() => rulesTitle.current?.focus({ preventScroll: true })}
          />
          {missing <= 0 &&
            (draft ? (
              <RuleForm
                id={RULE_FORM}
                draft={draft}
                onChange={setDraft}
                onSave={saveRule}
                onCancel={() => {
                  setDraft(null);
                  rulesTitle.current?.focus({ preventScroll: true });
                }}
              />
            ) : (
              <button
                type="button"
                className="button-secondary"
                onClick={() => setDraft(NEW_RULE)}
              >
                Regel hinzufügen
              </button>
            ))}
        </div>
      </div>
      <footer className="foot">
        {draft ? (
          <SaveRule ready={draft.a !== "" && draft.b !== ""} />
        ) : (
          <>
            {assessment && (
              <div className="summary">
                <AssessmentStatus assessment={assessment} round={round} />
                <button type="button" className="link" onClick={goToNameField}>
                  Person dazu
                </button>
                <button type="button" className="link" onClick={goToRules}>
                  {ruleCount(rules.length)}
                </button>
              </div>
            )}
            <button
              type="button"
              className="button-primary"
              disabled={!assessment || assessment.status === "impossible"}
              onClick={() =>
                dispatch({ type: "draw", lots: drawLots(people, rules) })
              }
            >
              {drawLabel(missing)}
            </button>
          </>
        )}
      </footer>
    </section>
  );
}

function ruleCount(count: number): string {
  if (count === 0) return "Regeln";
  return count === 1 ? "1 Regel" : `${count} Regeln`;
}

function drawLabel(missing: number): string {
  if (missing <= 0) return "Jetzt auslosen";
  return missing === 1 ? "Noch 1 Person" : `Noch ${missing} Personen`;
}

/** Shows how many people are needed at least. */
function FreePlaces({ from }: { from: number }) {
  const places = Array.from({ length: MIN_PEOPLE - from }, (_, i) => from + i);
  return (
    <ol className="bar-list">
      {places.map((position) => (
        <li
          key={position}
          className="free-place"
          style={cssVars({ "--width": barWidth(position, position) })}
        >
          Platz für Person {position + 1}
        </li>
      ))}
    </ol>
  );
}

function SaveRule({ ready }: { ready: boolean }) {
  return (
    <>
      <p className="status">
        Neue Regel:{" "}
        {ready ? "Jetzt nur noch speichern." : "Wähle zwei Personen."}
      </p>
      <button
        type="submit"
        form={RULE_FORM}
        className="button-primary"
        disabled={!ready}
      >
        Regel speichern
      </button>
    </>
  );
}

interface AssessmentStatusProps {
  readonly assessment: Assessment;
  readonly round: Round;
}

function AssessmentStatus({ assessment, round }: AssessmentStatusProps) {
  switch (assessment.status) {
    case "ok":
      return (
        <p className="status" role="status">
          <Icon name="check" />
          Passt!
        </p>
      );
    case "predictable":
      return (
        <p className="status boxed" role="status">
          <Icon name="warning" />
          <span>
            Es gibt nur eine mögliche Verteilung. Alle können sich ausrechnen,
            wer wen beschenkt.
          </span>
        </p>
      );
    case "impossible":
      return (
        <p className="status boxed blocked" role="status">
          <Icon name="blocked" />
          <span>
            {describeConflict(
              assessment.conflict,
              (id) => personById(round, id).name,
            )}
          </span>
        </p>
      );
  }
}
