import { useEffect, useRef, useState } from "react";
import type { Dish } from "./dishes.ts";
import { slug } from "./game.ts";

/** Bottom first. */
const STACK = [
  "mozzarella", "parmesan", "egg", "nacho-cheese", "bulgogi-sauce", "honey-mustard", "garlic-mayo", "spicy-mayo", "mayo",
  "egg-strips", "tofu", "crumbled-seaweed", "jalapeno", "red-pepper", "lemon", "parsley", "chives",
  "green-onion", "black-sesame", "white-sesame",
];

type SpriteProps = { src: string; size: number; className?: string; fallback?: "plate" | "pan" | "bottle" | "well" };

export function Sprite({ src, size, className = "", fallback }: SpriteProps) {
  const [failed, setFailed] = useState("");
  if (failed === src) return fallback ? <span className={`${className} missing missing--${fallback}`} /> : null;
  // The key drops the old picture at once, so it never shows under the next dish's name.
  return (
    <img key={src} className={className} src={src} alt="" width={size} height={size} draggable={false}
      onError={() => setFailed(src)} />
  );
}

export function Plate({ dish, toppings }: { dish: Dish; toppings: string[] }) {
  const layers = toppings.map(slug).sort((a, b) => STACK.indexOf(a) - STACK.indexOf(b));
  return (
    <div className="plate" aria-hidden="true">
      <Sprite src={`art/base/${dish.id}.png`} size={128} fallback="plate" />
      {layers.map((name) => <Sprite key={name} src={`art/topping/${name}.png`} size={128} />)}
    </div>
  );
}

export function SidePicture({ name, className = "" }: { name: string; className?: string }) {
  return <Sprite src={`art/side/${slug(name)}.png`} size={48} className={`side-picture ${className}`} fallback="well" />;
}

type TrayProps = { names: string[]; justPicked?: string; lands: boolean; rail?: boolean };

export function Tray({ names, justPicked, lands, rail }: TrayProps) {
  const list = useRef<HTMLOListElement>(null);

  // Scrolls the rail only. scrollIntoView would move the page too.
  useEffect(() => {
    const box = list.current;
    const well = justPicked && box?.querySelector<HTMLElement>(`[data-side="${justPicked}"]`);
    if (!box || !well) return;
    const bottom = well.offsetTop + well.offsetHeight;
    if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
    else if (well.offsetTop < box.scrollTop) box.scrollTop = well.offsetTop;
  }, [justPicked, names.length]);

  return (
    <section className={`tray ${rail ? "mobile-tray" : "desktop-tray"}`}>
      <h2>Sides tray ({names.length})</h2>
      <ol ref={list} tabIndex={rail ? 0 : undefined} aria-label="Sides tray">
        {Array.from({ length: 12 }, (_, index) => {
          const name = names[index];
          return name ? (
            <li key={name} data-side={name} aria-label={name}>
              <SidePicture name={name} className={lands && name === justPicked ? "land" : ""} />
            </li>
          ) : (
            <li key={index} aria-hidden="true" />
          );
        })}
      </ol>
    </section>
  );
}

export function Photo({ dish }: { dish: Dish }) {
  const [failed, setFailed] = useState("");
  const src = `photos/${dish.id}.jpg`;
  return (
    <figure className="photo-panel">
      <figcaption>Restaurant photo</figcaption>
      {failed === src ? (
        <p className="photo-missing">Restaurant photo unavailable.</p>
      ) : (
        <img key={src} src={src} alt={`Restaurant photo of ${dish.name}`} onError={() => setFailed(src)} />
      )}
    </figure>
  );
}
