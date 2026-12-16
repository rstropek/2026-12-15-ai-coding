import { positionOf } from "@/domain/round";
import { useGame } from "@/game/GameProvider";
import { Icon } from "./Icon";
import { NameChip, ScreenTitle, toneStyle } from "./parts";

/** A separate area for whoever runs the round. Reachable between turns only. */
export function OrganisationScreen({ overview }: { overview: boolean }) {
  const { state, dispatch } = useGame();
  const { round } = state;
  const seen = round.people.filter((p) => round.opened.includes(p.id));

  return (
    <section className="screen organisation">
      <header className="top">
        <button
          type="button"
          className="link"
          onClick={() => dispatch({ type: "resume" })}
        >
          <Icon name="back" />
          Zurück zur Runde
        </button>
      </header>
      <div className="scroll">
        <ScreenTitle>Organisation</ScreenTitle>
        <section>
          <h2>Übersicht</h2>
          {overview ? (
            <Overview />
          ) : (
            <p>
              Hier steht, wer wen beschenkt. Wer das Handy in der Hand hat, kann
              das öffnen.
            </p>
          )}
          {/* One button for both states, so that it keeps the focus. */}
          <button
            type="button"
            className="button-secondary"
            onClick={() =>
              dispatch(
                overview
                  ? { type: "hideOverview" }
                  : { type: "ask", question: { kind: "overview" } },
              )
            }
          >
            {overview ? "Wieder verstecken" : "Übersicht anzeigen"}
          </button>
        </section>
        <section>
          <h2>Los vergessen?</h2>
          <p>
            {seen.length
              ? "Wer noch einmal nachschauen will, darf das Geschenk wieder öffnen."
              : "Noch niemand hat ein Geschenk ausgepackt."}
          </p>
          {seen.length > 0 && (
            <div className="reopen">
              {seen.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  className="plate"
                  style={toneStyle(positionOf(round, person.id))}
                  onClick={() =>
                    dispatch({
                      type: "ask",
                      question: { kind: "reopen", person: person.id },
                    })
                  }
                >
                  {person.name}
                </button>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2>Namen oder Regeln ändern</h2>
          <p>Danach muss neu ausgelost werden.</p>
          <button
            type="button"
            className="button-secondary"
            onClick={() =>
              dispatch({ type: "ask", question: { kind: "edit" } })
            }
          >
            Ändern
          </button>
        </section>
        <section>
          <h2>Neue Runde</h2>
          <p>Ersetzt diese Runde und beginnt mit leeren Namen.</p>
          <button
            type="button"
            className="button-secondary"
            onClick={() =>
              dispatch({ type: "ask", question: { kind: "reset" } })
            }
          >
            Neue Runde beginnen
          </button>
        </section>
      </div>
    </section>
  );
}

function Overview() {
  const { round } = useGame().state;
  return (
    <ul className="overview">
      {round.people.map(({ id }) => {
        const receiver = round.lots?.[id];
        return (
          receiver && (
            <li key={id}>
              <div>
                <NameChip person={id} />
                <small>
                  {round.opened.includes(id)
                    ? "hat ausgepackt"
                    : "noch nicht dran"}
                </small>
              </div>
              <Icon name="arrow" />
              <span className="sr-only">beschenkt</span>
              <NameChip person={receiver} />
            </li>
          )
        );
      })}
    </ul>
  );
}
