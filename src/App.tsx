import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Sprite } from "./art.tsx";
import { MENU } from "./dishes.ts";
import { advance, back, countLearned, loadProgress, newProgress, start, toggle, type Game, type Progress } from "./game.ts";
import { LearnScreen, PrepScreen, ResultScreen, TIP, type Tap } from "./screens.tsx";

const SAVE_KEY = "brokogi-menu-game";
const DOUBLE_TAP_MS = 350;

// A reload would otherwise put the old scroll position back.
history.scrollRestoration = "manual";

// Private windows can throw on either call. The game then runs without saving.
function load(): Progress {
  try {
    return loadProgress(localStorage.getItem(SAVE_KEY), MENU.dishes);
  } catch {
    return newProgress();
  }
}

function save(progress: Progress) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch {}
}

export function App() {
  const [game, setGame] = useState(() => start(load()));
  const [tap, setTap] = useState<Tap | null>(null);
  const lastPress = useRef(-Infinity);
  const { progress, ticket, shown } = game;
  const { dish, phase } = ticket;
  const learned = countLearned(progress);
  const prep = phase === "toppings" || phase === "sides";

  function show(next: Game) {
    if (next.progress !== progress) save(next.progress);
    setGame(next);
    setTap(null);
  }

  // A double tap once sent an empty plate and wiped a dish's stars.
  function press(step: (game: Game) => Game) {
    const now = performance.now();
    if (now - lastPress.current < DOUBLE_TAP_MS) return;
    lastPress.current = now;
    show(step(game));
  }

  function pick(item: string, pointer: boolean) {
    const adding = (ticket.phase === "toppings" || ticket.phase === "sides") && !ticket.picked[ticket.phase].includes(item);
    setTap(adding ? { item, pointer, count: (tap?.count ?? 0) + 1 } : null);
    setGame((current) => toggle(current, item));
  }

  function startOver() {
    if (window.confirm("Start over and clear all progress?")) show(start(newProgress()));
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Enter" || event.isComposing) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return event.preventDefault();
      // Start over and Back to toppings keep the browser's own Enter.
      if ((event.target as Element).closest("[data-own-enter]")) return;
      event.preventDefault();
      if (!event.repeat) press(advance);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // shown is a new list for each ticket served, so this runs once for every new screen.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    document.getElementById(phase === "result" ? "verdict" : "ticket-dish")?.focus({ preventScroll: true });
  }, [shown, phase]);

  const sends = phase === "sides" || (phase === "toppings" && !dish.sides);
  const label = { learn: "Got it", toppings: sends ? "Send plate" : "Next: sides", sides: "Send plate", result: "Next ticket" }[phase];

  return (
    <div className={`shell shell--${phase}`}>
      <header className="toolbar" aria-label="Game progress">
        <div className="brand">Kitchen Pass</div>
        <label className="progress">
          {learned} of {MENU.dishes.length} dishes learned
          <progress value={learned} max={MENU.dishes.length} />
        </label>
        <span className="score">Streak <b>{progress.streak}</b></span>
        <span className="score">Best <b>{progress.best}</b></span>
        <button type="button" className="reset" data-own-enter onClick={startOver}>Start over</button>
      </header>
      <div role="status">
        {game.allLearned && <p className="complete">Every dish is learned. The game now serves reviews.</p>}
      </div>
      <main className={`layout layout--${phase}`}>
        {ticket.phase === "learn" && <LearnScreen dish={dish} />}
        {(ticket.phase === "toppings" || ticket.phase === "sides") && <PrepScreen ticket={ticket} tap={tap} onPick={pick} />}
        {ticket.phase === "result" && <ResultScreen ticket={ticket} stars={progress.run[dish.id] ?? 0} />}
      </main>
      <div className="actions">
        {phase === "sides" && (
          <button type="button" className="secondary" data-own-enter onClick={() => press(back)}>Back to toppings</button>
        )}
        {prep && (
          <div className="action-copy">
            {dish.hint && <p className="hint">{dish.hint}</p>}
            <p className="tip">{TIP}</p>
          </div>
        )}
        <button type="button" id="main-btn" className="action" onClick={() => press(advance)}>
          {sends && <Sprite src="art/prop/bell.png" size={24} className="bell" />}
          {label}
        </button>
      </div>
    </div>
  );
}
