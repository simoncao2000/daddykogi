import { MENU, type Dish } from "./dishes.ts";

/** run: perfect plates in a row per dish, 0 to 3. A dish missing from run was never shown. */
export type Progress = { run: Record<string, number>; streak: number; best: number };
export type Picked = { toppings: string[]; sides: string[] };
export type Marks = { right: string[]; missed: string[]; extra: string[] };
export type Grade = { perfect: boolean; toppings: Marks; sides: Marks | null };

export type Ticket =
  | { phase: "learn"; dish: Dish }
  | { phase: "toppings" | "sides"; dish: Dish; picked: Picked }
  | { phase: "result"; dish: Dish; picked: Picked; grade: Grade };

export type Game = {
  progress: Progress;
  /** Dish ids in the order shown since the page opened, latest last. */
  shown: string[];
  ticket: Ticket;
  /** True on the ticket where the last dish became learned, or when the page opens with all learned. */
  allLearned: boolean;
};

export function newProgress(): Progress {
  return { run: {}, streak: 0, best: 0 };
}

export function loadProgress(text: string | null, dishes: Dish[]): Progress {
  if (!text) return newProgress();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return newProgress();
  }
  const isCount = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0;
  const isRecord = (value: unknown) => !!value && typeof value === "object" && !Array.isArray(value);
  if (!isRecord(data) || !isRecord(data.run) || !isCount(data.streak) || !isCount(data.best)) return newProgress();

  const run: Progress["run"] = {};
  for (const { id } of dishes) {
    const value = data.run[id];
    if (typeof value === "number" && Number.isFinite(value)) run[id] = Math.max(0, Math.min(3, Math.floor(value)));
  }
  const streak = Math.floor(data.streak);
  return { run, streak, best: Math.max(streak, Math.floor(data.best)) };
}

function mark(expected: string[], picked: string[], ok: string[]): Marks {
  const accepted = [...expected, ...ok];
  return {
    right: picked.filter((item) => accepted.includes(item)),
    missed: expected.filter((item) => !picked.includes(item) && !ok.includes(item)),
    extra: picked.filter((item) => !accepted.includes(item)),
  };
}

export function grade(dish: Pick<Dish, "toppings" | "sides" | "ok">, picked: Picked): Grade {
  const ok = dish.ok ?? [];
  const toppings = mark(dish.toppings, picked.toppings, ok);
  const sides = dish.sides && mark(dish.sides, picked.sides, ok);
  const clean = (marks: Marks) => !marks.missed.length && !marks.extra.length;
  return { perfect: clean(toppings) && (!sides || clean(sides)), toppings, sides };
}

export function learn(progress: Progress, id: string): Progress {
  return { ...progress, run: { ...progress.run, [id]: 0 } };
}

export function record(progress: Progress, id: string, perfect: boolean): Progress {
  const streak = perfect ? progress.streak + 1 : 0;
  const run = perfect ? Math.min(3, (progress.run[id] ?? 0) + 1) : 0;
  return { run: { ...progress.run, [id]: run }, streak, best: Math.max(progress.best, streak) };
}

export function countLearned(progress: Progress, dishes: Dish[] = MENU.dishes): number {
  return dishes.filter((dish) => progress.run[dish.id] === 3).length;
}

export function pickNext(dishes: Dish[], progress: Progress, shown: string[], random = Math.random): Dish {
  const unseen = dishes.filter((dish) => !(dish.id in progress.run));
  const active = dishes.filter((dish) => progress.run[dish.id] < 3);
  const learned = dishes.filter((dish) => progress.run[dish.id] === 3);
  const any = (list: Dish[]) => list[Math.floor(random() * list.length)];
  // Only the half shown longest ago can come back, so a missed dish waits its turn.
  const rested = (list: Dish[]) => {
    const oldestFirst = list
      .filter((dish) => dish.id !== shown.at(-1))
      .sort((a, b) => shown.lastIndexOf(a.id) - shown.lastIndexOf(b.id));
    return oldestFirst.slice(0, Math.ceil(oldestFirst.length / 2));
  };

  // New dishes keep coming even when the player misses a lot.
  if (unseen.length && (active.length < 4 || random() < 1 / 3)) return any(unseen);
  const practice = rested(active);
  const review = rested(learned);
  if (practice.length && review.length) return any(random() < 0.2 ? review : practice);
  if (practice.length) return any(practice);
  if (review.length) return any(review);
  return any(unseen.length ? unseen : dishes);
}

function serve(progress: Progress, shown: string[], random: () => number): Game {
  const dish = pickNext(MENU.dishes, progress, shown, random);
  const ticket: Ticket =
    dish.id in progress.run
      ? { phase: "toppings", dish, picked: { toppings: [], sides: [] } }
      : { phase: "learn", dish };
  return { progress, shown: [...shown, dish.id], ticket, allLearned: false };
}

export function start(progress: Progress, random = Math.random): Game {
  return { ...serve(progress, [], random), allLearned: countLearned(progress) === MENU.dishes.length };
}

/** Puts an ingredient on, or takes it off. Only the list of the current screen can change. */
export function toggle(game: Game, item: string): Game {
  const { ticket } = game;
  if (ticket.phase !== "toppings" && ticket.phase !== "sides") return game;
  const list = ticket.picked[ticket.phase];
  const next = list.includes(item) ? list.filter((other) => other !== item) : [...list, item];
  return { ...game, ticket: { ...ticket, picked: { ...ticket.picked, [ticket.phase]: next } } };
}

/** The main button: Got it, Next: sides, Send plate, Next ticket. */
export function advance(game: Game, random = Math.random): Game {
  const { progress, shown, ticket } = game;
  const { dish } = ticket;
  if (ticket.phase === "learn") return serve(learn(progress, dish.id), shown, random);
  if (ticket.phase === "result") return serve(progress, shown, random);
  if (ticket.phase === "toppings" && dish.sides) return { ...game, ticket: { ...ticket, phase: "sides" } };

  const result = grade(dish, ticket.picked);
  const next = record(progress, dish.id, result.perfect);
  const total = MENU.dishes.length;
  return {
    progress: next,
    shown,
    ticket: { phase: "result", dish, picked: ticket.picked, grade: result },
    allLearned: countLearned(progress) < total && countLearned(next) === total,
  };
}

export function back(game: Game): Game {
  return game.ticket.phase === "sides" ? { ...game, ticket: { ...game.ticket, phase: "toppings" } } : game;
}

/** "jalapeño" becomes "jalapeno", "white sesame" becomes "white-sesame". Picture file names use this. */
export function slug(name: string): string {
  return name.normalize("NFD").replace(/\p{M}/gu, "").replaceAll(" ", "-");
}
