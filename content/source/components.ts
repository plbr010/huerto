/**
 * Cooking components: how each protein, vegetable and grain behaves in the
 * kitchen. Archetypes combine these into full recipes. All text is original.
 *
 * Tokens inside step text are rendered per user unit preference:
 *   [[cm:2]]     → "2 cm" | "¾ in"
 *   [[oven:200]] → "200 °C" | "400 °F"
 * `{o}` in Spanish text agrees with the ingredient's gender and number.
 */
import type { L10n } from "./lang";

export type ProteinOp = "pan" | "roast" | "simmer" | "cold" | "mash";

export interface Protein {
  id: string;
  title: L10n; // short title form
  qty: number; // per serving, in the ingredient's base unit
  ops: Partial<Record<ProteinOp, { en: string; es: string; min: number }>>;
  /** Prep done before cooking, e.g. drain and rinse. */
  prep?: L10n;
}

const legume = (id: string, title: L10n, roastable = false): Protein => ({
  id,
  title,
  qty: 120,
  prep: { en: "drained and rinsed", es: "escurrid{o} y enjuagad{o}" },
  ops: {
    pan: {
      en: "Add the {p} to the pan and toss over medium-high heat until warmed through and lightly crisp at the edges.",
      es: "Añade {p} a la sartén y saltea a fuego medio-alto hasta que se calienten y se doren un poco por los bordes.",
      min: 6,
    },
    ...(roastable
      ? {
          roast: {
            en: "Pat the {p} dry with a clean towel so they crisp in the oven.",
            es: "Seca bien {p} con un paño limpio para que queden crujientes en el horno.",
            min: 25,
          },
        }
      : {}),
    simmer: {
      en: "Stir in the {p} and let them simmer in the sauce so they absorb the flavor.",
      es: "Incorpora {p} y deja que se cocinen en la salsa para que tomen sabor.",
      min: 10,
    },
    cold: {
      en: "Pat the {p} dry and season them with a pinch of salt.",
      es: "Seca {p} y sazona con una pizca de sal.",
      min: 0,
    },
    mash: {
      en: "Mash the {p} with a fork, leaving some texture.",
      es: "Aplasta {p} con un tenedor dejando algo de textura.",
      min: 0,
    },
  },
});

export const PROTEINS: Protein[] = [
  legume("chickpeas", { en: "Chickpea", es: "garbanzos" }, true),
  legume("black_beans", { en: "Black Bean", es: "alubias negras" }),
  legume("white_beans", { en: "White Bean", es: "alubias blancas" }),
  legume("kidney_beans", { en: "Red Bean", es: "alubias rojas" }),
  legume("pinto_beans", { en: "Pinto Bean", es: "alubias pintas" }),
  legume("butter_beans", { en: "Butter Bean", es: "judiones" }, true),
  legume("brown_lentils", { en: "Lentil", es: "lentejas" }),
  {
    id: "tofu_firm",
    title: { en: "Crispy Tofu", es: "tofu crujiente" },
    qty: 100,
    prep: { en: "pressed for 10 minutes and cut into [[cm:2]] cubes", es: "prensado 10 minutos y cortado en dados de [[cm:2]]" },
    ops: {
      pan: {
        en: "Fry the {p} in the pan over medium-high heat, turning, until golden on most sides.",
        es: "Fríe {p} en la sartén a fuego medio-alto, dándole la vuelta, hasta que se dore por casi todas sus caras.",
        min: 8,
      },
      roast: {
        en: "Toss the {p} with a little oil so it browns well in the oven.",
        es: "Mezcla {p} con un poco de aceite para que se dore bien en el horno.",
        min: 25,
      },
      simmer: {
        en: "Add the {p} for the last minutes so it warms through without breaking up.",
        es: "Añade {p} en los últimos minutos para que se caliente sin romperse.",
        min: 5,
      },
    },
  },
  {
    id: "tofu_smoked",
    title: { en: "Smoked Tofu", es: "tofu ahumado" },
    qty: 100,
    prep: { en: "cut into thin strips", es: "cortado en tiras finas" },
    ops: {
      pan: {
        en: "Sear the {p} in the pan until the edges brown.",
        es: "Marca {p} en la sartén hasta que se doren los bordes.",
        min: 5,
      },
      cold: { en: "The {p} is ready to eat; keep it chilled until serving.", es: "{P} ya está listo para comer; mantenlo en frío hasta servir.", min: 0 },
    },
  },
  {
    id: "tempeh",
    title: { en: "Tempeh", es: "tempeh" },
    qty: 90,
    prep: { en: "cut into [[cm:1]] slices", es: "cortado en láminas de [[cm:1]]" },
    ops: {
      pan: {
        en: "Fry the {p} in the pan until both sides are deep golden.",
        es: "Fríe {p} en la sartén hasta que esté bien dorado por ambos lados.",
        min: 8,
      },
      roast: { en: "Brush the {p} with oil so it roasts evenly.", es: "Pinta {p} con aceite para que se ase de forma uniforme.", min: 20 },
      simmer: { en: "Add the {p} and let it soak up the sauce.", es: "Añade {p} y deja que absorba la salsa.", min: 8 },
    },
  },
  {
    id: "edamame",
    title: { en: "Edamame", es: "edamame" },
    qty: 80,
    prep: { en: "thawed", es: "descongelado" },
    ops: {
      pan: { en: "Add the {p} and stir-fry until bright green and hot.", es: "Añade {p} y saltea hasta que esté verde intenso y caliente.", min: 3 },
      simmer: { en: "Stir in the {p} and cook until hot.", es: "Incorpora {p} y cocina hasta que esté caliente.", min: 3 },
      cold: { en: "Blanch the {p} for 1 minute in boiling water, then cool under cold water.", es: "Escalda {p} 1 minuto en agua hirviendo y enfríalo bajo el grifo.", min: 2 },
    },
  },
  {
    id: "seitan",
    title: { en: "Seitan", es: "seitán" },
    qty: 100,
    prep: { en: "torn into bite-size pieces", es: "troceado en bocados" },
    ops: {
      pan: { en: "Fry the {p} in the pan until browned and crisp at the edges.", es: "Fríe {p} en la sartén hasta que se dore y quede crujiente por los bordes.", min: 7 },
      roast: { en: "Toss the {p} with a little oil.", es: "Mezcla {p} con un poco de aceite.", min: 18 },
    },
  },
  {
    id: "eggs",
    title: { en: "Egg", es: "huevo" },
    qty: 2,
    ops: {
      cold: {
        en: "Boil the {p} for 8 minutes, cool them in cold water, then peel and halve.",
        es: "Cuece {p} 8 minutos, enfríalos en agua fría, pélalos y pártelos por la mitad.",
        min: 10,
      },
      pan: {
        en: "Make small wells and crack in the {p}; cover and cook until the whites are set.",
        es: "Haz unos huecos y casca {p}; tapa y cocina hasta que cuajen las claras.",
        min: 6,
      },
    },
  },
  {
    id: "feta",
    title: { en: "Feta", es: "feta" },
    qty: 40,
    ops: {
      cold: { en: "Crumble the {p}.", es: "Desmenuza {p}.", min: 0 },
      roast: { en: "Break the {p} into large pieces.", es: "Parte {p} en trozos grandes.", min: 10 },
    },
  },
  {
    id: "halloumi",
    title: { en: "Halloumi", es: "halloumi" },
    qty: 60,
    prep: { en: "cut into [[cm:1]] slices", es: "cortado en lonchas de [[cm:1]]" },
    ops: {
      pan: { en: "Sear the {p} in the pan until golden on both sides.", es: "Dora {p} en la sartén por ambos lados.", min: 4 },
      roast: { en: "Pat the {p} dry so it browns.", es: "Seca {p} para que se dore.", min: 10 },
    },
  },
  {
    id: "salmon",
    title: { en: "Salmon", es: "salmón" },
    qty: 120,
    ops: {
      roast: { en: "Season the {p} with salt and pepper.", es: "Salpimienta {p}.", min: 12 },
      pan: { en: "Cook the {p} skin-side down for 5 minutes, then turn and cook 2–3 minutes more.", es: "Cocina {p} por el lado de la piel 5 minutos, dale la vuelta y cocina 2–3 minutos más.", min: 8 },
    },
  },
  {
    id: "hake",
    title: { en: "Hake", es: "merluza" },
    qty: 130,
    ops: {
      roast: { en: "Season the {p} with salt and pepper.", es: "Salpimienta {p}.", min: 10 },
      simmer: { en: "Lay the {p} on top of the sauce, cover and cook until it flakes easily.", es: "Coloca {p} sobre la salsa, tapa y cocina hasta que se separe en lascas.", min: 7 },
    },
  },
  {
    id: "tuna_canned",
    title: { en: "Tuna", es: "atún" },
    qty: 60,
    prep: { en: "drained", es: "escurrido" },
    ops: { cold: { en: "Flake the {p} into large pieces.", es: "Desmenuza {p} en trozos grandes.", min: 0 } },
  },
  {
    id: "sardines_canned",
    title: { en: "Sardine", es: "sardinas" },
    qty: 60,
    prep: { en: "drained", es: "escurridas" },
    ops: { cold: { en: "Break the {p} into chunks.", es: "Trocea {p}.", min: 0 } },
  },
  {
    id: "prawns",
    title: { en: "Shrimp", es: "langostinos" },
    qty: 100,
    ops: {
      pan: { en: "Cook the {p} over high heat until pink all over, then set aside.", es: "Cocina {p} a fuego fuerte hasta que estén rosados y resérvalos.", min: 4 },
      simmer: { en: "Add the {p} and cook just until pink.", es: "Añade {p} y cocina solo hasta que estén rosados.", min: 3 },
    },
  },
  {
    id: "chicken_thigh",
    title: { en: "Chicken", es: "pollo" },
    qty: 110,
    prep: { en: "cut into bite-size pieces", es: "cortados en bocados" },
    ops: {
      pan: { en: "Season the {p} with salt, then brown it in the pan until cooked through with no pink inside.", es: "Sala {p} y dóralo en la sartén hasta que esté hecho por dentro.", min: 10 },
      roast: { en: "Season the {p} and spread it on the tray.", es: "Sazona {p} y repártelo en la bandeja.", min: 25 },
      simmer: { en: "Add the {p} and let it simmer in the sauce until cooked through with no pink inside.", es: "Añade {p} y deja que se cueza en la salsa hasta que esté hecho por dentro.", min: 15 },
    },
  },
];

export type VegOp = "roast" | "saute" | "simmer" | "raw" | "steam";

export interface Veg {
  id: string;
  title: L10n;
  qty: number; // grams per serving (main role); secondary role uses 70 %
  cut: L10n;
  rawCut?: L10n;
  ops: Partial<Record<VegOp, number>>; // minutes
}

const v = (id: string, title: L10n, qty: number, cut: L10n, ops: Partial<Record<VegOp, number>>, rawCut?: L10n): Veg => ({ id, title, qty, cut, ops, rawCut });

export const VEGETABLES: Veg[] = [
  v("sweet_potato", { en: "Sweet Potato", es: "boniato" }, 150, { en: "peeled and cut into [[cm:2]] cubes", es: "pelad{o} y cortad{o} en dados de [[cm:2]]" }, { roast: 30, saute: 15, simmer: 18 }),
  v("potato", { en: "Potato", es: "patata" }, 150, { en: "scrubbed and cut into [[cm:2]] cubes", es: "lavad{o} y cortad{o} en dados de [[cm:2]]" }, { roast: 35, saute: 18, simmer: 20 }),
  v("carrot", { en: "Carrot", es: "zanahoria" }, 90, { en: "cut into thin coins", es: "cortad{o} en rodajas finas" }, { roast: 25, saute: 8, simmer: 15, steam: 8, raw: 0 }, { en: "grated", es: "rallad{o}" }),
  v("broccoli", { en: "Broccoli", es: "brócoli" }, 120, { en: "cut into small florets", es: "cortad{o} en ramilletes pequeños" }, { roast: 20, saute: 6, steam: 5, simmer: 6 }),
  v("cauliflower", { en: "Cauliflower", es: "coliflor" }, 130, { en: "cut into small florets", es: "cortad{o} en ramilletes pequeños" }, { roast: 25, saute: 8, simmer: 12, steam: 7 }),
  v("zucchini", { en: "Zucchini", es: "calabacín" }, 120, { en: "cut into half-moons", es: "cortad{o} en medias lunas" }, { roast: 18, saute: 6, simmer: 8 }, { en: "cut into thin ribbons", es: "cortad{o} en cintas finas" }),
  v("eggplant", { en: "Eggplant", es: "berenjena" }, 130, { en: "cut into [[cm:2]] cubes", es: "cortad{o} en dados de [[cm:2]]" }, { roast: 28, saute: 12, simmer: 15 }),
  v("red_pepper", { en: "Red Pepper", es: "pimiento rojo" }, 90, { en: "seeded and sliced into strips", es: "sin semillas y cortad{o} en tiras" }, { roast: 20, saute: 7, simmer: 10, raw: 0 }, { en: "seeded and finely diced", es: "sin semillas y picad{o} fino" }),
  v("green_pepper", { en: "Green Pepper", es: "pimiento verde" }, 80, { en: "seeded and sliced into strips", es: "sin semillas y cortad{o} en tiras" }, { roast: 20, saute: 7, simmer: 10, raw: 0 }, { en: "seeded and finely diced", es: "sin semillas y picad{o} fino" }),
  v("cherry_tomatoes", { en: "Cherry Tomato", es: "tomates cherri" }, 100, { en: "halved", es: "partid{o} por la mitad" }, { roast: 15, saute: 4, raw: 0 }),
  v("tomato", { en: "Tomato", es: "tomate" }, 120, { en: "chopped", es: "trocead{o}" }, { simmer: 12, raw: 0, saute: 5 }, { en: "diced", es: "cortad{o} en dados" }),
  v("spinach", { en: "Spinach", es: "espinacas" }, 45, { en: "roughly chopped if large", es: "picad{o} si son grandes" }, { saute: 2, simmer: 2, raw: 0 }),
  v("kale", { en: "Kale", es: "kale" }, 45, { en: "stems removed and leaves shredded", es: "sin tallos y con las hojas en tiras" }, { saute: 4, roast: 8, simmer: 5, raw: 0 }, { en: "stems removed, leaves shredded and massaged with a pinch of salt", es: "sin tallos, en tiras y masajeado con una pizca de sal" }),
  v("chard", { en: "Chard", es: "acelgas" }, 60, { en: "stems sliced and leaves shredded", es: "con las pencas en rodajas y las hojas en tiras" }, { saute: 5, simmer: 6 }),
  v("cabbage", { en: "Cabbage", es: "col" }, 90, { en: "finely shredded", es: "cortad{o} en juliana fina" }, { saute: 7, simmer: 10, raw: 0, roast: 22 }),
  v("red_cabbage", { en: "Red Cabbage", es: "lombarda" }, 80, { en: "finely shredded", es: "cortad{o} en juliana fina" }, { saute: 8, raw: 0, roast: 22 }),
  v("mushrooms", { en: "Mushroom", es: "champiñones" }, 110, { en: "sliced", es: "laminad{o}" }, { roast: 18, saute: 7, simmer: 10 }),
  v("butternut_squash", { en: "Squash", es: "calabaza" }, 150, { en: "peeled and cut into [[cm:2]] cubes", es: "pelad{o} y cortad{o} en dados de [[cm:2]]" }, { roast: 30, simmer: 18, saute: 15 }),
  v("green_beans", { en: "Green Bean", es: "judías verdes" }, 90, { en: "trimmed and halved", es: "sin puntas y partid{o} por la mitad" }, { roast: 18, saute: 7, steam: 6, simmer: 8 }),
  v("peas", { en: "Pea", es: "guisantes" }, 70, { en: "straight from the freezer", es: "directamente del congelador" }, { saute: 3, simmer: 4, steam: 3 }),
  v("corn", { en: "Corn", es: "maíz" }, 70, { en: "drained if canned", es: "escurrid{o} si es de lata" }, { saute: 4, roast: 15, simmer: 4, raw: 0 }),
  v("asparagus", { en: "Asparagus", es: "espárragos" }, 100, { en: "woody ends snapped off, cut into [[cm:4]] pieces", es: "sin la parte dura y cortad{o} en trozos de [[cm:4]]" }, { roast: 12, saute: 5, steam: 4 }),
  v("artichoke", { en: "Artichoke", es: "alcachofa" }, 80, { en: "drained and quartered", es: "escurrid{o} y cortad{o} en cuartos" }, { roast: 15, saute: 5, raw: 0, simmer: 5 }),
  v("beetroot", { en: "Beet", es: "remolacha" }, 90, { en: "cut into wedges", es: "cortad{o} en gajos" }, { roast: 15, raw: 0 }),
  v("cucumber", { en: "Cucumber", es: "pepino" }, 90, { en: "diced", es: "cortad{o} en dados" }, { raw: 0 }),
  v("romaine", { en: "Romaine", es: "lechuga romana" }, 60, { en: "shredded", es: "cortad{o} en tiras" }, { raw: 0 }),
  v("arugula", { en: "Arugula", es: "rúcula" }, 30, { en: "rinsed", es: "lavad{o}" }, { raw: 0 }),
  v("radish", { en: "Radish", es: "rábanos" }, 50, { en: "thinly sliced", es: "cortad{o} en láminas finas" }, { raw: 0, roast: 15 }),
  v("fennel", { en: "Fennel", es: "hinojo" }, 90, { en: "cored and thinly sliced", es: "sin el corazón y laminad{o}" }, { roast: 25, saute: 10, raw: 0, simmer: 12 }),
  v("brussels_sprouts", { en: "Brussels Sprout", es: "coles de Bruselas" }, 110, { en: "trimmed and halved", es: "limpi{o} y partid{o} por la mitad" }, { roast: 25, saute: 9 }),
  v("bok_choy", { en: "Bok Choy", es: "pak choi" }, 90, { en: "quartered lengthwise", es: "cortad{o} en cuartos a lo largo" }, { saute: 4, steam: 4, simmer: 4 }),
  v("leek", { en: "Leek", es: "puerro" }, 80, { en: "white and light green parts sliced and rinsed", es: "con la parte blanca y verde clara en rodajas y bien lavad{o}" }, { saute: 8, simmer: 12, roast: 20 }),
  v("roasted_peppers", { en: "Roasted Pepper", es: "pimientos asados" }, 70, { en: "drained and sliced", es: "escurrid{o} y cortad{o} en tiras" }, { raw: 0, saute: 3, simmer: 5 }),
];

export interface Grain {
  id: string;
  title: L10n;
  qty: number; // dry grams per serving (gnocchi: fresh)
  min: number;
  cook: L10n;
}

export const GRAINS: Grain[] = [
  { id: "brown_rice", title: { en: "Brown Rice", es: "arroz integral" }, qty: 70, min: 30, cook: { en: "Cook the {g} in plenty of salted boiling water until tender, about 30 minutes, then drain.", es: "Cuece {g} en abundante agua con sal hasta que esté tierno, unos 30 minutos, y escúrrelo." } },
  { id: "white_rice", title: { en: "Rice", es: "arroz" }, qty: 70, min: 12, cook: { en: "Rinse the {g}, then simmer it with 1.5 times its volume of water, covered, for 12 minutes. Rest 5 minutes off the heat.", es: "Lava {g} y cuécelo tapado con 1,5 veces su volumen de agua durante 12 minutos. Déjalo reposar 5 minutos fuera del fuego." } },
  { id: "quinoa", title: { en: "Quinoa", es: "quinoa" }, qty: 65, min: 15, cook: { en: "Rinse the {g} and simmer it in twice its volume of water for 15 minutes, until the water is absorbed.", es: "Lava {g} y cuécela con el doble de su volumen de agua durante 15 minutos, hasta que absorba el agua." } },
  { id: "millet", title: { en: "Millet", es: "mijo" }, qty: 65, min: 20, cook: { en: "Toast the {g} in a dry pan for 2 minutes, then simmer with 2.5 times its volume of water for 18 minutes.", es: "Tuesta {g} en seco 2 minutos y cuécelo con 2,5 veces su volumen de agua durante 18 minutos." } },
  { id: "couscous", title: { en: "Couscous", es: "cuscús" }, qty: 65, min: 5, cook: { en: "Pour an equal volume of boiling water over the {g}, cover and leave for 5 minutes, then fluff with a fork.", es: "Vierte sobre {g} el mismo volumen de agua hirviendo, tapa 5 minutos y suéltalo con un tenedor." } },
  { id: "bulgur", title: { en: "Bulgur", es: "bulgur" }, qty: 65, min: 12, cook: { en: "Simmer the {g} with twice its volume of water for 10–12 minutes, then drain any excess.", es: "Cuece {g} con el doble de su volumen de agua 10–12 minutos y escurre el exceso." } },
  { id: "pasta", title: { en: "Pasta", es: "pasta" }, qty: 85, min: 11, cook: { en: "Cook the {g} in well-salted boiling water until al dente. Save a mug of the cooking water before draining.", es: "Cuece {g} en agua hirviendo con sal hasta que esté al dente. Reserva una taza del agua de cocción antes de escurrir." } },
  { id: "spaghetti", title: { en: "Spaghetti", es: "espaguetis" }, qty: 85, min: 10, cook: { en: "Cook the {g} in well-salted boiling water until al dente. Save a mug of the cooking water before draining.", es: "Cuece {g} en agua hirviendo con sal hasta que estén al dente. Reserva una taza del agua de cocción antes de escurrir." } },
  { id: "rice_noodles", title: { en: "Rice Noodle", es: "fideos de arroz" }, qty: 75, min: 6, cook: { en: "Soak or boil the {g} following the packet, then rinse under cold water so they don't stick.", es: "Hidrata o cuece {g} según el paquete y acláralos con agua fría para que no se peguen." } },
  { id: "soba", title: { en: "Soba", es: "soba" }, qty: 75, min: 5, cook: { en: "Boil the {g} for 4–5 minutes, then rinse under cold water.", es: "Cuece {g} 4–5 minutos y acláralos con agua fría." } },
  { id: "polenta", title: { en: "Polenta", es: "polenta" }, qty: 55, min: 6, cook: { en: "Whisk the {g} into 4 times its volume of simmering salted water and stir for 5 minutes until thick and creamy.", es: "Añade {g} en forma de lluvia a 4 veces su volumen de agua con sal hirviendo y remueve 5 minutos hasta que espese." } },
];

/** Dried pulses: only used in simmered dishes, and they bring their own liquid. */
export const DRY_PULSES: Protein[] = [
  { id: "red_lentils", title: { en: "Red Lentil", es: "lentejas rojas" }, qty: 55, ops: { simmer: { en: "Rinse the {p} in a sieve and add them with the liquid; they will soften and thicken the pot.", es: "Lava {p} en un colador y añádelas con el líquido; se desharán y espesarán el guiso.", min: 20 } } },
  { id: "green_lentils_dry", title: { en: "Green Lentil", es: "lentejas verdinas" }, qty: 55, ops: { simmer: { en: "Rinse the {p} and add them with the liquid; they need about 30 minutes to become tender.", es: "Lava {p} y añádelas con el líquido; necesitan unos 30 minutos para quedar tiernas.", min: 30 } } },
  { id: "yellow_split_peas", title: { en: "Split Pea", es: "guisantes partidos" }, qty: 55, ops: { simmer: { en: "Rinse the {p} well and add them with the liquid; they take about 40 minutes to break down.", es: "Lava bien {p} y añádelos con el líquido; tardan unos 40 minutos en deshacerse.", min: 40 } } },
];

export const findProtein = (id: string) => [...PROTEINS, ...DRY_PULSES].find((p) => p.id === id)!;
export const findVeg = (id: string) => VEGETABLES.find((x) => x.id === id)!;
export const findGrain = (id: string) => GRAINS.find((g) => g.id === id)!;
