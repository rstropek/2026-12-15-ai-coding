import { useEffect, useRef } from "react";
import { personById, type Round } from "@/domain/round";
import { useGame } from "@/game/GameProvider";
import type { Question } from "@/game/state";

interface Wording {
  readonly title: string;
  readonly text: string;
  readonly no: string;
  readonly yes: string;
}

function wording(question: Question, round: Round): Wording {
  switch (question.kind) {
    case "overview":
      return {
        title: "Achtung, Spoiler! Wirklich anzeigen?",
        text: "In der Übersicht steht, wer wen beschenkt. Auch, wer dich beschenkt.",
        no: "Lieber nicht",
        yes: "Trotzdem anzeigen",
      };
    case "reopen": {
      const { name } = personById(round, question.person);
      return {
        title: `Ist das Handy bei ${name}?`,
        text: `Das Geschenk von ${name} lässt sich dann noch einmal öffnen.`,
        no: "Abbrechen",
        yes: "Ja, noch einmal öffnen",
      };
    }
    case "edit":
      return {
        title: "Dann wird neu ausgelost",
        text: "Wenn du Namen oder Regeln änderst, gelten die bisherigen Lose nicht mehr.",
        no: "Lose behalten",
        yes: "Lose verwerfen und ändern",
      };
    case "reset":
      return {
        title: "Neue Runde beginnen?",
        text: "Alle Namen, Regeln und Lose dieser Runde werden gelöscht.",
        no: "Runde behalten",
        yes: "Löschen und neu beginnen",
      };
  }
}

/** Asks before something is revealed or lost. The safe answer comes first. */
export function QuestionSheet({ question }: { question: Question }) {
  const { state, dispatch } = useGame();
  const { title, text, no, yes } = wording(question, state.round);
  const heading = useRef<HTMLHeadingElement>(null);

  const opener = useRef<Element>(null);
  useEffect(() => {
    opener.current ??= document.activeElement;
    heading.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dispatch({ type: "cancel" });
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener.current instanceof HTMLElement)
        opener.current.focus({ preventScroll: true });
    };
  }, [dispatch]);

  return (
    <div className="veil">
      {/* For the mouse only. The keyboard has Escape and the safe answer. */}
      <button
        type="button"
        className="veil-cancel"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => dispatch({ type: "cancel" })}
      />
      <div
        className="sheet"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="question-title"
        aria-describedby="question-text"
      >
        <h2 id="question-title" tabIndex={-1} ref={heading}>
          {title}
        </h2>
        <p id="question-text">{text}</p>
        <div className="sheet-answers">
          <button
            type="button"
            className="button-primary"
            onClick={() => dispatch({ type: "cancel" })}
          >
            {no}
          </button>
          <button
            type="button"
            className="button-secondary"
            onClick={() => dispatch({ type: "confirm" })}
          >
            {yes}
          </button>
        </div>
      </div>
    </div>
  );
}
