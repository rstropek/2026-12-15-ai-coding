import { useState } from "react";
import {
  checkName,
  cleanName,
  MAX_NAME_LENGTH,
  type Person,
} from "@/domain/round";
import { scaleStep } from "@/domain/scale";
import { useGame } from "@/game/GameProvider";
import { Icon } from "./Icon";
import { describeNameProblem } from "./messages";
import { cssVars, Screw } from "./parts";
import { instrumentLabel, Wichtel } from "./Wichtel";

/** Bars narrow from 100 % to 80 %, spread over at least eight places. */
export function barWidth(position: number, people: number): string {
  const last = Math.max(people, 8) - 1;
  return `${100 - (Math.min(position, last) * 20) / last}%`;
}

interface NameBarProps {
  readonly person: Person;
  readonly position: number;
  /** Just added: the bar is struck once. */
  readonly fresh: boolean;
  readonly onRemove: () => void;
}

export function NameBar({ person, position, fresh, onRemove }: NameBarProps) {
  const { state, dispatch, strike } = useGame();
  const { tone, midi, color } = scaleStep(position);
  const instrument = instrumentLabel(person);
  return (
    <li
      className={fresh ? "name-bar plate fresh" : "name-bar plate"}
      style={cssVars({
        "--tone": color,
        "--width": barWidth(position, state.round.people.length),
      })}
    >
      <Screw angle={position * 50} />
      <button
        type="button"
        className="figure-button"
        aria-label={`Instrument von ${person.name} wechseln, jetzt ${instrument}`}
        onClick={() => {
          dispatch({ type: "changeInstrument", person: person.id });
          strike({ midi });
        }}
      >
        <Wichtel person={person} />
      </button>
      <span className="name-bar-text">
        <b>{person.name}</b>
        <span>
          {instrument}, Ton {tone}
        </span>
      </span>
      <button
        type="button"
        className="remove-button"
        aria-label={`${person.name} entfernen`}
        onClick={onRemove}
      >
        <Icon name="close" />
      </button>
      <Screw angle={80 - position * 40} />
    </li>
  );
}

interface NameFieldProps {
  readonly ref: React.Ref<HTMLInputElement>;
  readonly onAdded: () => void;
}

/** The next free bar. */
export function NameField({ ref, onAdded }: NameFieldProps) {
  const { state, dispatch, strike } = useGame();
  const { round } = state;
  const position = round.people.length;
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    const name = cleanName(typed);
    const problem = checkName(round, name);
    if (problem) {
      setTyped(name);
      setError(describeNameProblem(problem, name));
      return;
    }
    dispatch({ type: "addPerson", name });
    strike({ midi: scaleStep(position).midi });
    setTyped("");
    setError("");
    onAdded();
  };

  return (
    <form
      className="name-field"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <label htmlFor="name">
        {position ? "Noch jemand?" : "Wie heißt die erste Person?"}
      </label>
      <div
        className="free-bar"
        style={cssVars({ "--width": barWidth(position, position) })}
      >
        <Screw angle={30} />
        <input
          ref={ref}
          id="name"
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          placeholder="Name"
          value={typed}
          aria-invalid={error !== ""}
          aria-describedby="name-error"
          onChange={(event) => setTyped(event.target.value)}
        />
        <button type="submit" className="button-secondary">
          Dazu
        </button>
        <Screw angle={-60} />
      </div>
      <p id="name-error" role="alert" className={error ? "error" : undefined}>
        {error && (
          <>
            <Icon name="warning" />
            {error}
          </>
        )}
      </p>
    </form>
  );
}
