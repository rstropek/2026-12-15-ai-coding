import { useEffect, useRef } from "react";
import type { Assessment } from "@/domain/assess";
import {
  type Person,
  type PersonId,
  personById,
  type Round,
  type Rule,
  ruleKey,
} from "@/domain/round";
import { useGame } from "@/game/GameProvider";
import { Icon } from "./Icon";
import { NameChip } from "./parts";

function ruleSentence(round: Round, { type, a, b }: Rule): string {
  const [one, other] = [personById(round, a).name, personById(round, b).name];
  return type === "exclude"
    ? `${one} und ${other} ziehen einander nicht`
    : `${one} beschenkt ${other}`;
}

interface RuleListProps {
  readonly assessment: Assessment | null;
  readonly onRemoved: () => void;
}

export function RuleList({ assessment, onRemoved }: RuleListProps) {
  const { state, dispatch } = useGame();
  const { round } = state;
  const clashing = new Set(
    assessment?.status === "impossible"
      ? assessment.conflict.rules.map(ruleKey)
      : [],
  );
  if (!round.rules.length) return null;
  return (
    <ul className="rule-list">
      {round.rules.map((rule) => {
        const key = ruleKey(rule);
        return (
          <li key={key}>
            <p>
              <NameChip person={rule.a} />{" "}
              {rule.type === "exclude" ? "und" : "beschenkt"}{" "}
              <NameChip person={rule.b} />
              {rule.type === "exclude" && " ziehen einander nicht"}
              {clashing.has(key) && (
                <>
                  {" "}
                  <span className="clash">Widerspruch</span>
                </>
              )}
            </p>
            <button
              type="button"
              className="icon-button"
              aria-label={`Regel entfernen: ${ruleSentence(round, rule)}`}
              onClick={() => {
                dispatch({ type: "removeRule", key });
                onRemoved();
              }}
            >
              <Icon name="close" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export interface RuleDraft {
  readonly type: Rule["type"];
  readonly a: PersonId;
  readonly b: PersonId;
  readonly error: string;
}

export const NEW_RULE: RuleDraft = { type: "exclude", a: "", b: "", error: "" };

interface RuleFormProps {
  readonly id: string;
  readonly draft: RuleDraft;
  readonly onChange: (draft: RuleDraft) => void;
  readonly onSave: () => void;
  readonly onCancel: () => void;
}

export function RuleForm(props: RuleFormProps) {
  const { id, draft, onChange, onSave, onCancel } = props;
  const { people } = useGame().state.round;
  const change = (part: Partial<RuleDraft>) =>
    onChange({ ...draft, ...part, error: "" });
  const exclude = draft.type === "exclude";

  // The button that opened the form is gone, so the focus has to move in here.
  const form = useRef<HTMLFormElement>(null);
  const firstField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    firstField.current?.focus({ preventScroll: true });
    form.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <form
      id={id}
      className="rule-form"
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <fieldset>
        <legend className="sr-only">Art der Regel</legend>
        <div className="segments">
          <label>
            <input
              type="radio"
              name="type"
              checked={exclude}
              ref={firstField}
              onChange={() => change({ type: "exclude" })}
            />
            Ausschluss
          </label>
          <label>
            <input
              type="radio"
              name="type"
              checked={!exclude}
              onChange={() => change({ type: "fixed" })}
            />
            Fixe Kombination
          </label>
        </div>
      </fieldset>
      <div className="rule-sentence">
        <PersonSelect
          label={exclude ? "Wer?" : "Wer schenkt?"}
          placeholder="Wer?"
          people={people}
          value={draft.a}
          onChange={(a) => change({ a })}
        />
        <span>{exclude ? "und" : "beschenkt"}</span>
        <PersonSelect
          label={exclude ? "Und wer noch?" : "Wen?"}
          placeholder={exclude ? "Wer?" : "Wen?"}
          people={people}
          value={draft.b}
          onChange={(b) => change({ b })}
        />
      </div>
      <p className="rule-note">
        {exclude ? "ziehen einander nicht." : "Gilt nur in diese Richtung."}
      </p>
      {draft.error && (
        <p className="error" role="alert">
          <Icon name="warning" />
          {draft.error}
        </p>
      )}
      <button type="button" className="button-secondary" onClick={onCancel}>
        Abbrechen
      </button>
    </form>
  );
}

interface PersonSelectProps {
  readonly label: string;
  readonly placeholder: string;
  readonly people: readonly Person[];
  readonly value: PersonId;
  readonly onChange: (id: PersonId) => void;
}

function PersonSelect(props: PersonSelectProps) {
  const { label, placeholder, people, value, onChange } = props;
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{placeholder}</option>
      {people.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
