// Answer key for the game. Edit this file when the store changes a dish.
//   toppings: what goes on top. [] means nothing on top.
//   sides:    what goes next to it. [] means no sides. null means the game does not ask.
//   ok:       accepted if picked, never required.
//   note:     shown after the answer.   hint: shown before the answer.
export type Dish = {
  id: string;
  name: string;
  section: string;
  toppings: string[];
  sides: string[] | null;
  ok?: string[];
  note?: string;
  hint?: string;
};

export const MENU: { toppings: Record<string, string[]>; sides: string[]; dishes: Dish[] } = {
  toppings: {
    Sprinkle: ["white sesame", "black sesame", "green onion", "chives", "parsley", "crumbled seaweed"],
    Sauce: ["mayo", "honey mustard", "garlic mayo", "spicy mayo", "bulgogi sauce", "nacho cheese"],
    "On top": ["egg", "egg strips", "mozzarella", "parmesan", "tofu", "jalapeño", "red pepper", "lemon"],
  },
  sides: ["white rice", "miso soup", "kimchi", "yellow radish", "green pickles", "coleslaw", "mandu",
    "sweet spicy gangjeong", "gochujang", "katsu sauce", "nacho cheese", "dipping sauce"],
  dishes: [
    // Entrees
    { id: "bulgogi", name: "Bulgogi", section: "Entrees", toppings: ["white sesame", "chives"], sides: ["white rice", "kimchi", "green pickles", "mandu", "sweet spicy gangjeong"], ok: ["black sesame"], note: "Beef over rice. In a takeout box the rice sits beside it with black sesame. The photo shows fishcake where your store uses green pickles." },
    { id: "spicy-pork", name: "Spicy Pork", section: "Entrees", toppings: ["white sesame", "chives"], sides: ["white rice", "kimchi", "green pickles", "mandu", "sweet spicy gangjeong"], ok: ["black sesame"], note: "Pork over rice. Same top and sides as Bulgogi. The photo shows fishcake where your store uses green pickles." },
    { id: "katsudon", name: "Katsudon", section: "Entrees", toppings: ["egg", "mayo", "parsley"], sides: ["yellow radish", "green pickles", "mandu", "sweet spicy gangjeong"], ok: ["white rice", "green onion"], note: "Yellow radish here, not kimchi. The photo shows fishcake where your store uses green pickles." },
    { id: "bibimbap", name: "Bibimbap", section: "Entrees", toppings: ["egg", "black sesame", "green onion"], sides: ["kimchi", "miso soup", "gochujang"], note: "Stone Pot Bibimbap gets the same top and sides." },
    { id: "la-galbi", name: "L.A. Galbi", section: "Entrees", toppings: ["chives"], sides: ["white rice", "kimchi", "yellow radish", "coleslaw"], ok: ["white sesame"], hint: "The guest picks one side besides the rice. Tap every side they can pick.", note: "Rice, plus one: kimchi, yellow radish or coleslaw. Some photos also show white sesame." },
    { id: "pork-katsu", name: "Pork Katsu", section: "Entrees", toppings: ["parsley"], sides: ["white rice", "miso soup", "yellow radish", "green pickles", "coleslaw", "katsu sauce"], ok: ["black sesame"], note: "The rice gets black sesame. The photo shows fishcake where your store uses green pickles." },
    { id: "kimchi-fried-rice", name: "Kimchi Fried Rice", section: "Entrees", toppings: ["egg", "black sesame", "mayo", "parsley"], sides: [], note: "Mayo is what separates it from Buldak Fried Rice." },
    { id: "buldak-fried-rice", name: "Buldak Fried Rice", section: "Entrees", toppings: ["egg", "black sesame", "green onion"], sides: [], note: "Green onion and no mayo." },
    { id: "jajangmyeon", name: "Jajangmyeon", section: "Entrees", toppings: ["egg", "black sesame", "chives"], sides: ["yellow radish"], ok: ["white rice"], note: "The photo also shows white rice." },
    { id: "japchae", name: "Japchae", section: "Entrees", toppings: ["green onion", "white sesame"], sides: [] },
    { id: "red-tteokbokki", name: "Red Tteokbokki", section: "Entrees", toppings: ["mozzarella", "parsley"], sides: [] },
    { id: "rose-tteokbokki", name: "Rose Tteokbokki", section: "Entrees", toppings: ["mozzarella", "parsley"], sides: [], note: "Same top as Red Tteokbokki." },
    // Soups
    { id: "pork-kimchi-jjigae", name: "Pork Kimchi Jjigae", section: "Soups", toppings: ["tofu", "green onion"], sides: ["white rice", "green pickles"], ok: ["black sesame"], note: "Red chili powder goes on the tofu. The rice gets black sesame. The photo shows fishcake where your store uses green pickles." },
    { id: "mandu-soup", name: "Mandu Soup", section: "Soups", toppings: ["crumbled seaweed", "green onion", "egg strips", "red pepper"], sides: ["kimchi", "yellow radish", "green pickles"] },
    { id: "seaweed-soup", name: "Seaweed Soup", section: "Soups", toppings: [], sides: ["white rice", "kimchi", "green pickles"], ok: ["yellow radish", "coleslaw", "black sesame"], note: "There is one more side. The photo shows bean sprouts, the menu says yellow radish and coleslaw. Ask your lead cook." },
    // Appetizers
    { id: "so-tteok", name: "So-tteok So-tteok", section: "Appetizers", toppings: ["honey mustard", "mayo", "white sesame", "parsley"], sides: [] },
    { id: "mandu", name: "Mandu", section: "Appetizers", toppings: [], sides: ["dipping sauce"], note: "Veggie Mandu is the same." },
    { id: "spicy-pork-fries", name: "Spicy Pork Fries", section: "Appetizers", toppings: ["garlic mayo", "nacho cheese", "parsley"], sides: [], note: "Nacho cheese goes on top here." },
    { id: "cheese-fries", name: "Cheese Fries", section: "Appetizers", toppings: ["parsley"], sides: ["nacho cheese"], note: "Nacho cheese goes on the side here." },
    { id: "corn-cheese", name: "Corn Cheese", section: "Appetizers", toppings: ["mozzarella", "parsley"], sides: [] },
    // Kimbap
    { id: "original-kimbap", name: "Original Kimbap", section: "Kimbap", toppings: ["bulgogi sauce", "white sesame"], sides: [] },
    { id: "bulgogi-kimbap", name: "Bulgogi Kimbap", section: "Kimbap", toppings: ["bulgogi sauce", "white sesame"], sides: [] },
    { id: "vegetarian-kimbap", name: "Vegetarian Kimbap", section: "Kimbap", toppings: ["bulgogi sauce", "white sesame"], sides: [] },
    { id: "shrimp-tempura-kimbap", name: "Shrimp Tempura Kimbap", section: "Kimbap", toppings: ["spicy mayo", "white sesame"], sides: [], note: "Seafood kimbap gets spicy mayo." },
    { id: "spicy-crab-kimbap", name: "Spicy Crab Kimbap", section: "Kimbap", toppings: ["spicy mayo", "white sesame"], sides: [], note: "Seafood kimbap gets spicy mayo." },
    // Fried chicken. The menu lists no sides, so the game does not ask.
    { id: "sweet-spicy-wings", name: "Sweet Spicy Wings", section: "Fried chicken", toppings: ["green onion", "white sesame"], sides: null, note: "The gangjeong version is different: mayo, honey mustard and parsley." },
    { id: "sweet-spicy-gangjeong", name: "Sweet Spicy Gangjeong", section: "Fried chicken", toppings: ["mayo", "honey mustard", "parsley"], sides: null, note: "The wings version is different: green onion and white sesame." },
    { id: "kbbq-wings", name: "K-BBQ Wings", section: "Fried chicken", toppings: ["green onion", "white sesame"], sides: null, note: "Same top as Sweet Spicy Wings." },
    { id: "soy-garlic", name: "Soy Garlic Wings or Gangjeong", section: "Fried chicken", toppings: ["jalapeño", "white sesame"], sides: null },
    { id: "spicy-garlic-gangjeong", name: "Spicy Garlic Gangjeong", section: "Fried chicken", toppings: ["green onion", "red pepper", "lemon"], sides: null, ok: ["white sesame"], note: "One restaurant photo also shows white sesame." },
    { id: "orange-gangjeong", name: "Orange Gangjeong", section: "Fried chicken", toppings: ["green onion", "lemon"], sides: null, note: "Like Spicy Garlic, without the red pepper." },
    { id: "honey-butter-wings", name: "Honey Butter Wings", section: "Fried chicken", toppings: ["parsley"], sides: null, note: "The gangjeong version adds white sesame." },
    { id: "honey-butter-gangjeong", name: "Honey Butter Gangjeong", section: "Fried chicken", toppings: ["parsley", "white sesame"], sides: null, note: "The wings version has parsley only." },
    { id: "honey-garlic", name: "Honey Garlic Wings or Gangjeong", section: "Fried chicken", toppings: ["parsley"], sides: null },
    { id: "cream-cheese-polvo-gangjeong", name: "Cream Cheese Polvo Gangjeong", section: "Fried chicken", toppings: ["parsley"], sides: null },
    { id: "creamy-parmesan-gangjeong", name: "Creamy Parmesan Gangjeong", section: "Fried chicken", toppings: ["parmesan", "parsley"], sides: null },
  ],
};
