import type { ReactNode } from "react";
import { type PersonId, personById, positionOf } from "@/domain/round";
import { REVEAL_CHORD } from "@/domain/scale";
import { useGame } from "@/game/GameProvider";
import { Gift } from "./Gift";
import { RoundGlockenspiel } from "./Glockenspiel";
import {
  ChapterStrip,
  cssVars,
  OrganisationLink,
  ScreenTitle,
  Screw,
  toneStyle,
} from "./parts";
import { Wichtel } from "./Wichtel";

/**
 * The longest word decides, so that names fill the plate without being cut off.
 * Relative to the width of the app: a word needs about 0.66 em per letter.
 */
export function nameSize(name: string): string {
  const longest = Math.max(...name.split(/[\s-]/).map((word) => word.length));
  return `clamp(34px, ${Math.round(76 / (longest * 0.66))}cqw, 92px)`;
}

interface TurnPlateProps {
  readonly turn: PersonId;
  readonly leadIn: string;
  readonly headline: string;
  readonly size: string;
  /** Without the round glockenspiel above it. */
  readonly alone?: boolean;
  readonly titleClass?: string;
  readonly children: ReactNode;
}

/** The person's own bar fills the screen. */
function TurnPlate(props: TurnPlateProps) {
  const { turn, leadIn, headline, size, alone, titleClass, children } = props;
  const { round } = useGame().state;
  return (
    <div className={alone ? "stage alone" : "stage"}>
      <div
        className="turn-plate plate"
        style={toneStyle(positionOf(round, turn))}
      >
        <Screw angle={-35} />
        <ScreenTitle {...(titleClass && { className: titleClass })}>
          {leadIn} <b style={cssVars({ "--size": size })}>{headline}</b>
        </ScreenTitle>
        <div className="figure">{children}</div>
        <Screw angle={25} />
      </div>
    </div>
  );
}

interface TurnProps {
  readonly turn: PersonId;
}

export function PassScreen({ turn }: TurnProps) {
  const { state, dispatch } = useGame();
  const { round } = state;
  const person = personById(round, turn);
  return (
    <section className="screen">
      <ChapterStrip now="Herumreichen" />
      <div className="round">
        <div className="round-head">
          <span>
            {round.opened.length} von {round.people.length} waren dran
          </span>
          <OrganisationLink />
        </div>
        <RoundGlockenspiel />
      </div>
      <TurnPlate
        turn={turn}
        leadIn="Gib das Handy an"
        headline={person.name}
        size={nameSize(person.name)}
      >
        <Wichtel person={person} />
      </TurnPlate>
      <footer className="foot">
        <p className="say">Alle anderen schauen kurz weg.</p>
        <button
          type="button"
          className="button-primary"
          onClick={() => dispatch({ type: "confirmIdentity" })}
        >
          Ich bin {person.name}
        </button>
      </footer>
    </section>
  );
}

export function ClosedScreen({ turn }: TurnProps) {
  const { state, dispatch, strike } = useGame();
  const { round } = state;
  const unwrap = () => {
    dispatch({ type: "unwrap" });
    for (const [i, midi] of REVEAL_CHORD.entries())
      strike({ midi, delay: 0.3 + i * 0.11 });
  };
  return (
    <section className="screen">
      <ChapterStrip now="Herumreichen" />
      <TurnPlate
        turn={turn}
        leadIn={`Hallo ${personById(round, turn).name}!`}
        headline="Pack dein Geschenk aus"
        size="min(40px, 10.2cqw)"
        alone
      >
        <button
          type="button"
          className="gift-button"
          aria-label="Geschenk auspacken"
          onClick={unwrap}
        >
          <Gift opener={positionOf(round, turn)} />
        </button>
      </TurnPlate>
      <footer className="foot">
        <p className="say tall">Tipp auf das Geschenk</p>
      </footer>
    </section>
  );
}

/**
 * Colour and sound belong to the person who unwraps. The receiver only appears
 * as a name and a figure, so the screen gives nothing away from a distance.
 */
export function OpenScreen({ turn }: TurnProps) {
  const { state, dispatch } = useGame();
  const { round } = state;
  const receiverId = round.lots?.[turn];
  if (!receiverId) throw new Error("An open gift needs a lot");
  const receiver = personById(round, receiverId);
  return (
    <section className="screen">
      <ChapterStrip now="Herumreichen" />
      <TurnPlate
        turn={turn}
        leadIn="Du beschenkst"
        headline={receiver.name}
        size={nameSize(receiver.name)}
        alone
        titleClass="reveal"
      >
        <div className="opened">
          <Gift opener={positionOf(round, turn)} receiver={receiver} />
        </div>
      </TurnPlate>
      <footer className="foot">
        <button
          type="button"
          className="button-primary reveal"
          onClick={() => dispatch({ type: "hide" })}
        >
          Verstecken und weitergeben
        </button>
      </footer>
    </section>
  );
}
