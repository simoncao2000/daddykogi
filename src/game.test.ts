import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { MENU } from "./dishes.ts";
import {
  advance, back, countLearned, grade, learn, loadProgress, newProgress, pickNext, record, slug, start, toggle,
  type Game,
} from "./game.ts";

// Fixed samples, so a menu change in dishes.js does not break the grading tests.
const SAMPLE = {
  bibimbap: { toppings: ["egg", "black sesame", "chives"], sides: ["kimchi", "miso soup", "gochujang"] },
  bulgogi: { toppings: ["white sesame"], sides: ["kimchi", "green pickles", "mandu", "sweet spicy gangjeong"], ok: ["white rice", "black sesame"] },
  mandu: { toppings: [], sides: ["dipping sauce"] },
  japchae: { toppings: ["green onion", "white sesame"], sides: [] },
  "sweet-spicy-wings": { toppings: ["green onion", "white sesame"], sides: null },
};

test("grade returns perfect when all toppings and sides match", () => {
  const dish = SAMPLE["bibimbap"];
  const result = grade(dish, {
    toppings: ["egg", "black sesame", "chives"],
    sides: ["kimchi", "miso soup", "gochujang"],
  });
  assert.equal(result.perfect, true);
  assert.deepEqual(result.toppings, { right: ["egg", "black sesame", "chives"], missed: [], extra: [] });
  assert.deepEqual(result.sides, { right: ["kimchi", "miso soup", "gochujang"], missed: [], extra: [] });
});

test("grade reports missed and extra items", () => {
  const dish = SAMPLE["bibimbap"];
  const result = grade(dish, {
    toppings: ["egg", "parsley"],
    sides: ["kimchi", "coleslaw"],
  });
  assert.equal(result.perfect, false);
  assert.deepEqual(result.toppings, {
    right: ["egg"],
    missed: ["black sesame", "chives"],
    extra: ["parsley"],
  });
  assert.deepEqual(result.sides, {
    right: ["kimchi"],
    missed: ["miso soup", "gochujang"],
    extra: ["coleslaw"],
  });
});

test("grade ignores ok items whether picked or omitted", () => {
  const dish = SAMPLE["bulgogi"];
  const withoutOk = grade(dish, {
    toppings: ["white sesame"],
    sides: ["kimchi", "green pickles", "mandu", "sweet spicy gangjeong"],
  });
  assert.equal(withoutOk.perfect, true);
  assert.deepEqual(withoutOk.toppings.missed, []);
  assert.deepEqual(withoutOk.sides?.missed, []);

  const withOk = grade(dish, {
    toppings: ["white sesame", "black sesame"],
    sides: ["kimchi", "green pickles", "mandu", "sweet spicy gangjeong", "white rice"],
  });
  assert.equal(withOk.perfect, true);
  assert.deepEqual(withOk.toppings.extra, []);
  assert.deepEqual(withOk.sides?.extra, []);
  assert.ok(withOk.toppings.right.includes("black sesame"));
  assert.ok(withOk.sides?.right.includes("white rice"));
});

test("grade treats empty toppings and empty sides as right when nothing is picked", () => {
  const noToppings = SAMPLE["mandu"];
  const r1 = grade(noToppings, { toppings: [], sides: ["dipping sauce"] });
  assert.equal(r1.perfect, true);
  assert.deepEqual(r1.toppings, { right: [], missed: [], extra: [] });

  const noSides = SAMPLE["japchae"];
  const r2 = grade(noSides, { toppings: ["green onion", "white sesame"], sides: [] });
  assert.equal(r2.perfect, true);
  assert.deepEqual(r2.sides, { right: [], missed: [], extra: [] });
});

test("grade returns sides null when dish.sides is null", () => {
  const dish = SAMPLE["sweet-spicy-wings"];
  const result = grade(dish, {
    toppings: ["green onion", "white sesame"],
    sides: ["kimchi"],
  });
  assert.equal(result.sides, null);
  assert.equal(result.perfect, true);
});

test("record increments run and streak on perfect, and resets both on miss without mutation", () => {
  const p0 = newProgress();
  const p1 = learn(p0, "bulgogi");
  const p2 = record(p1, "bulgogi", true);
  const p3 = record(p2, "bulgogi", true);
  const p4 = record(p3, "bulgogi", true);
  const p5 = record(p4, "bulgogi", true);
  assert.equal(p5.run.bulgogi, 3);
  assert.equal(p5.streak, 4);
  assert.equal(p5.best, 4);

  const p6 = record(p5, "bulgogi", false);
  assert.equal(p6.run.bulgogi, 0);
  assert.equal(p6.streak, 0);
  assert.equal(p6.best, 4);

  assert.deepEqual(p0, { run: {}, streak: 0, best: 0 });
  assert.equal(p5.run.bulgogi, 3);
  assert.equal(p5.streak, 4);
});

test("loadProgress handles missing, broken, wrong-shape JSON and sanitizes valid data", () => {
  assert.deepEqual(loadProgress(null, MENU.dishes), newProgress());
  assert.deepEqual(loadProgress("", MENU.dishes), newProgress());
  assert.deepEqual(loadProgress("{broken", MENU.dishes), newProgress());
  assert.deepEqual(loadProgress("[]", MENU.dishes), newProgress());
  assert.deepEqual(loadProgress('{"run":[],"streak":1,"best":1}', MENU.dishes), newProgress());
  assert.deepEqual(loadProgress('{"run":{},"streak":-1,"best":2}', MENU.dishes), newProgress());
  assert.deepEqual(loadProgress('{"run":{},"streak":1,"best":"x"}', MENU.dishes), newProgress());

  const saved = JSON.stringify({
    run: { bulgogi: 5, mandu: -2, japchae: 2.9, "unknown-dish": 3, bibimbap: "bad" },
    streak: 3,
    best: 7,
  });
  assert.deepEqual(loadProgress(saved, MENU.dishes), {
    run: { bulgogi: 3, mandu: 0, japchae: 2 },
    streak: 3,
    best: 7,
  });
});

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** Plays tickets from a game, cooking each dish right or wrong. Returns the dish of every ticket. */
function play(game: Game, tickets: number, cook: (dish: Game["ticket"]["dish"]) => boolean, random: () => number) {
  const dishes: string[] = [];
  for (let i = 0; i < tickets; i++) {
    const { dish } = game.ticket;
    dishes.push(dish.id);
    if (game.ticket.phase === "toppings") {
      const right = cook(dish);
      for (const item of right ? dish.toppings : ["lemon", "nacho cheese"]) game = toggle(game, item);
      game = advance(game, random);
      if (game.ticket.phase === "sides") {
        for (const item of dish.sides ?? []) game = toggle(game, item);
        game = advance(game, random);
      }
      assert.equal(game.ticket.phase === "result" && game.ticket.grade.perfect, right, dish.id);
    }
    game = advance(game, random);
  }
  return { game, dishes };
}

test("a dish never comes twice in a row", () => {
  for (const right of [true, false]) {
    const random = seeded(7);
    const { dishes } = play(start(newProgress(), random), 500, () => right, random);
    dishes.forEach((id, i) => assert.notEqual(id, dishes[i - 1]));
  }
});

test("a player who misses every plate still gets new dishes", () => {
  const random = seeded(42);
  const { dishes } = play(start(newProgress(), random), 40, () => false, random);
  assert.ok(new Set(dishes).size >= 12, `only ${new Set(dishes).size} different dishes in 40 tickets`);
});

test("a missed dish waits while others are due", () => {
  const dishes = MENU.dishes.slice(0, 8);
  const progress = { run: Object.fromEntries(dishes.map((dish) => [dish.id, 0])), streak: 0, best: 0 };
  const shown = dishes.map((dish) => dish.id);
  for (const roll of [0, 0.5, 0.99]) {
    assert.ok(shown.slice(0, 4).includes(pickNext(dishes, progress, shown, () => roll).id));
  }
});

test("a perfect player learns every dish, then keeps getting reviews", () => {
  const random = seeded(42);
  let game = start(newProgress(), random);
  let tickets = 0;
  while (countLearned(game.progress) < MENU.dishes.length) {
    ({ game } = play(game, 1, () => true, random));
    assert.ok(++tickets < 1000);
  }
  const { game: after, dishes } = play(game, 30, () => true, random);
  assert.equal(countLearned(after.progress), MENU.dishes.length);
  assert.ok(new Set(dishes).size > 10);
});

test("a ticket goes from toppings to sides to result, and back keeps the plate", () => {
  const bibimbap = MENU.dishes.find((dish) => dish.id === "bibimbap")!;
  const progress = learn(newProgress(), "bibimbap");
  let game: Game = {
    progress, shown: ["bibimbap"], allLearned: false,
    ticket: { phase: "toppings", dish: bibimbap, picked: { toppings: [], sides: [] } },
  };
  game = toggle(toggle(toggle(game, "egg"), "lemon"), "lemon");
  game = advance(game);
  assert.equal(game.ticket.phase, "sides");
  game = toggle(game, "kimchi");
  game = back(game);
  assert.deepEqual(game.ticket, {
    phase: "toppings", dish: bibimbap, picked: { toppings: ["egg"], sides: ["kimchi"] },
  });
  game = advance(advance(game));
  assert.ok(game.ticket.phase === "result");
  assert.deepEqual(game.ticket.grade.toppings.missed, bibimbap.toppings.filter((item) => item !== "egg"));
  assert.equal(toggle(game, "egg"), game);
  assert.equal(back(game), game);
});

test("a dish without a sides question goes from toppings to result", () => {
  const wings = MENU.dishes.find((dish) => dish.sides === null)!;
  const game = advance({
    progress: learn(newProgress(), wings.id), shown: [wings.id], allLearned: false,
    ticket: { phase: "toppings", dish: wings, picked: { toppings: wings.toppings, sides: [] } },
  });
  assert.ok(game.ticket.phase === "result");
  assert.equal(game.ticket.grade.perfect, true);
  assert.equal(game.progress.run[wings.id], 1);
});

test("allLearned is true once when the last dish is learned, and when the page opens with all learned", () => {
  const run = Object.fromEntries(MENU.dishes.map((dish) => [dish.id, 3]));
  const last = MENU.dishes.at(-1)!;
  const picked = { toppings: last.toppings, sides: last.sides ?? [] };
  let game: Game = {
    progress: { run: { ...run, [last.id]: 2 }, streak: 0, best: 0 }, shown: [], allLearned: false,
    ticket: { phase: "toppings", dish: last, picked },
  };
  game = advance(game);
  assert.equal(game.allLearned, true);
  assert.equal(advance(game).allLearned, false);
  assert.equal(start({ run, streak: 0, best: 0 }).allLearned, true);
  assert.equal(start(newProgress()).allLearned, false);
});

test("every dish uses known ingredients, and every picture exists", () => {
  const toppings = Object.values(MENU.toppings).flat();
  const known = [...toppings, ...MENU.sides];
  const pictures = [
    ...MENU.dishes.flatMap((dish) => [`photos/${dish.id}.jpg`, `art/base/${dish.id}.png`]),
    ...toppings.flatMap((name) => [`art/topping/${slug(name)}.png`, `art/station/${slug(name)}.png`]),
    ...MENU.sides.map((name) => `art/side/${slug(name)}.png`),
  ];
  for (const dish of MENU.dishes) {
    assert.deepEqual(dish.toppings.filter((item) => !toppings.includes(item)), [], dish.id);
    assert.deepEqual((dish.sides ?? []).filter((item) => !MENU.sides.includes(item)), [], dish.id);
    assert.deepEqual((dish.ok ?? []).filter((item) => !known.includes(item)), [], dish.id);
  }
  const missing = pictures.filter((file) => !existsSync(new URL(`../public/${file}`, import.meta.url)));
  assert.deepEqual(missing, []);
});
