import { useState } from "react";
import { Photo, Plate, SidePicture, Sprite, Tray } from "./art.tsx";
import { MENU, type Dish } from "./dishes.ts";
import { slug, type Marks, type Ticket } from "./game.ts";

export const TIP = "Leave it empty if the dish has none.";

const NO_SIDES_QUESTION = "Toppings only for this one.";

const GROUPS = {
  Sprinkle: { action: "sprinkle", fallback: "pan" },
  Sauce: { action: "squeeze", fallback: "bottle" },
  "On top": { action: "drop", fallback: "pan" },
} as const;

/** The last ingredient put on. pointer is false for the keyboard, which gets no motion. */
export type Tap = { item: string; pointer: boolean; count: number };

function Slip({ dish }: { dish: Dish }) {
  return (
    <div className="slip">
      <div className={`ticket ${dish.name.length > 25 ? "ticket--long" : dish.name.length > 20 ? "ticket--mid" : ""}`}>
        <h1 id="ticket-dish" tabIndex={-1}>{dish.name}</h1>
        <span className="section-name">{dish.section}</span>
      </div>
      <Sprite src="art/prop/ticket-clip.png" size={24} className="clip" />
    </div>
  );
}

function Intro() {
  return (
    <>
      <p className="study-intro">New dish. Study it, then tap Got it.</p>
      <p className="learn-rule">3 stars in a row and you know the dish.</p>
    </>
  );
}

function Recipe({ title, items }: { title: string; items: string[] | null }) {
  return (
    <section>
      <h2>{title}</h2>
      {items ? (
        <ul>{(items.length ? items : ["None"]).map((item) => <li key={item}>{item}</li>)}</ul>
      ) : (
        <p>{NO_SIDES_QUESTION}</p>
      )}
    </section>
  );
}

function Note({ note }: { note?: string }) {
  return note ? <p className="note"><b>Note</b>{note}</p> : null;
}

export function LearnScreen({ dish }: { dish: Dish }) {
  const sides = dish.sides ?? [];
  return (
    <>
      <section className="scene scene--learn">
        <Slip dish={dish} />
        <div className="learn-mobile"><Intro /></div>
        <div className="plate-area"><Plate dish={dish} toppings={dish.toppings} /></div>
        {sides.length > 0 && (
          <div className="learn-sides">
            <h2>Sides served</h2>
            <ol className={sides.length > 5 ? "two-rows" : ""} aria-label="Plated sides">
              {sides.map((name) => <li key={name} aria-label={name}><SidePicture name={name} /></li>)}
            </ol>
          </div>
        )}
      </section>
      <section className="study">
        <div className="learn-desktop"><Intro /></div>
        <Photo dish={dish} />
        <div className="study-lists">
          <Recipe title="Toppings" items={dish.toppings} />
          <Recipe title="Sides" items={dish.sides} />
        </div>
        <Note note={dish.note} />
      </section>
    </>
  );
}

type KeyProps = { name: string; picked: string[]; onPick: (name: string, pointer: boolean) => void };

function Ingredient({ name, picked, onPick, children }: KeyProps & { children: React.ReactNode }) {
  const on = picked.includes(name);
  return (
    <button type="button" className="ingredient" aria-pressed={on} onClick={(event) => onPick(name, event.detail > 0)}>
      {children}
      <span className="ingredient-name">{name}</span>
      {on && (
        <svg className="check" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
          <path className="check-field" d="M0 0H9V9H1V8H0Z" />
          <path className="check-tick" d="M1 4H2V5H3V6H4V5H5V4H6V3H7V2H8V4H7V5H6V6H5V7H4V8H3V7H2V6H1Z" />
        </svg>
      )}
    </button>
  );
}

type PrepProps = {
  ticket: Extract<Ticket, { phase: "toppings" | "sides" }>;
  tap: Tap | null;
  onPick: (name: string, pointer: boolean) => void;
};

type TabsProps = { tab: string; picked: string[]; onTab: (group: string) => void };

/** Phone only. A laptop shows the three groups at once. */
function Tabs({ tab, picked, onTab }: TabsProps) {
  const groups = Object.keys(MENU.toppings);

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const last = groups.length - 1;
    const at = groups.indexOf(tab);
    const to = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at ? at - 1 : last, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    onTab(groups[to]);
    event.currentTarget.querySelectorAll("button")[to].focus();
  }

  return (
    <div className="tabs" role="tablist" aria-label="Topping groups" onKeyDown={onKeyDown}>
      {groups.map((group) => {
        const count = MENU.toppings[group].filter((name) => picked.includes(name)).length;
        return (
          <button key={group} type="button" role="tab" id={`tab-${slug(group)}`} aria-controls={`panel-${slug(group)}`}
            aria-selected={group === tab} tabIndex={group === tab ? 0 : -1} onClick={() => onTab(group)}>
            {group}{count > 0 && <b> {count}</b>}
          </button>
        );
      })}
    </div>
  );
}

export function PrepScreen({ ticket, tap, onPick }: PrepProps) {
  const { dish, phase, picked } = ticket;
  const [tab, setTab] = useState("Sprinkle");
  const sides = MENU.sides.filter((name) => picked.sides.includes(name));
  const tool = phase === "toppings" && tap?.pointer
    ? Object.entries(MENU.toppings).find(([, names]) => names.includes(tap.item))?.[0] as keyof typeof GROUPS
    : undefined;
  return (
    <>
      <section className={`scene scene--${phase}`}>
        <Slip dish={dish} />
        <div className="plate-area">
          <Plate dish={dish} toppings={picked.toppings} />
          {phase === "sides" && <Tray rail names={sides} justPicked={tap?.item} lands={!!tap?.pointer} />}
          {tool && (
            <span key={tap!.count} className={`tool-fx tool-fx--${GROUPS[tool].action}`} aria-hidden="true">
              <Sprite src={`art/station/${slug(tap!.item)}.png`} size={32} className="station-picture"
                fallback={GROUPS[tool].fallback} />
              <Sprite src={`art/prop/action-${GROUPS[tool].action}.png`} size={16} className="action-mark" />
            </span>
          )}
        </div>
      </section>
      <section key={phase} className="work">
        <div className="prep-note">
          {dish.hint ? <p className="hint">{dish.hint}</p> : <p className="tip">{TIP}</p>}
        </div>
        {phase === "sides" ? (
          <>
            <Tray names={sides} justPicked={tap?.item} lands={!!tap?.pointer} />
            <section className="group">
              <h2>Sides</h2>
              <div className="ingredient-grid side-grid">
                {MENU.sides.map((name) => (
                  <Ingredient key={name} name={name} picked={picked.sides} onPick={onPick}>
                    <SidePicture name={name} />
                  </Ingredient>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            <h2 className="work-title">Toppings</h2>
            <Tabs tab={tab} picked={picked.toppings} onTab={setTab} />
            {Object.entries(MENU.toppings).map(([group, names]) => (
              <section key={group} role="tabpanel" id={`panel-${slug(group)}`} aria-labelledby={`tab-${slug(group)}`}
                className={`group ${group === "On top" ? "group--pieces" : ""} ${group === tab ? "" : "group--off"}`}>
                <h3>{group}</h3>
                <div className="ingredient-grid">
                  {names.map((name) => (
                    <Ingredient key={name} name={name} picked={picked.toppings} onPick={onPick}>
                      <Sprite src={`art/station/${slug(name)}.png`} size={32} className="station-picture"
                        fallback={GROUPS[group as keyof typeof GROUPS].fallback} />
                    </Ingredient>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </section>
    </>
  );
}

const MARK_ICONS = {
  Right: "M0 4H1V5H2V6H3V5H4V4H5V3H6V2H7V4H6V5H5V6H4V7H3V8H2V7H1V6H0Z",
  Missed: "M3 0H5V3H8V5H5V8H3V5H0V3H3Z",
  Extra: "M0 1H1V0H2V1H3V2H5V1H6V0H7V1H8V2H7V3H6V5H7V6H8V7H7V8H6V7H5V6H3V7H2V8H1V7H0V6H1V5H2V3H1V2H0Z",
};

function Report({ title, marks }: { title: string; marks: Marks | null }) {
  const rows: [string, keyof typeof MARK_ICONS][] = marks
    ? [
        ...marks.missed.map((name) => [name, "Missed"] as [string, "Missed"]),
        ...marks.extra.map((name) => [name, "Extra"] as [string, "Extra"]),
        ...marks.right.map((name) => [name, "Right"] as [string, "Right"]),
      ]
    : [];
  if (marks && !rows.length) rows.push(["None", "Right"]);
  return (
    <section>
      <h3>{title}</h3>
      {!marks && <p>{NO_SIDES_QUESTION}</p>}
      <ul>
        {rows.map(([name, mark]) => (
          <li key={name}>
            <span>{name}</span>
            <span className={`mark mark--${mark.toLowerCase()}`}>
              <svg viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true"><path d={MARK_ICONS[mark]} /></svg>
              {mark}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResultScreen({ ticket, stars }: { ticket: Extract<Ticket, { phase: "result" }>; stars: number }) {
  const { dish, grade } = ticket;
  return (
    <>
      <section className="scene scene--result">
        <Slip dish={dish} />
        <div className="ruling">
          <Sprite src={`art/prop/cook-${grade.perfect ? "happy" : "worried"}.png`} size={48} className="portrait" />
          <div className="ruling-copy">
            <h2 id="verdict" tabIndex={-1}>{grade.perfect ? "Perfect plate" : "Fix this plate"}</h2>
            <div className="stars">
              <span className="star-row" role="img" aria-label={`${stars} of 3 stars`}>
                {[0, 1, 2].map((index) => (
                  <Sprite key={index} src={`art/prop/star-${index < stars ? "full" : "empty"}.png`} size={12} className="star" />
                ))}
              </span>
              <span className="star-label" aria-hidden="true">{stars} of 3</span>
            </div>
          </div>
        </div>
      </section>
      <section className="report">
        <h2>Plate check</h2>
        <div className="report-lists">
          <Report title="Toppings" marks={grade.toppings} />
          <Report title="Sides" marks={grade.sides} />
        </div>
        <Note note={dish.note} />
      </section>
      <div className="result-photo"><Photo dish={dish} /></div>
    </>
  );
}
