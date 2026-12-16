"use client";

import { Suspense, use, useEffect, useRef } from "react";
import { browser } from "react-dom";
import { createChime } from "@/audio/chime";
import { GameProvider, useGame } from "@/game/GameProvider";
import type { Screen } from "@/game/state";
import { browserStorage } from "@/game/storage";
import { DoneScreen } from "./DoneScreen";
import { MixScreen } from "./MixScreen";
import { OrganisationScreen } from "./OrganisationScreen";
import { QuestionSheet } from "./QuestionSheet";
import { SetupScreen } from "./SetupScreen";
import { ClosedScreen, OpenScreen, PassScreen } from "./TurnScreens";
import { ContourFilter } from "./Wichtel";

const storage = browserStorage();
const chime = createChime();

/** The whole app. The server only ever sends the empty blue shell. */
export function WichtelnApp() {
  return (
    <main className="app">
      <Suspense>
        <BrowserGame />
      </Suspense>
    </main>
  );
}

/** The saved round exists in the browser only, so nothing renders before that. */
function BrowserGame() {
  use(browser());
  return (
    <GameProvider storage={storage} chime={chime}>
      <CurrentScreen />
    </GameProvider>
  );
}

export function CurrentScreen() {
  const { screen, question } = useGame().state;
  const key = "turn" in screen ? `${screen.name} ${screen.turn}` : screen.name;

  const area = useRef<HTMLDivElement>(null);
  const shown = useRef(key);
  useEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    area.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [key]);

  return (
    <>
      <ContourFilter />
      <div ref={area} inert={question !== null}>
        <ScreenContent key={key} screen={screen} />
      </div>
      {question && <QuestionSheet question={question} />}
    </>
  );
}

function ScreenContent({ screen }: { screen: Screen }) {
  switch (screen.name) {
    case "setup":
      return <SetupScreen />;
    case "mix":
      return <MixScreen />;
    case "pass":
      return <PassScreen turn={screen.turn} />;
    case "closed":
      return <ClosedScreen turn={screen.turn} />;
    case "open":
      return <OpenScreen turn={screen.turn} />;
    case "done":
      return <DoneScreen celebrate={screen.celebrate} />;
    case "organisation":
      return <OrganisationScreen overview={screen.overview} />;
  }
}
