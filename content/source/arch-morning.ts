/** Breakfasts (sweet and savory) and snacks. */
import type { Ctx } from "./builder";
import type { Line } from "./flavors";
import { type Archetype, T, E, S, EL, SL, A, enList, splitAromatics, stepAromatics, stepSpices, stepDressing, stepFinish, shortEn, shortEsThe, esList } from "./arch-types";

// ─── Sweet helpers ─────────────────────────────────────────────────────────

function fruitNote(id: string, mode: "top" | "mix" | "blend"): { en: string; es: string } | undefined {
  if (mode === "blend") return id === "banana" ? { en: "peeled and broken into chunks; frozen is best", es: "pelad{o} y troceado; mejor si está congelado" } : undefined;
  const m: Record<string, { en: string; es: string }> = {
    apple: mode === "mix" ? { en: "grated", es: "rallad{o}" } : { en: "thinly sliced", es: "cortad{o} en láminas finas" },
    pear: mode === "mix" ? { en: "grated", es: "rallad{o}" } : { en: "thinly sliced", es: "cortad{o} en láminas finas" },
    banana: mode === "mix" ? { en: "mashed", es: "machacad{o}" } : { en: "sliced", es: "cortad{o} en rodajas" },
    peach: { en: "diced", es: "cortad{o} en dados" },
    orange: { en: "zested, then peeled and segmented", es: "con su ralladura, pelad{o} y en gajos" },
    strawberries: { en: "hulled and sliced", es: "sin el rabito y laminad{o}" },
    carrot: { en: "finely grated", es: "rallad{o} fin{o}" },
    mango: { en: "thawed", es: "descongelad{o}" },
    mixed_berries: { en: "thawed if frozen", es: "descongelad{o}" },
  };
  return m[id];
}

/** Adds the flavor's fruit + extras + optional topping, returns ids. */
function sweetLines(c: Ctx, mode: "top" | "mix" | "blend", o: { skipFruit?: boolean; fruitScale?: number } = {}) {
  const sw = c.sw;
  const fruit = sw.fruit && !o.skipFruit ? c.add(sw.fruit[0], sw.fruit[1] * (o.fruitScale ?? 1), { note: fruitNote(sw.fruit[0], mode) }) : undefined;
  const extras = sw.extras.map(([id, q]) => c.add(id, q, { note: id === "lemon" || id === "lime" ? { en: "zest and juice", es: "ralladura y zumo" } : id === "ginger" ? { en: "finely grated", es: "rallad{o}" } : id === "dates" || id === "dried_apricots" ? { en: "chopped", es: "picad{o}" } : undefined }));
  const top = sw.topping && !c.lines.has(sw.topping[0]) ? c.add(sw.topping[0], sw.topping[1], { optional: true, note: ["almonds", "walnuts", "hazelnuts", "cashews"].includes(sw.topping[0]) ? { en: "roughly chopped", es: "picad{o}" } : undefined }) : undefined;
  return { fruit, extras, top };
}

const DRINKS = ["oat_drink", "soy_drink", "milk", "rice_drink"];
const drinkFor = (c: Ctx) => c.sel.variant && DRINKS.includes(c.sel.variant) ? c.sel.variant : DRINKS[c.sel.seed % 2];
const yogurtFor = (c: Ctx) => (c.sel.variant === "milk" ? "greek_yogurt" : "soy_yogurt");

const sweetDesc = (noun: { en: string; es: string }, tail: { en: string; es: string }) => (c: Ctx) => ({
  en: `${c.sw.en} ${noun.en}${tail.en}`,
  es: `${noun.es} ${c.sw.es}${tail.es}`,
});

const overnight_oats: Archetype = {
  id: "overnight_oats", family: "sweet", technique: "no-cook", meals: ["breakfast"], target: 15, servings: 2, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["oat_drink", "soy_drink", "milk"],
  key: (s) => `overnight_oats|${s.sweet!.id}`,
  build(c) {
    const oats = c.add("oats", 50); const chia = c.add("chia", 0.5);
    const dr = c.add(drinkFor(c), 120); const yo = c.add(yogurtFor(c), 50);
    const { fruit, extras, top } = sweetLines(c, "mix");
    c.add("salt", null);
    const half = fruit && !["pumpkin_puree", "carrot"].includes(fruit);
    c.step(
      `In a bowl or two jars, stir together ${E([oats, chia, dr, yo, ...extras])} with a tiny pinch of salt.`,
      `En un cuenco o en dos tarros, mezcla ${S([oats, chia, dr, yo, ...extras])} con una pizca pequeña de sal.`,
      [oats, chia, dr, yo, ...extras, "salt"],
    );
    if (fruit) c.step(`Fold in ${half ? "half of " : ""}${E([fruit])}.`, `Incorpora ${half ? "la mitad de " : ""}${S([fruit])}.`.replace("la mitad de el", "la mitad del").replace("la mitad de los", "la mitad de los"), [fruit]);
    c.step(`Cover and refrigerate overnight, or for at least 4 hours.`, `Tapa y deja en la nevera toda la noche o al menos 4 horas.`, []);
    stepFinish(c, { en: `In the morning, stir and loosen with a splash of milk if needed${half ? ", then top with the rest of the fruit" : ""}.`, es: `Por la mañana, remueve y añade un chorrito de bebida si está muy espeso${half ? "; termina con el resto de la fruta" : ""}.` }, [], top);
    c.prepMin = 5; c.cookMin = 0;
    c.tags.add("no_cook"); c.tags.add("make_ahead");
    if (c.sw.season) c.tags.add(`season:${c.sw.season}`);
  },
  title: (c) => T(`${c.sw.en} Overnight Oats`, `Avena remojada ${c.sw.es}`),
  desc: sweetDesc({ en: "overnight oats", es: "Avena remojada" }, { en: " you stir together in five minutes the night before. Breakfast is waiting in the fridge.", es: " que preparas en cinco minutos la noche anterior. El desayuno te espera en la nevera." }),
};

const porridge: Archetype = {
  id: "porridge", family: "sweet", technique: "simmering", meals: ["breakfast"], target: 15, servings: 2, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["oat_drink", "soy_drink", "milk", "rice_drink"],
  key: (s) => `porridge|${s.sweet!.id}`,
  build(c) {
    const oats = c.add("oats", 50); const dr = c.add(drinkFor(c), 150);
    const { fruit, extras, top } = sweetLines(c, "mix");
    c.add("salt", null);
    const flax = c.add("flaxseed", 0.5);
    c.step(
      `Put ${E([oats, dr])} in a small pan with 100 ml water per serving and a pinch of salt.`,
      `Pon ${S([oats, dr])} en un cazo con 100 ml de agua por ración y una pizca de sal.`,
      [oats, dr, "salt"],
    );
    const cookIn = fruit && ["apple", "pear", "carrot", "pumpkin_puree", "banana"].includes(fruit);
    c.step(
      `Bring to a simmer and cook, stirring often, for 5 minutes until thick and creamy${cookIn ? `, adding ${E([fruit!])} halfway` : ""}.`,
      `Lleva a ebullición suave y cocina 5 minutos, removiendo a menudo, hasta que espese y quede cremoso${cookIn ? `; añade ${S([fruit!])} a mitad de cocción` : ""}.`,
      cookIn ? [fruit!] : [], 5,
    );
    c.step(`Stir in ${E([...extras, flax])}.`, `Incorpora ${S([...extras, flax])}.`, [...extras, flax]);
    stepFinish(c, { en: `Spoon into bowls${fruit && !cookIn ? ` and top with ${E([fruit])}` : ""}.`, es: `Sirve en cuencos${fruit && !cookIn ? ` con ${S([fruit])} por encima` : ""}.` }, [], top);
    if (fruit && !cookIn) c.steps[c.steps.length - 1].uses.push(fruit);
    c.prepMin = 3; c.cookMin = 7;
    if (c.sw.season) c.tags.add(`season:${c.sw.season}`);
  },
  title: (c) => T(`${c.sw.en} Porridge`, `Porridge ${c.sw.es}`),
  desc: sweetDesc({ en: "porridge", es: "Porridge" }, { en: ": a warm, creamy bowl in under ten minutes.", es: ": un cuenco caliente y cremoso en menos de diez minutos." }),
};

const chia_pudding: Archetype = {
  id: "chia_pudding", family: "sweet", technique: "no-cook", meals: ["breakfast", "snack"], target: 15, servings: 2, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["soy_drink", "oat_drink", "milk"],
  key: (s) => `chia_pudding|${s.sweet!.id}`,
  build(c) {
    const chia = c.add("chia", 2.5); const dr = c.add(drinkFor(c), 160);
    const { fruit, extras, top } = sweetLines(c, "top");
    c.step(
      `Whisk ${E([chia, dr, ...extras])} in a bowl. Wait 5 minutes, then whisk again to break up any clumps.`,
      `Bate ${S([chia, dr, ...extras])} en un cuenco. Espera 5 minutos y vuelve a batir para deshacer los grumos.`,
      [chia, dr, ...extras], 5,
    );
    c.step(`Cover and chill for at least 2 hours, or overnight, until thick and spoonable.`, `Tapa y refrigera al menos 2 horas, o toda la noche, hasta que espese.`, [], 120);
    stepFinish(c, { en: `Divide between glasses${fruit ? ` and top with ${E([fruit])}` : ""}.`, es: `Reparte en vasos${fruit ? ` y cubre con ${S([fruit])}` : ""}.` }, [], top);
    if (fruit) c.steps[c.steps.length - 1].uses.push(fruit);
    c.prepMin = 8; c.cookMin = 0;
    c.tags.add("no_cook"); c.tags.add("make_ahead");
    if (c.sw.season) c.tags.add(`season:${c.sw.season}`);
  },
  title: (c) => T(`${c.sw.en} Chia Pudding`, `Pudin de chía ${c.sw.es}`),
  desc: sweetDesc({ en: "chia pudding", es: "Pudin de chía" }, { en: " that sets in the fridge. Make two at once for tomorrow too.", es: " que cuaja solo en la nevera. Prepara dos y ya tienes el de mañana." }),
};

const smoothie: Archetype = {
  id: "smoothie", family: "sweet", technique: "blending", meals: ["breakfast", "snack"], target: 15, servings: 2, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["soy_drink", "oat_drink", "milk"],
  key: (s) => `smoothie|${s.sweet!.id}`,
  build(c) {
    const dr = c.add(drinkFor(c), 180);
    const { fruit, extras, top } = sweetLines(c, "blend", { fruitScale: 1.3 });
    const body = !fruit || !["banana", "mango"].includes(fruit) ? c.add("banana", 0.5, { note: fruitNote("banana", "blend") }) : undefined;
    const prot = c.sel.variant === "milk" ? c.add("greek_yogurt", 60) : c.add("tofu_silken", 60);
    const oats = c.add("oats", 15);
    const blendIds = [fruit, body, prot, oats, ...extras].filter(Boolean) as string[];
    c.step(
      `Put ${E([dr])} in the blender first, then add ${E(blendIds)}.`,
      `Pon primero ${S([dr])} en la batidora y añade ${S(blendIds)}.`,
      [dr, ...blendIds],
    );
    c.step(`Blend for 45–60 seconds until completely smooth. Add a little water or ice to adjust the thickness.`, `Tritura 45–60 segundos hasta que quede totalmente fino. Ajusta la textura con un poco de agua o hielo.`, []);
    stepFinish(c, { en: "Pour into glasses and drink straight away.", es: "Sirve en vasos y tómalo al momento." }, [], top);
    c.prepMin = 5; c.cookMin = 0;
    c.tags.add("no_cook");
    if (c.sw.season) c.tags.add(`season:${c.sw.season}`);
  },
  title: (c) => T(`${c.sw.en} Smoothie`, `Batido ${c.sw.es}`),
  desc: sweetDesc({ en: "smoothie", es: "Batido" }, { en: " with oats and a protein boost, so it keeps you going until lunch.", es: " con avena y un extra de proteína para llegar bien a la comida." }),
};

const pancakes: Archetype = {
  id: "pancakes", family: "sweet", technique: "pan-frying", meals: ["breakfast"], target: 15, servings: 2, difficulty: "medium",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["soy_drink", "oat_drink", "milk"],
  key: (s) => `pancakes|${s.sweet!.id}`,
  build(c) {
    const fl = c.add("whole_wheat_flour", 55); const bp = c.add("baking_powder", 0.75);
    const dr = c.add(drinkFor(c), 90);
    const binder = c.sel.variant === "milk" ? c.add("eggs", 0.5) : c.add("flaxseed", 0.5);
    const oil = c.oil(0.5); c.add("salt", null);
    const { fruit, extras, top } = sweetLines(c, "top");
    if (c.sel.variant !== "milk") c.step(`Mix the flaxseed with 2 tbsp water and leave for 5 minutes.`, `Mezcla la linaza con 2 cucharadas de agua y deja reposar 5 minutos.`, [binder], 5);
    c.step(
      `In a bowl, whisk ${E([fl, bp])} with a pinch of salt. Add ${binder === "flaxseed" ? EL([dr, ...extras], ["the flax mixture"]) : E([dr, binder, ...extras])} and stir until just combined; a few lumps are fine.`,
      `En un cuenco, mezcla ${S([fl, bp])} con una pizca de sal. Añade ${binder === "flaxseed" ? SL([dr, ...extras], ["la mezcla de linaza"]) : S([dr, binder, ...extras])} y remueve lo justo para integrar; algún grumo no importa.`,
      [fl, bp, "salt", dr, binder, ...extras],
    );
    c.step(
      `Heat a nonstick pan over medium heat and brush with a little oil. Cook small ladlefuls for 2 minutes, until bubbles appear, then flip and cook 1 minute more.`,
      `Calienta una sartén antiadherente a fuego medio y úntala con un poco de aceite. Vierte la masa a cazos pequeños y cocina 2 minutos, hasta que salgan burbujas; dales la vuelta y cocina 1 minuto más.`,
      [oil], 10,
    );
    stepFinish(c, { en: `Stack the pancakes${fruit ? ` and top with ${E([fruit])}` : ""}.`, es: `Apila las tortitas${fruit ? ` y cúbrelas con ${S([fruit])}` : ""}.` }, [], top);
    if (fruit) c.steps[c.steps.length - 1].uses.push(fruit);
    c.prepMin = 10; c.cookMin = 12;
    if (c.sw.season) c.tags.add(`season:${c.sw.season}`);
  },
  title: (c) => T(`${c.sw.en} Pancakes`, `Tortitas ${c.sw.es}`),
  desc: sweetDesc({ en: "pancakes", es: "Tortitas" }, { en: " made with whole-wheat flour. A weekend breakfast that doesn't take all morning.", es: " con harina integral. Un desayuno de fin de semana que no te lleva toda la mañana." }),
};

const baked_oats: Archetype = {
  id: "baked_oats", family: "sweet", technique: "baking", meals: ["breakfast", "snack"], target: 15, servings: 4, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["soy_drink", "oat_drink", "milk"],
  key: (s) => `baked_oats|${s.sweet!.id}`,
  build(c) {
    const oats = c.add("oats", 50); const bp = c.add("baking_powder", 0.25);
    const dr = c.add(drinkFor(c), 110); const flax = c.add("flaxseed", 0.5);
    c.add("salt", null);
    const { fruit, extras, top } = sweetLines(c, "mix");
    c.step(`Heat the oven to [[oven:180]] and lightly oil a medium baking dish.`, `Precalienta el horno a [[oven:180]] y engrasa ligeramente una fuente mediana.`, []);
    c.step(
      `Mix ${E([oats, bp, flax])} with a pinch of salt. Stir in ${E([dr, ...extras])}${fruit ? ` and most of ${E([fruit])}` : ""}.`,
      `Mezcla ${S([oats, bp, flax])} con una pizca de sal. Incorpora ${S([dr, ...extras])}${fruit ? ` y casi toda ${S([fruit])}`.replace("toda el", "todo el").replace("toda los", "todos los").replace("toda las", "todas las") : ""}.`,
      [oats, bp, flax, "salt", dr, ...extras, ...(fruit ? [fruit] : [])],
    );
    c.step(
      `Spread into the dish${fruit ? ", scatter over the remaining fruit" : ""} and bake for 30 minutes, until set and golden at the edges.`,
      `Extiende en la fuente${fruit ? ", reparte por encima el resto de la fruta" : ""} y hornea 30 minutos, hasta que cuaje y se dore por los bordes.`,
      [], 30,
    );
    stepFinish(c, { en: "Let it cool for 10 minutes before cutting into squares.", es: "Deja templar 10 minutos antes de cortar en porciones." }, [], top);
    c.prepMin = 10; c.cookMin = 30;
    c.tags.add("batch"); c.tags.add("make_ahead");
    c.storage = { en: "Keeps 4 days in the fridge. Eat it cold, or warm a square for 30 seconds.", es: "Se conserva 4 días en la nevera. Se puede tomar fría, o calentar una porción 30 segundos." };
    if (c.sw.season) c.tags.add(`season:${c.sw.season}`);
  },
  title: (c) => T(`${c.sw.en} Baked Oats`, `Avena al horno ${c.sw.es}`),
  desc: sweetDesc({ en: "baked oats", es: "Avena al horno" }, { en: " for four: bake once and breakfast is covered for most of the week.", es: " para cuatro: horneas una vez y tienes desayuno para casi toda la semana." }),
};

const yogurt_bowl: Archetype = {
  id: "yogurt_bowl", family: "sweet", technique: "assembling", meals: ["breakfast", "snack"], target: 15, servings: 2, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["soy_drink", "milk"],
  key: (s) => `yogurt_bowl|${s.sweet!.id}`,
  build(c) {
    const yo = c.add(c.sel.variant === "milk" ? "greek_yogurt" : "soy_yogurt", 170);
    const oats = c.add("oats", 20); const seeds = c.add("pumpkin_seeds", 8);
    const { fruit, extras, top } = sweetLines(c, "top");
    const sweet = extras.filter((x) => x === "maple_syrup");
    const rest = extras.filter((x) => x !== "maple_syrup");
    c.step(
      `Toast ${E([oats, seeds])} in a dry pan over medium heat for 3–4 minutes, stirring, until golden.${sweet.length ? " Turn off the heat and stir in the maple syrup so it clings." : ""}`,
      `Tuesta ${S([oats, seeds])} en una sartén sin aceite a fuego medio 3–4 minutos, removiendo, hasta que se doren.${sweet.length ? " Apaga el fuego y añade el sirope de arce para que se pegue." : ""}`,
      [oats, seeds, ...sweet], 4,
    );
    if (rest.length) c.step(`Stir ${E(rest)} into the yogurt.`, `Mezcla el yogur con ${S(rest)}.`, [yo, ...rest]);
    stepFinish(c, { en: `Spoon the yogurt into bowls${fruit ? `, add ${E([fruit])}` : ""} and scatter over the toasted oat crunch.`, es: `Reparte el yogur en cuencos${fruit ? `, añade ${S([fruit])}` : ""} y cubre con la avena tostada.` }, [], top);
    c.steps[c.steps.length - 1].uses.push(yo, ...(fruit ? [fruit] : []));
    c.prepMin = 5; c.cookMin = 4;
    if (c.sw.season) c.tags.add(`season:${c.sw.season}`);
  },
  title: (c) => T(`${c.sw.en} Yogurt Bowl with Toasted Oats`, `Bol de yogur ${c.sw.es} con avena tostada`),
  desc: sweetDesc({ en: "yogurt bowl", es: "Bol de yogur" }, { en: " with a quick pan-toasted oat and seed crunch.", es: " con un crujiente rápido de avena y pipas tostadas en sartén." }),
};

const granola: Archetype = {
  id: "granola", family: "sweet", technique: "baking", meals: ["breakfast", "snack"], target: 14, servings: 8, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true },
  key: (s) => `granola|${s.sweet!.id}`,
  build(c) {
    const oats = c.add("oats", 40); const sf = c.add("sunflower_seeds", 6); const ps = c.add("pumpkin_seeds", 6);
    const oil = c.add("olive_oil", 0.5); const mp = c.add("maple_syrup", 0.75); c.add("salt", null);
    const { fruit, extras, top } = sweetLines(c, "top", { fruitScale: 0.6 });
    const wet = extras.filter((x) => ["peanut_butter", "almond_butter", "vanilla", "pumpkin_puree", "lemon", "lime"].includes(x));
    const dry = extras.filter((x) => !wet.includes(x) && x !== "maple_syrup");
    const after = dry.filter((x) => ["raisins", "dates", "dried_apricots", "coconut_flakes"].includes(x));
    const before = dry.filter((x) => !after.includes(x));
    c.step(`Heat the oven to [[oven:160]] and line a large tray with parchment.`, `Precalienta el horno a [[oven:160]] y forra una bandeja grande con papel de horno.`, []);
    c.step(
      `Warm ${E([oil, mp, ...wet])} with a pinch of salt in a small pan until runny. Pour over ${E([oats, sf, ps, ...before])} in a large bowl and mix until everything is coated.`,
      `Calienta ${S([oil, mp, ...wet])} con una pizca de sal en un cazo hasta que esté fluido. Viértelo sobre ${S([oats, sf, ps, ...before])} en un bol grande y mezcla hasta que todo quede impregnado.`,
      [oil, mp, ...wet, "salt", oats, sf, ps, ...before],
    );
    c.step(
      `Spread out on the tray, pressing it down a little so it forms clusters. Bake for 25 minutes, turning the tray once, until golden.`,
      `Extiéndelo en la bandeja presionando un poco para que se formen racimos. Hornea 25 minutos, girando la bandeja una vez, hasta que se dore.`,
      [], 25,
    );
    c.step(
      `Let it cool completely on the tray; it crisps as it cools.${after.length ? ` Then break into clusters and mix in ${E(after)}.` : ""}`,
      `Deja que se enfríe por completo en la bandeja; se vuelve crujiente al enfriarse.${after.length ? ` Después rómpelo en trozos y mezcla con ${S(after)}.` : ""}`,
      after,
    );
    stepFinish(c, { en: `Serve with plant yogurt or milk${fruit ? ` and ${E([fruit])}` : ""}.`, es: `Sírvelo con yogur o bebida vegetal${fruit ? ` y ${S([fruit])}` : ""}.` }, [], top);
    if (fruit) c.steps[c.steps.length - 1].uses.push(fruit);
    c.prepMin = 10; c.cookMin = 25;
    c.tags.add("batch"); c.tags.add("make_ahead");
    c.storage = { en: "Keeps 2 weeks in an airtight jar.", es: "Se conserva 2 semanas en un tarro hermético." };
  },
  title: (c) => T(`${c.sw.en} Granola`, `Granola ${c.sw.es}`),
  desc: sweetDesc({ en: "granola", es: "Granola" }, { en: " baked in one tray. Eight servings for the jar.", es: " horneada en una sola bandeja. Ocho raciones para el tarro." }),
};

const muffins: Archetype = {
  id: "muffins", family: "sweet", technique: "baking", meals: ["breakfast", "snack"], target: 15, servings: 6, difficulty: "medium",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["soy_drink", "oat_drink", "milk"],
  key: (s) => `muffins|${s.sweet!.id}`,
  build(c) {
    const fl = c.add("whole_wheat_flour", 45); const oats = c.add("oats", 12); const bp = c.add("baking_powder", 0.5);
    const dr = c.add(drinkFor(c), 60); const oil = c.add("olive_oil", 1); const mp = c.add("maple_syrup", 1);
    const flax = c.add("flaxseed", 0.5); c.add("salt", null);
    const { fruit, extras, top } = sweetLines(c, "mix");
    c.step(`Heat the oven to [[oven:180]] and line a 12-hole muffin tin with paper cases.`, `Precalienta el horno a [[oven:180]] y pon 12 cápsulas de papel en un molde de magdalenas.`, []);
    c.step(`Mix the flaxseed with 6 tbsp water and leave for 5 minutes.`, `Mezcla la linaza con 6 cucharadas de agua y deja reposar 5 minutos.`, [flax], 5);
    c.step(`In a large bowl, whisk ${E([fl, oats, bp])} with a pinch of salt.`, `En un bol grande, mezcla ${S([fl, oats, bp])} con una pizca de sal.`, [fl, oats, bp, "salt"]);
    c.step(
      `In another bowl, whisk ${E([dr, oil, mp, ...extras.filter((x) => x !== "maple_syrup")])} with the flax mixture. Pour into the dry ingredients${fruit ? ` with ${E([fruit])}` : ""} and fold until just combined.`,
      `En otro cuenco, bate ${S([dr, oil, mp, ...extras.filter((x) => x !== "maple_syrup")])} con la mezcla de linaza. Vierte sobre los ingredientes secos${fruit ? ` junto con ${S([fruit])}` : ""} y mezcla con movimientos envolventes, lo justo.`,
      [dr, oil, mp, ...extras, ...(fruit ? [fruit] : [])],
    );
    if (top) c.step(
      `Divide the batter between the cases and, if you like, sprinkle the tops with ${E([top])}. Bake for 20–22 minutes, until a skewer comes out clean.`,
      `Reparte la masa en las cápsulas y, si quieres, espolvorea por encima ${S([top])}. Hornea 20–22 minutos, hasta que al pinchar con un palillo salga limpio.`,
      [top],
    );
    else c.step("", "", []);
    c.steps[c.steps.length - 1].timerSec = 22 * 60;
    if (!top) { c.steps[c.steps.length - 1].en = "Divide between the cases. Bake for 20–22 minutes, until a skewer comes out clean."; c.steps[c.steps.length - 1].es = "Reparte la masa en las cápsulas. Hornea 20–22 minutos, hasta que al pinchar con un palillo salga limpio."; }
    c.prepMin = 15; c.cookMin = 22;
    c.tags.add("batch"); c.tags.add("make_ahead"); c.tags.add("freezer_friendly");
    c.storage = { en: "Keeps 3 days in an airtight tin or 2 months frozen.", es: "Se conservan 3 días en una lata hermética o 2 meses congeladas." };
  },
  title: (c) => T(`${c.sw.en} Muffins`, `Magdalenas integrales ${c.sw.es}`),
  desc: sweetDesc({ en: "muffins", es: "Magdalenas integrales" }, { en: " with whole-wheat flour and oats. Makes twelve; they freeze well.", es: " con harina integral y avena. Salen doce y se congelan bien." }),
};

const fruit_toast: Archetype = {
  id: "fruit_toast", family: "sweet", technique: "assembling", meals: ["breakfast", "snack"], target: 14, servings: 2, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true }, variants: ["sunflower_butter", "ricotta", "almond_butter"],
  key: (s) => `fruit_toast|${s.sweet!.id}`,
  build(c) {
    const br = c.add("bread", 1);
    const hasButter = c.sw.extras.some(([id]) => id.endsWith("_butter"));
    const spread = hasButter ? undefined : c.add(c.sel.variant ?? "sunflower_butter", c.sel.variant === "ricotta" ? 40 : 1);
    const { fruit, extras, top } = sweetLines(c, "top");
    c.step(`Toast the bread.`, `Tuesta el pan.`, [br]);
    c.step(
      `Spread with ${E([spread, ...extras.filter((x) => x.endsWith("_butter") || x === "pumpkin_puree")])}${fruit ? `, then arrange ${E([fruit])} on top` : ""}.`,
      `Unta con ${S([spread, ...extras.filter((x) => x.endsWith("_butter") || x === "pumpkin_puree")])}${fruit ? ` y coloca encima ${S([fruit])}` : ""}.`,
      [...(spread ? [spread] : []), ...extras.filter((x) => x.endsWith("_butter") || x === "pumpkin_puree"), ...(fruit ? [fruit] : [])],
    );
    const sprinkle = extras.filter((x) => !(x.endsWith("_butter") || x === "pumpkin_puree"));
    stepFinish(c, { en: `Finish with ${E(sprinkle)}.`, es: `Termina con ${S(sprinkle)}.` }, [], top);
    c.steps[c.steps.length - 1].uses.push(...sprinkle);
    c.prepMin = 5; c.cookMin = 3;
    if (c.sw.season) c.tags.add(`season:${c.sw.season}`);
  },
  title: (c) => T(`${c.sw.en} Toast`, `Tostada ${c.sw.es}`),
  desc: sweetDesc({ en: "toast", es: "Tostada" }, { en: " on whole-grain bread: five minutes, no recipe needed after the first time.", es: " con pan integral: cinco minutos y después de la primera vez ya no necesitas receta." }),
};

const energy_bites: Archetype = {
  id: "energy_bites", family: "snack", technique: "no-cook", meals: ["snack"], target: 18, servings: 8, difficulty: "easy",
  veg: { slots: [] }, flavor: { sweet: true, pool: ["choc_hazelnut", "carrot_cake", "orange_date", "apricot_almond", "maple_walnut", "tropical"] },
  variants: ["almonds", "cashews", "sunflower_seeds", "pumpkin_seeds"],
  key: (s) => `energy_bites|${s.sweet!.id}|${s.variant}`,
  build(c) {
    const base = c.add(c.sel.variant!, 12);
    const dates = c.add("dates", 18); const oats = c.add("oats", 12); c.add("salt", null);
    const { fruit, extras, top } = sweetLines(c, "top", { skipFruit: !["carrot", "orange"].includes(c.sw.fruit?.[0] ?? ""), fruitScale: 0.3 });
    const ex = extras.filter((x) => x !== "maple_syrup");
    c.step(`Blitz ${E([base, oats])} in a food processor until finely chopped.`, `Tritura ${S([base, oats])} en un robot de cocina hasta que quede picado fino.`, [base, oats]);
    c.step(
      `Add ${EL([dates, ...ex, ...(fruit ? [fruit] : [])], ["a pinch of salt"])} and blend until the mixture sticks together when pressed. Add 1 tbsp water if it's too dry.`,
      `Añade ${SL([dates, ...ex, ...(fruit ? [fruit] : [])], ["una pizca de sal"])} y tritura hasta que la mezcla se compacte al presionarla. Si está muy seca, añade 1 cucharada de agua.`,
      [dates, ...ex, ...(fruit ? [fruit] : []), "salt"],
    );
    if (top) c.step(`Roll into 16 walnut-size balls with damp hands. If you like, roll them in ${E([top])} to coat.`, `Forma 16 bolitas del tamaño de una nuez con las manos húmedas. Si quieres, rebózalas en ${S([top])}.`, [top]);
    else c.step(`Roll into 16 walnut-size balls with damp hands.`, `Forma 16 bolitas del tamaño de una nuez con las manos húmedas.`, []);
    c.step(`Chill for 30 minutes to firm up.`, `Refrigera 30 minutos para que se endurezcan.`, [], 30);
    if (extras.includes("maple_syrup")) {
      c.steps[1].uses.push("maple_syrup");
      c.steps[1].en = c.steps[1].en.replace("Add the", "Add the maple syrup, the");
      c.steps[1].es = c.steps[1].es.replace("Añade ", "Añade el sirope de arce, ");
    }
    c.prepMin = 15; c.cookMin = 0;
    c.tags.add("no_cook"); c.tags.add("make_ahead"); c.tags.add("batch");
    c.storage = { en: "Keeps 1 week in the fridge or 2 months frozen.", es: "Se conservan 1 semana en la nevera o 2 meses congeladas." };
  },
  title: (c) => T(`${c.sw.en} Energy Bites with ${shortEn(c.sel.variant!)}`, `Bocaditos energéticos ${c.sw.es} con ${shortEsThe(c.sel.variant!).replace(/^(el|la|los|las) /, "")}`),
  desc: (c) => ({
    en: `No-bake bites sweetened with dates and built on ${shortEn(c.sel.variant!)}. Sixteen bites to keep in the fridge for afternoons.`,
    es: `Bocaditos sin horno endulzados con dátiles y con base de ${shortEsThe(c.sel.variant!).replace(/^(el|la|los|las) /, "")}. Dieciséis para tener en la nevera para las tardes.`,
  }),
};

// ─── Savory mornings ───────────────────────────────────────────────────────

const MORNING_VEG = ["spinach", "mushrooms", "cherry_tomatoes", "red_pepper", "kale", "zucchini", "asparagus", "chard", "corn", "green_pepper", "leek", "peas", "broccoli"];

const scramble: Archetype = {
  id: "scramble", family: "morning", technique: "pan-frying", meals: ["breakfast", "lunch"], target: 35, servings: 2, difficulty: "easy",
  protein: { ops: ["pan", "cold"], pool: ["tofu_firm", "eggs"] },
  veg: { slots: [{ ops: ["saute"], pool: MORNING_VEG }, { ops: ["saute"], pool: MORNING_VEG }] },
  flavor: { family: "handheld", pool: ["smoky_paprika", "mediterranean_herb", "chipotle_lime", "garam_tomato", "zaatar", "harissa", "garlic_rosemary", "cajun", "pesto", "ginger_soy"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const tofu = c.p!.id === "tofu_firm";
    const pr = tofu ? c.add("tofu_firm", 125, { note: { en: "drained", es: "escurrido" } }) : c.add("eggs", 2.5);
    const extra = tofu ? [c.add("turmeric", 0.25), c.add("nutritional_yeast", 1)] : [];
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan.filter(([id]) => id !== "onion"), ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices.filter(([id]) => id !== "curry_powder")); const oil = c.oil(0.5); c.seasoning();
    const toast = c.add("bread", 1, { optional: true, note: { en: "toasted, to serve", es: "tostado, para acompañar" } });
    const fin = c.addLines(c.f.finish);
    stepAromatics(c, arom, oil, { en: "a nonstick pan", es: "una sartén antiadherente" });
    const vmin = Math.max(v1.ops.saute!, v2.ops.saute!);
    c.step(`Add ${E([a1, a2])} and cook for ${vmin} minutes, until tender.`, `Añade ${S([a1, a2])} y cocina ${vmin} minutos, hasta que todo esté tierno.`, [a1, a2], vmin);
    if (tofu) {
      c.step(
        `Crumble the tofu into the pan with your hands. Add ${EL([...extra, ...sp], ["2 tbsp water"])} and stir for 4 minutes, until hot and evenly golden.`,
        `Desmenuza el tofu con las manos directamente en la sartén. Añade ${SL([...extra, ...sp], ["2 cucharadas de agua"])} y remueve 4 minutos, hasta que esté caliente y con un color dorado uniforme.`,
        [pr, ...extra, ...sp], 4,
      );
    } else {
      c.step(
        `Beat the eggs with ${sp.length ? E(sp) + " and " : ""}a pinch of salt. Lower the heat, pour into the pan and stir gently with a spatula for 2–3 minutes, until just set but still soft.`,
        `Bate los huevos con ${sp.length ? S(sp) + " y " : ""}una pizca de sal. Baja el fuego, viértelos en la sartén y remueve con suavidad con una espátula 2–3 minutos, hasta que cuajen pero sigan jugosos.`,
        [pr, ...sp], 3,
      );
    }
    stepFinish(c, { en: "Season with salt and pepper and serve with toast if you like.", es: "Salpimienta y sirve con pan tostado si quieres." }, [...top, ...fin]);
    c.steps[c.steps.length - 1].uses.push("salt", "black_pepper", toast);
    c.prepMin = 8; c.cookMin = 5 + vmin + 4;
  },
  title: (c) => T(`${c.f.en} ${c.p!.id === "eggs" ? "Scrambled Eggs" : "Tofu Scramble"} with ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en}`, `${c.p!.id === "eggs" ? "Revuelto de huevo" : "Revuelto de tofu"} con ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `${c.p!.id === "eggs" ? "Soft scrambled eggs" : "A golden tofu scramble"} with ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. A savory breakfast in about fifteen minutes.`,
    es: `${c.p!.id === "eggs" ? "Un revuelto jugoso" : "Un revuelto de tofu dorado"} con ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}. Un desayuno salado en unos quince minutos.`,
  }),
};

const chickpea_omelette: Archetype = {
  id: "chickpea_omelette", family: "morning", technique: "pan-frying", meals: ["breakfast", "lunch"], target: 20, servings: 2, difficulty: "medium",
  protein: { ops: ["cold"], none: true },
  veg: { slots: [{ ops: ["saute"], pool: MORNING_VEG }, { ops: ["saute"], pool: MORNING_VEG }] },
  flavor: { family: "handheld", pool: ["smoky_paprika", "mediterranean_herb", "garam_tomato", "zaatar", "harissa", "garlic_rosemary", "chipotle_lime", "moroccan"] },
  key: (s) => `chickpea_omelette|${s.veg.map((v) => v.id).sort().join("+")}`,
  build(c) {
    const [v1, v2] = c.sel.veg;
    const fl = c.add("chickpea_flour", 50); const bp = c.add("baking_powder", 0.25); const tu = c.add("turmeric", 0.1);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan.filter(([id]) => id !== "onion"), ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const fin = c.addLines(c.f.finish);
    c.step(
      `Whisk ${E([fl, bp, tu, ...sp])} with 120 ml water per serving and a good pinch of salt until smooth. Rest for 10 minutes.`,
      `Bate ${S([fl, bp, tu, ...sp])} con 120 ml de agua por ración y una buena pizca de sal hasta que no queden grumos. Deja reposar 10 minutos.`,
      [fl, bp, tu, ...sp, "salt"], 10,
    );
    stepAromatics(c, arom, oil, { en: "a medium nonstick pan", es: "una sartén antiadherente mediana" });
    const vmin = Math.max(v1.ops.saute!, v2.ops.saute!);
    c.step(`Add ${E([a1, a2])} and cook for ${vmin} minutes. Tip onto a plate.`, `Añade ${S([a1, a2])} y cocina ${vmin} minutos. Pásalo a un plato.`, [a1, a2], vmin);
    c.step(
      `Add a little more oil to the pan. Pour in half the batter, scatter over half the vegetables and cook over medium-low heat for 4–5 minutes, until the top is almost set. Flip and cook 2 minutes more. Repeat.`,
      `Añade un poco más de aceite a la sartén. Vierte la mitad de la masa, reparte por encima la mitad de las verduras y cocina a fuego medio-bajo 4–5 minutos, hasta que la superficie casi cuaje. Dale la vuelta y cocina 2 minutos más. Repite con el resto.`,
      [oil], 14,
    );
    stepFinish(c, { en: "Season with black pepper and serve folded.", es: "Añade pimienta negra y sirve doblada." }, [...top, ...fin]);
    c.steps[c.steps.length - 1].uses.push("black_pepper");
    c.prepMin = 15; c.cookMin = 5 + vmin + 14;
  },
  title: (c) => T(`${c.f.en} Chickpea Omelet with ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en}`, `Tortilla de harina de garbanzo con ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `An egg-free omelet made from chickpea flour, filled with ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. Naturally gluten-free.`,
    es: `Una tortilla sin huevo hecha con harina de garbanzo y rellena de ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}. Sin gluten de forma natural.`,
  }),
};

const TOAST_BASES: Record<string, { line: [string, number]; en: string; es: string; howEn: string; howEs: string }> = {
  avocado: { line: ["avocado", 0.5], en: "Avocado", es: "de aguacate", howEn: "Mash the avocado with a fork and a pinch of salt.", howEs: "Machaca el aguacate con un tenedor y una pizca de sal." },
  hummus: { line: ["hummus", 50], en: "Hummus", es: "de hummus", howEn: "Stir the hummus to loosen it.", howEs: "Remueve el hummus para aligerarlo." },
  white_beans: { line: ["white_beans", 80], en: "Smashed White Bean", es: "de alubias blancas aplastadas", howEn: "Mash the white beans with a fork, a drizzle of olive oil and a pinch of salt.", howEs: "Aplasta las alubias blancas con un tenedor, un chorrito de aceite y una pizca de sal." },
  ricotta: { line: ["ricotta", 50], en: "Ricotta", es: "de requesón", howEn: "Season the ricotta with a pinch of salt and pepper.", howEs: "Sazona el requesón con una pizca de sal y pimienta." },
  cottage_cheese: { line: ["cottage_cheese", 70], en: "Cottage Cheese", es: "de queso cottage", howEn: "Season the cottage cheese with a pinch of salt and pepper.", howEs: "Sazona el queso cottage con una pizca de sal y pimienta." },
  tofu_smoked: { line: ["tofu_smoked", 60], en: "Smoked Tofu", es: "de tofu ahumado", howEn: "Slice the smoked tofu thinly.", howEs: "Corta el tofu ahumado en lonchas finas." },
};

const savory_toast: Archetype = {
  id: "savory_toast", family: "morning", technique: "assembling", meals: ["breakfast", "snack", "lunch"], target: 35, servings: 2, difficulty: "easy",
  protein: { ops: ["cold"], none: true },
  veg: { slots: [{ ops: ["raw", "saute"], pool: ["cherry_tomatoes", "tomato", "radish", "cucumber", "mushrooms", "spinach", "roasted_peppers", "beetroot", "asparagus", "zucchini", "arugula"] }, { ops: ["raw"], pool: ["arugula", "spinach", "radish", "cucumber", "cherry_tomatoes", "red_cabbage", "roasted_peppers"] }] },
  variants: Object.keys(TOAST_BASES),
  flavor: { family: "handheld", pool: ["smoky_paprika", "mediterranean_herb", "zaatar", "harissa", "chipotle_lime", "lemon_dill", "pesto", "garlic_rosemary"] },
  key: (s) => `savory_toast|${s.variant}|${s.veg.map((v) => v.id).sort().join("+")}`,
  build(c) {
    const [v1, v2] = c.sel.veg; const base = TOAST_BASES[c.sel.variant!];
    const br = c.add("bread", 1.5);
    const b = c.add(base.line[0], base.line[1], base.line[0] === "white_beans" ? { note: { en: "drained and rinsed", es: "escurrid{o} y enjuagad{o}" } } : {});
    const cooked = v1.ops.raw === undefined;
    const a1 = c.addVeg(v1, "main", cooked ? "saute" : "raw"), a2 = c.addVeg(v2, "side", "raw");
    const sp = c.addLines(c.f.spices.filter(([id]) => !["curry_powder", "cinnamon", "berbere"].includes(id)));
    const lem = c.add("lemon", 0.125, { note: { en: "juiced", es: "exprimid{o}" } });
    const oil = c.oil(0.5); c.seasoning();
    const fin = c.addLines(c.f.finish);
    if (cooked) c.step(`Cook ${E([a1])} in a little of the oil over high heat for ${v1.ops.saute} minutes, then season with salt.`, `Saltea ${S([a1])} con un poco de aceite a fuego fuerte durante ${v1.ops.saute} minutos y sala.`, [a1, oil, "salt"], v1.ops.saute);
    c.step(base.howEn, base.howEs, [b, ...(c.sel.variant === "white_beans" ? [oil, "salt"] : c.sel.variant === "avocado" ? ["salt"] : c.sel.variant === "ricotta" || c.sel.variant === "cottage_cheese" ? ["salt", "black_pepper"] : [])]);
    c.step(`Toast the bread.`, `Tuesta el pan.`, [br]);
    c.step(
      `Spread the toast with the ${base.en.toLowerCase()} base. Top with ${enList([E([a1, a2]), "a squeeze of lemon", ...sp.map((id) => shortEn(id)), "a drizzle of oil"])}.`,
      `Unta las tostadas con ${S([base.line[0]])}. Coloca encima ${SL([a1, a2], ["unas gotas de limón", ...sp.map((id) => shortEsThe(id)), "un hilo de aceite"])}.`,
      [a1, a2, lem, ...sp, oil],
    );
    stepFinish(c, { en: "Finish with a little salt and black pepper.", es: "Termina con un poco de sal y pimienta negra." }, fin);
    c.steps[c.steps.length - 1].uses.push("salt", "black_pepper");
    c.prepMin = 8; c.cookMin = cooked ? v1.ops.saute! + 3 : 3;
  },
  title: (c) => T(`${TOAST_BASES[c.sel.variant!].en} Toast with ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en}`, `Tostada ${TOAST_BASES[c.sel.variant!].es} con ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])}`),
  desc: (c) => ({
    en: `Whole-grain toast with a ${TOAST_BASES[c.sel.variant!].en.toLowerCase()} base, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. Breakfast, snack or a light lunch.`,
    es: `Tostada integral ${TOAST_BASES[c.sel.variant!].es} con ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}. Para desayunar, merendar o una comida ligera.`,
  }),
};

const breakfast_burrito: Archetype = {
  id: "breakfast_burrito", family: "morning", technique: "pan-frying", meals: ["breakfast", "lunch"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["pan"], pool: ["black_beans", "pinto_beans", "tofu_firm", "eggs", "tempeh"] },
  veg: { slots: [{ ops: ["saute"], pool: ["potato", "sweet_potato", "red_pepper", "mushrooms", "zucchini", "butternut_squash"] }, { ops: ["saute"], pool: ["spinach", "kale", "corn", "green_pepper", "red_pepper", "mushrooms"] }] },
  flavor: { family: "handheld", pool: ["chipotle_lime", "smoky_paprika", "cajun", "bbq_maple", "harissa"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const tor = c.add("flour_tortillas", 1);
    const a1 = c.add(v1.id, 100, { note: { en: "cut into [[cm:1]] cubes", es: "cortad{o} en dados de [[cm:1]]" } });
    const a2 = c.addVeg(v2, "side", "saute");
    const pr = p.id === "eggs" ? c.add("eggs", 1.5) : c.addProtein(p, 0.8);
    const salsa = c.add("salsa", 30);
    const avo = c.add("avocado", 0.25, { optional: true, note: { en: "sliced", es: "en láminas" } });
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const fin = c.addLines(c.f.finish);
    c.step(
      `Cook ${E([a1])} in a covered nonstick pan with a drizzle of the oil and 2 tbsp water for 6 minutes. Uncover and fry until golden, 5 minutes more.`,
      `Cocina ${S([a1])} en una sartén antiadherente tapada con un chorro de aceite y 2 cucharadas de agua durante 6 minutos. Destapa y fríe hasta que se dore, 5 minutos más.`,
      [a1, oil], 11,
    );
    c.step(`Add ${E([...arom, a2, ...sp])} with a pinch of salt and cook for ${Math.max(3, v2.ops.saute!)} minutes.`, `Añade ${S([...arom, a2, ...sp])} con una pizca de sal y cocina ${Math.max(3, v2.ops.saute!)} minutos.`, [...arom, a2, ...sp, "salt"], Math.max(3, v2.ops.saute!));
    if (p.id === "eggs") c.step(`Push everything to one side, pour the beaten eggs into the space and scramble gently until just set, then mix together.`, `Aparta todo a un lado, vierte los huevos batidos en el hueco y revuélvelos con suavidad hasta que cuajen; después mézclalo todo.`, [pr], 3);
    else { const pt = c.opText(p, "pan"); c.step(pt.en, pt.es, [pr], pt.min); }
    c.step(`Warm the tortillas for 20 seconds per side in a dry pan.`, `Calienta las tortillas 20 segundos por cada lado en una sartén sin aceite.`, [tor]);
    c.step(
      `Divide the filling between the tortillas, add the salsa and avocado if using${fin.length ? `, scatter over ${E(fin)}` : ""}, season with pepper, then fold in the sides and roll up.`,
      `Reparte el relleno en las tortillas, añade la salsa y el aguacate si lo usas${fin.length ? `, reparte por encima ${S(fin)}` : ""}, pon pimienta, dobla los laterales y enrolla.`,
      [...fin],
    );
    c.steps[c.steps.length - 1].uses.push(salsa, avo, "black_pepper");
    c.prepMin = 10; c.cookMin = 20;
  },
  title: (c) => T(`${c.f.en} Breakfast Burrito with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `Burrito de desayuno con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Crispy ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)} wrapped in a warm tortilla. Wrap in foil and it travels well.`,
    es: `${c.sel.veg[0].title.es.charAt(0).toUpperCase() + c.sel.veg[0].title.es.slice(1)} crujiente, ${c.sel.veg[1].title.es} y ${c.p!.title.es} envueltos en una tortilla caliente. Envuelto en papel de aluminio, se lleva bien.`,
  }),
};

const frittata: Archetype = {
  id: "frittata", family: "morning", technique: "baking", meals: ["breakfast", "lunch", "dinner"], target: 20, servings: 4, difficulty: "medium",
  protein: { ops: ["pan"], pool: ["eggs"] },
  veg: { slots: [{ ops: ["saute"], pool: ["potato", "zucchini", "mushrooms", "red_pepper", "asparagus", "leek", "broccoli", "sweet_potato", "butternut_squash", "artichoke"] }, { ops: ["saute"], pool: ["spinach", "kale", "chard", "peas", "cherry_tomatoes", "red_pepper", "corn", "zucchini"] }] },
  flavor: { family: "roast", pool: ["mediterranean_herb", "smoky_paprika", "garlic_rosemary", "zaatar", "harissa", "pesto", "lemon_dill"] },
  key: (s) => `frittata|${s.veg.map((v) => v.id).sort().join("+")}`,
  build(c) {
    const [v1, v2] = c.sel.veg;
    const eggs = c.add("eggs", 2);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    const cheese = c.add(c.f.id === "zaatar" ? "feta" : "hard_cheese", 15, { optional: true });
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const fin = c.addLines(c.f.finish);
    c.step(`Heat the oven to [[oven:180]].`, `Precalienta el horno a [[oven:180]].`, []);
    stepAromatics(c, arom, oil, { en: "a 24 cm ovenproof nonstick pan", es: "una sartén antiadherente de 24 cm apta para horno" });
    const vmin = Math.max(v1.ops.saute!, v2.ops.saute!);
    c.step(`Add ${E([a1, a2])} and cook for ${vmin} minutes, until tender. Spread evenly over the base of the pan.`, `Añade ${S([a1, a2])} y cocina ${vmin} minutos, hasta que todo esté tierno. Repártelo bien por la base de la sartén.`, [a1, a2], vmin);
    c.step(
      `Beat the eggs with ${sp.length ? E(sp) + ", " : ""}salt and pepper, and pour over the vegetables. Scatter over the cheese if using. Cook on the hob for 3 minutes until the edges set.`,
      `Bate los huevos con ${sp.length ? S(sp) + ", " : ""}sal y pimienta y viértelos sobre las verduras. Reparte el queso por encima si lo usas. Cocina en el fuego 3 minutos, hasta que cuajen los bordes.`,
      [eggs, ...sp, "salt", "black_pepper", cheese], 3,
    );
    c.step(`Transfer to the oven and bake for 12–15 minutes, until puffed and just set in the middle.`, `Pasa la sartén al horno y hornea 12–15 minutos, hasta que suba y el centro esté cuajado.`, [], 15);
    stepFinish(c, { en: "Rest for 5 minutes, then cut into wedges. Good warm or cold.", es: "Deja reposar 5 minutos y corta en porciones. Está buena caliente o fría." }, fin);
    c.prepMin = 10; c.cookMin = 5 + vmin + 18;
    c.tags.add("make_ahead");
    c.storage = { en: "Keeps 3 days in the fridge; great in a packed lunch.", es: "Se conserva 3 días en la nevera; perfecta para el táper." };
  },
  title: (c) => T(`${c.f.en} Frittata with ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en}`, `Frittata de ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `An oven-finished frittata for four, packed with ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. Leftover wedges make the next day's lunch.`,
    es: `Una frittata terminada al horno para cuatro, cargada de ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}. Lo que sobre es la comida del día siguiente.`,
  }),
};

const shakshuka: Archetype = {
  id: "shakshuka", family: "morning", technique: "simmering", meals: ["breakfast", "lunch", "dinner"], target: 15, servings: 2, difficulty: "easy",
  protein: { ops: ["pan"], pool: ["eggs"] },
  veg: { slots: [{ ops: ["saute"], pool: ["red_pepper", "green_pepper", "zucchini", "eggplant", "mushrooms", "artichoke"] }, { ops: ["simmer", "saute"], pool: ["spinach", "chard", "kale", "zucchini", "red_pepper", "green_pepper"] }] },
  flavor: { family: "simmer", pool: ["harissa", "moroccan", "smoky_paprika", "zaatar", "cajun", "chipotle_lime"] },
  key: (s) => `shakshuka|${s.veg.map((v) => v.id).sort().join("+")}`,
  build(c) {
    const [v1, v2] = c.sel.veg;
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    const tom = c.add("canned_tomatoes", 200);
    const eggs = c.add("eggs", 2);
    const bread = c.add("bread", 1, { optional: true, note: { en: "to serve", es: "para acompañar" } });
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const fin = c.addLines(c.f.finish);
    stepAromatics(c, arom, oil, { en: "a wide, lidded frying pan", es: "una sartén amplia con tapa" });
    c.step(`Add ${E([a1])} and cook for ${v1.ops.saute} minutes.`, `Añade ${S([a1])} y cocina ${v1.ops.saute} minutos.`, [a1], v1.ops.saute);
    stepSpices(c, sp);
    c.step(
      `Pour in the tomatoes, add ${E([a2])}, season with salt and pepper and simmer for 10 minutes, until thick.`,
      `Vierte el tomate, añade ${S([a2])}, salpimienta y cocina a fuego suave 10 minutos, hasta que espese.`,
      [tom, a2, "salt", "black_pepper"], 10,
    );
    const pt = c.opText(c.p!, "pan");
    c.step(pt.en, pt.es, [eggs], pt.min);
    stepFinish(c, { en: "Serve from the pan, with bread for dipping if you like.", es: "Sirve en la misma sartén, con pan para mojar si quieres." }, fin);
    c.steps[c.steps.length - 1].uses.push(bread);
    c.prepMin = 10; c.cookMin = 5 + v1.ops.saute! + 10 + pt.min;
  },
  title: (c) => T(`${c.f.en} Shakshuka with ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en}`, `Shakshuka con ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Eggs gently cooked in a ${c.f.descEn} tomato sauce with ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. One pan, any time of day.`,
    es: `Huevos cuajados en una salsa de tomate con ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}. Una sola sartén, a cualquier hora.`,
  }),
};

const savory_porridge: Archetype = {
  id: "savory_porridge", family: "morning", technique: "simmering", meals: ["breakfast", "lunch"], target: 16, servings: 2, difficulty: "easy",
  protein: { ops: ["pan", "cold"], pool: ["eggs", "tofu_smoked", "edamame", "chickpeas", "tempeh"] },
  veg: { slots: [{ ops: ["saute"], pool: ["mushrooms", "spinach", "kale", "bok_choy", "chard", "leek", "zucchini", "cherry_tomatoes"] }] },
  flavor: { family: "soup", pool: ["miso_sesame", "ginger_soy", "smoky_paprika", "garam_tomato"] },
  key: (s) => `savory_porridge|${s.protein!.id}|${s.veg[0].id}`,
  build(c) {
    const [v1] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!;
    const oats = c.add("oats", 45); const stock = c.add("veg_stock", 250);
    const a1 = c.addVeg(v1, "main", "saute");
    c.addProtein(p, 0.8);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const sauce = c.addLines(c.f.sauce.filter(([id]) => ["soy_sauce", "miso"].includes(id)));
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    c.step(
      `Simmer the oats in the broth with 100 ml water per serving for 6 minutes, stirring, until creamy.${sauce.length ? ` Stir in ${E(sauce)}.` : ""}`,
      `Cuece la avena en el caldo con 100 ml de agua por ración durante 6 minutos, removiendo, hasta que esté cremosa.${sauce.length ? ` Incorpora ${S(sauce)}.` : ""}`,
      [oats, stock, ...sauce], 6,
    );
    stepAromatics(c, arom, oil);
    c.step(`Add ${E([a1, ...sp])} and cook for ${v1.ops.saute} minutes. Season with salt and pepper.`, `Añade ${S([a1, ...sp])} y cocina ${v1.ops.saute} minutos. Salpimienta.`, [a1, ...sp, "salt", "black_pepper"], v1.ops.saute);
    const pt = c.opText(p, op);
    c.step(op === "pan" ? `Push the vegetables aside. ${pt.en}` : pt.en, op === "pan" ? `Aparta las verduras a un lado. ${pt.es}` : pt.es, [p.id], pt.min || undefined);
    stepFinish(c, { en: `Spoon the oats into bowls and top with the vegetables and ${shortEn(p.id)}.`, es: `Reparte la avena en cuencos y cubre con las verduras y ${shortEsThe(p.id)}.` }, [...top, ...fin], g);
    c.prepMin = 8; c.cookMin = 6 + v1.ops.saute! + (pt.min ?? 0);
  },
  title: (c) => T(`${c.f.en} Savory Oats with ${c.sel.veg[0].title.en} & ${c.p!.title.en}`, `Avena salada con ${esList([c.sel.veg[0].title.es, c.p!.title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Oats cooked in broth like a quick risotto, topped with ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.p!.id)}. A warm, savory start to the day.`,
    es: `Avena cocida en caldo como un risotto rápido, con ${c.sel.veg[0].title.es} y ${c.p!.title.es} por encima. Un desayuno salado y calentito.`,
  }),
};

// ─── Savory snacks ─────────────────────────────────────────────────────────

const dip_plate: Archetype = {
  id: "dip_plate", family: "snack", technique: "blending", meals: ["snack", "lunch"], target: 40, servings: 4, difficulty: "easy",
  protein: { ops: ["mash"], pool: ["chickpeas", "white_beans", "butter_beans", "black_beans", "kidney_beans", "brown_lentils"] },
  veg: { slots: [{ ops: ["raw"], pool: ["carrot", "cucumber", "red_pepper", "radish", "fennel", "cherry_tomatoes", "green_pepper"] }, { ops: ["raw"], pool: ["carrot", "cucumber", "red_pepper", "radish", "fennel", "cherry_tomatoes", "romaine"] }] },
  flavor: { family: "salad", pool: ["lemon_tahini", "smoky_paprika", "harissa", "zaatar", "chipotle_lime", "mediterranean_herb", "romesco", "pesto", "moroccan", "garam_tomato", "lemon_dill"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    c.addProtein(p);
    const dips = c.addLines(c.f.dressing.filter(([id]) => !["coconut_yogurt", "soy_yogurt"].includes(id)));
    const ar = splitAromatics(c.f.aromatics);
    const g1 = c.addLines(ar.pan.filter(([id]) => id === "garlic"), { mode: "raw" });
    const sp = c.addLines(c.f.spices); c.seasoning();
    const a1 = c.add(v1.id, 60, { note: { en: "cut into sticks", es: "cortad{o} en bastones" } });
    const a2 = c.add(v2.id, 50, { note: v2.id === "romaine" ? { en: "leaves separated", es: "con las hojas separadas" } : v2.id === "cherry_tomatoes" ? { en: "left whole", es: "enter{o}" } : { en: "cut into sticks", es: "cortad{o} en bastones" } });
    const pita = c.add("pita", 0.5, { optional: true, note: { en: "cut into wedges and toasted", es: "en triángulos y tostado" } });
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    c.step(
      `Put ${E([p.id, ...dips, ...g1, ...sp])} in a food processor with a good pinch of salt and 3 tbsp cold water.`,
      `Pon en el robot de cocina ${S([p.id, ...dips, ...g1, ...sp])} con una buena pizca de sal y 3 cucharadas de agua fría.`,
      [p.id, ...dips, ...g1, ...sp, "salt"],
    );
    c.step(
      `Blend for 2–3 minutes, scraping down the sides, until very smooth. Add water a spoonful at a time if it's too thick, then season with pepper.`,
      `Tritura 2–3 minutos, rebañando las paredes, hasta que quede muy fino. Si está muy espeso, añade agua a cucharadas; termina con pimienta.`,
      ["black_pepper"],
    );
    stepFinish(c, { en: `Spoon into a bowl, swirl the top and serve with ${E([a1, a2])} for dipping, plus toasted pita if you like.`, es: `Pásalo a un cuenco, haz unas ondas con la cuchara y sírvelo con ${S([a1, a2])} para mojar y, si quieres, pan de pita tostado.` }, fin, g);
    c.steps[c.steps.length - 1].uses.push(a1, a2, pita);
    c.prepMin = 15; c.cookMin = 0;
    c.tags.add("no_cook"); c.tags.add("make_ahead");
    c.storage = { en: "The dip keeps 4 days in the fridge.", es: "La crema se conserva 4 días en la nevera." };
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} Dip with ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en}`, `Crema de ${c.p!.title.es} para untar ${c.f.es}, con ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])}`),
  desc: (c) => ({
    en: `A smooth ${shortEn(c.p!.id)} dip with ${c.f.descEn} flavors, served with crunchy ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. Makes enough for four snacks.`,
    es: `Una crema suave de ${c.p!.title.es} con ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es} crujientes para mojar. Da para cuatro meriendas.`,
  }),
};

const crunch: Archetype = {
  id: "crunch", family: "snack", technique: "roasting", meals: ["snack"], target: 15, servings: 4, difficulty: "easy",
  protein: { ops: ["roast"], pool: ["chickpeas", "butter_beans"] },
  veg: { slots: [] },
  variants: ["almonds", "pumpkin_seeds", "sunflower_seeds", "cashews", "peanuts", "walnuts", "hazelnuts"],
  flavor: { family: "roast", pool: ["smoky_paprika", "moroccan", "coconut_curry", "garam_tomato", "chipotle_lime", "zaatar", "bbq_maple", "cajun", "berbere", "garlic_rosemary", "mediterranean_herb"] },
  key: (s) => `crunch|${s.protein!.id}|${s.variant}`,
  build(c) {
    const p = c.p!;
    c.addProtein(p, 0.6);
    const nut = c.add(c.sel.variant!, 15);
    const sp = c.addLines(c.f.spices.length ? c.f.spices : [["sweet_paprika", 0.25] as Line]);
    const swt = c.f.sauce.some(([id]) => id === "maple_syrup") ? [c.add("maple_syrup", 0.25)] : [];
    const oil = c.oil(0.5); c.seasoning();
    const op = c.opText(p, "roast");
    c.step(`Heat the oven to [[oven:200]] and line a tray with parchment.`, `Precalienta el horno a [[oven:200]] y forra una bandeja con papel de horno.`, []);
    c.step(`${op.en} Toss with half the oil and a pinch of salt and roast for 20 minutes.`, `${op.es} Mézcla${shortEsThe(p.id).startsWith("las ") ? "las" : shortEsThe(p.id).startsWith("la ") ? "la" : shortEsThe(p.id).startsWith("los ") ? "los" : "lo"} con la mitad del aceite y una pizca de sal y hornea 20 minutos.`, [p.id, oil, "salt"], 20);
    c.step(
      `Add ${E([nut])} to the tray with the rest of the oil and ${E([...sp, ...swt])}. Toss and roast for 8–10 minutes more, until everything is crisp and fragrant.`,
      `Añade ${S([nut])} a la bandeja con ${esList(["el resto del aceite", ...[...sp, ...swt].map((id) => shortEsThe(id))])}. Mezcla y hornea 8–10 minutos más, hasta que todo esté crujiente y huela bien.`,
      [nut, ...sp, ...swt], 10,
    );
    c.step(`Season with pepper and let cool completely on the tray; it crisps further as it cools.`, `Añade pimienta y deja enfriar del todo en la bandeja; se vuelve más crujiente al enfriarse.`, ["black_pepper"]);
    c.prepMin = 5; c.cookMin = 30;
    c.tags.add("make_ahead"); c.tags.add("batch");
    c.storage = { en: "Best on the day; keeps 3 days in an open jar (a closed jar softens it).", es: "Mejor el mismo día; aguanta 3 días en un tarro sin cerrar (cerrado se ablanda)." };
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} & ${shortEn(c.sel.variant!).replace(/s$/, "")} Crunch`, `Picoteo crujiente de ${c.p!.title.es} y ${shortEsThe(c.sel.variant!).replace(/^(el|la|los|las) /, "")} ${c.f.es}`),
  desc: (c) => ({
    en: `Oven-crisped ${shortEn(c.p!.id)} and ${shortEn(c.sel.variant!)} with ${c.f.descEn} seasoning. A savory snack for the week.`,
    es: `${c.p!.title.es.charAt(0).toUpperCase() + c.p!.title.es.slice(1)} y ${shortEsThe(c.sel.variant!).replace(/^(el|la|los|las) /, "")} crujientes al horno con especias. Un picoteo salado para la semana.`,
  }),
};

export const MORNING_ARCHETYPES: Archetype[] = [
  overnight_oats, porridge, chia_pudding, smoothie, pancakes, baked_oats, yogurt_bowl, granola, muffins, fruit_toast, energy_bites,
  scramble, chickpea_omelette, savory_toast, breakfast_burrito, frittata, shakshuka, savory_porridge, dip_plate, crunch,
];
void stepDressing; void A;
