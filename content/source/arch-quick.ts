/**
 * Quick vegan dinners: every recipe here is plant-only and on the table in 20 minutes or
 * less (prep + cook). Aromatics are garlic and ginger only (no 5-minute onion base), and
 * each build checks its own total time so a slow combination is never published.
 */
import type { Ctx } from "./builder";
import type { Protein } from "./components";
import { femEs, shortEsPlural } from "./lang";
import {
  type Archetype, T, E, S, EL, SL, splitAromatics, stepAromatics, stepSpices, stepDressing, stepFinish, shortEn, shortEsThe, esList, enList,
} from "./arch-types";

const LEGUMES = ["chickpeas", "black_beans", "white_beans", "kidney_beans", "pinto_beans", "butter_beans", "brown_lentils"];

function quick(c: Ctx, prep: number, cook: number) {
  c.prepMin = prep;
  c.cookMin = cook;
  if (prep + cook > 20) throw new Error(`too slow for a quick dinner (${prep + cook} min)`);
  c.tags.add("weeknight");
}

/** Garlic (and ginger) only, so the base takes 1 minute instead of 5. */
function quickAromatics(c: Ctx) {
  const ar = splitAromatics(c.f.aromatics);
  const garlic = c.addLines(ar.pan.filter(([id]) => id === "garlic" || id === "rosemary"));
  const gin = c.addLines(ar.ginger);
  const top = c.addLines(ar.top);
  return { arom: [...garlic, ...gin], top };
}

/** Title form when the protein is not crisped ("Tofu", not "Crispy Tofu"). */
const pTitle = (p: Protein) => (p.id === "tofu_firm" ? { en: "Tofu", es: "tofu" } : p.title);

const tenderEs = (id: string) => (shortEsPlural(id) ? "se ablanden y tomen color" : "se ablande y tome color");

// ─── 1. Bean & greens skillet ──────────────────────────────────────────────
const bean_skillet: Archetype = {
  id: "bean_skillet", family: "simmer", technique: "sauteing", meals: ["dinner", "lunch"], target: 22, servings: 2, difficulty: "easy",
  protein: { ops: ["pan"], pool: LEGUMES },
  veg: {
    slots: [
      { ops: ["saute"], pool: ["red_pepper", "green_pepper", "zucchini", "cherry_tomatoes", "mushrooms", "corn", "asparagus", "artichoke", "green_beans", "roasted_peppers"] },
      { ops: ["saute"], pool: ["spinach", "kale", "chard"] },
    ],
  },
  flavor: { family: "simmer", pool: ["smoky_paprika", "mediterranean_herb", "moroccan", "harissa", "cajun", "chipotle_lime", "garlic_rosemary", "garam_tomato", "berbere"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const { arom, top } = quickAromatics(c);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const tomato = c.f.sauce.find(([id]) => id === "canned_tomatoes" || id === "passata");
    const liquid = tomato ? c.add(tomato[0], 60) : c.add("veg_stock", 60);
    const bread = c.add("bread", 1, { optional: true, note: { en: "toasted, to serve", es: "tostado, para acompañar" } });
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a large frying pan", es: "una sartén grande" });
    c.step(
      `Add ${E([a1])} and cook over medium-high heat for ${v1.ops.saute} minutes, stirring now and then, until tender and lightly browned.`,
      `Añade ${S([a1])} y cocina a fuego medio-alto ${v1.ops.saute} minutos, removiendo de vez en cuando, hasta que ${tenderEs(a1)}.`,
      [a1], v1.ops.saute,
    );
    stepSpices(c, sp);
    c.step(
      `Add ${E([p.id])} and toss for 3 minutes, until hot and lightly crisp at the edges.`,
      `Añade ${S([p.id])} y saltea 3 minutos, hasta que todo esté caliente y algo dorado por los bordes.`,
      [p.id], 3,
    );
    c.step(
      `Pour in ${E([liquid])}, add ${E([a2])} and cook for 2–3 minutes, until the greens wilt and everything is coated. Season with salt and pepper.`,
      `Vierte ${S([liquid])}, añade ${S([a2])} y cocina 2–3 minutos, hasta que las hojas se ablanden y todo quede bien envuelto. Salpimienta.`,
      [liquid, a2, "salt", "black_pepper"], 3,
    );
    stepFinish(c, { en: "Serve straight from the pan, with toast for mopping up if you like.", es: "Sirve en la misma sartén y, si quieres, con pan tostado para mojar." }, [...top, ...fin], g);
    c.steps[c.steps.length - 1].uses.push(bread);
    quick(c, 5, (arom.length ? 1 : 0) + v1.ops.saute! + (sp.length ? 1 : 0) + 3 + 3);
  },
  title: (c) => T(
    `${c.f.en} ${c.p!.title.en} Skillet with ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en}`,
    `Sartén de ${c.p!.title.es} con ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])} ${c.f.es}`,
  ),
  desc: (c) => ({
    en: `A 20-minute pan of ${shortEn(c.p!.id)} with ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}, saucy enough to mop up with toast.`,
    es: `Una sartén de ${c.p!.title.es} con ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es} lista en 20 minutos, con salsa de sobra para mojar pan tostado.`,
  }),
};

// ─── 2. Noodle soup ────────────────────────────────────────────────────────
const quick_noodle_soup: Archetype = {
  id: "quick_noodle_soup", family: "soup", technique: "simmering", meals: ["dinner", "lunch"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["simmer", "cold"], pool: ["edamame", "tempeh", "tofu_smoked"] },
  veg: {
    slots: [
      { ops: ["simmer", "steam"], pool: ["broccoli", "corn", "peas", "green_beans", "bok_choy", "mushrooms", "carrot"] },
      { ops: ["simmer", "saute"], pool: ["spinach", "kale", "chard", "bok_choy", "cabbage"] },
    ],
  },
  grain: { pool: ["rice_noodles", "soba"] },
  flavor: { family: "soup", pool: ["ginger_soy", "miso_sesame", "thai_lime", "coconut_curry", "peanut_lime"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const gr = c.sel.grain!;
    const gi = c.addGrain(gr);
    const a1 = c.add(v1.id, v1.id === "mushrooms" ? 80 : v1.id === "carrot" ? 60 : v1.qty * 0.8, {
      note: v1.id === "carrot" ? { en: "cut into thin matchsticks", es: "cortad{o} en bastoncitos finos" } : v1.cut,
    });
    const a2 = c.addVeg(v2, "side", "simmer");
    c.addProtein(p, 0.9);
    const { arom, top } = quickAromatics(c);
    const gin = arom.includes("ginger") ? [] : c.addLines([["ginger", 5]]);
    const sp = c.addLines(c.f.spices);
    const stock = c.add("veg_stock", 450);
    const sauce = c.addLines(c.f.sauce.filter(([id]) => !["canned_tomatoes", "veg_stock"].includes(id)));
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    const simmerMin = Math.min(6, Math.max(3, v1.ops.simmer ?? v1.ops.steam ?? 4));
    c.step(
      `Put ${EL([stock, ...arom, ...gin, ...sp], ["150 ml water per serving"])} in a large pot. Bring to a simmer and cook for 3 minutes so the broth takes on the flavor.`,
      `Pon ${SL([stock, ...arom, ...gin, ...sp], ["150 ml de agua por ración"])} en una olla grande. Lleva a ebullición suave y cuece 3 minutos para que el caldo tome sabor.`,
      [stock, ...arom, ...gin, ...sp], 3,
    );
    c.step(c.grainText(gr).en, c.grainText(gr).es, [gi], gr.min);
    c.step(
      `Add ${E([a1, p.id])} to the broth and simmer for ${simmerMin} minutes. Add ${E([a2])} for the last 2 minutes.`,
      `Añade ${S([a1, p.id])} al caldo y cuece a fuego suave ${simmerMin} minutos. Incorpora ${S([a2])} en los últimos 2 minutos.`,
      [a1, p.id, a2], simmerMin,
    );
    if (sauce.length) {
      c.step(
        `Take the pot off the heat and stir in ${E(sauce)} until dissolved. Taste: the stock and sauce should season it.`,
        `Retira la olla del fuego e incorpora ${S(sauce)}, removiendo hasta que se disuelva. Prueba: el caldo y la salsa ya le dan el punto de sal.`,
        sauce,
      );
    }
    stepFinish(
      c,
      { en: `Divide the noodles between deep bowls and ladle over the hot broth with the vegetables and ${shortEn(p.id)}.`, es: `Reparte los fideos en cuencos hondos y vierte encima el caldo caliente con las verduras y ${shortEsThe(p.id)}.` },
      [...top, ...fin], g,
    );
    c.steps[c.steps.length - 1].uses.push(gi, p.id);
    quick(c, 5, 5 + simmerMin + 1);
  },
  title: (c) => {
    const soba = c.sel.grain!.id === "soba"; const pt = pTitle(c.p!);
    return T(`${c.f.en} ${soba ? "Soba" : "Rice Noodle"} Soup with ${pt.en} & ${c.sel.veg[0].title.en}`, `Sopa de ${soba ? "soba" : "fideos de arroz"} con ${esList([pt.es, c.sel.veg[0].title.es])} ${c.f.es}`);
  },
  desc: (c) => {
    const soba = c.sel.grain!.id === "soba";
    return {
      en: `${soba ? "Soba" : "Rice noodles"} in a ${c.f.descEn} broth with ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. A warming bowl in 20 minutes.`,
      es: `${soba ? "Soba" : "Fideos de arroz"} en un caldo ${c.f.descEs}, con ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}. Un cuenco reconfortante en 20 minutos.`,
    };
  },
};

// ─── 3. Crispy bean quesadillas (no cheese) ────────────────────────────────
const quesadillas: Archetype = {
  id: "quesadillas", family: "handheld", technique: "pan_frying", meals: ["dinner", "lunch"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["mash"], pool: ["black_beans", "pinto_beans", "kidney_beans", "white_beans", "chickpeas", "brown_lentils"] },
  veg: {
    slots: [
      { ops: ["saute"], pool: ["corn", "spinach", "zucchini", "cherry_tomatoes", "roasted_peppers", "peas", "kale", "asparagus", "artichoke"] },
      { ops: ["raw"], pool: ["romaine", "cabbage", "red_cabbage", "cucumber", "radish", "carrot", "tomato"] },
    ],
  },
  variants: ["flour", "corn"],
  flavor: { family: "handheld", pool: ["chipotle_lime", "cajun", "smoky_paprika", "bbq_maple", "harissa", "moroccan", "garam_tomato", "mediterranean_herb"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const corn = c.sel.variant === "corn";
    const tor = c.add(corn ? "corn_tortillas" : "flour_tortillas", corn ? 4 : 2);
    c.addProtein(p, 0.9);
    const a1 = c.addVeg(v1, "main", "saute");
    const a2 = c.addVeg(v2, "side", "raw");
    const ny = c.add("nutritional_yeast", 1);
    const { arom, top } = quickAromatics(c);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a large nonstick pan", es: "una sartén antiadherente grande" });
    c.step(
      `Add ${E([a1])} and cook for ${v1.ops.saute} minutes, until tender.${sp.length ? ` Stir in ${E(sp)} for the last minute.` : ""}`,
      `Añade ${S([a1])} y cocina ${v1.ops.saute} minutos, hasta que todo esté tierno.${sp.length ? ` Incorpora ${S(sp)} en el último minuto.` : ""}`,
      [a1, ...sp], v1.ops.saute,
    );
    c.step(
      `Tip into a bowl with ${EL([p.id, ny], ["a pinch of salt"])} and mash with a fork, leaving some texture.`,
      `Pásalo a un cuenco con ${SL([p.id, ny], ["una pizca de sal"])} y aplástalo con un tenedor, dejando algo de textura.`,
      [p.id, ny, "salt"],
    );
    c.step(
      corn
        ? `Spread the filling over half the tortillas and top with the rest. Wipe out the pan, brush with a little oil and cook the quesadillas two at a time over medium heat for 2 minutes per side, pressing down, until crisp.`
        : `Spread the filling over half of each tortilla and fold over. Wipe out the pan, brush with a little oil and cook the quesadillas two at a time over medium heat for 2 minutes per side, pressing down, until crisp and golden.`,
      corn
        ? `Reparte el relleno sobre la mitad de las tortillas y tápalas con las demás. Limpia la sartén, úntala con un poco de aceite y cocina las quesadillas de dos en dos a fuego medio 2 minutos por cada lado, presionando, hasta que estén crujientes.`
        : `Extiende el relleno sobre media tortilla y dóblala por la mitad. Limpia la sartén, úntala con un poco de aceite y cocina las quesadillas de dos en dos a fuego medio 2 minutos por cada lado, presionando, hasta que estén crujientes y doradas.`,
      [tor, oil], 8,
    );
    stepDressing(c, dr);
    stepFinish(c, { en: `Cut into wedges and serve with ${E([a2])} and the sauce for dipping.`, es: `Corta en triángulos y sirve con ${S([a2])} y la salsa para mojar.` }, [...top, ...fin], g);
    c.steps[c.steps.length - 1].uses.push(a2, "black_pepper");
    c.steps[c.steps.length - 1].en += " Season with pepper.";
    c.steps[c.steps.length - 1].es += " Añade pimienta al gusto.";
    quick(c, 5, (arom.length ? 1 : 0) + v1.ops.saute! + 8);
  },
  title: (c) => T(
    `${c.f.en} ${c.p!.title.en} Quesadillas with ${c.sel.veg[0].title.en}${c.sel.variant === "corn" ? " on Corn Tortillas" : ""}`,
    `Quesadillas de ${c.p!.title.es} y ${c.sel.veg[0].title.es}${c.sel.variant === "corn" ? " en tortilla de maíz" : ""} ${c.f.es}`,
  ),
  desc: (c) => ({
    en: `Crisp, cheese-free quesadillas filled with smashed ${shortEn(c.p!.id)} and ${shortEn(c.sel.veg[0].id)}, with ${shortEn(c.sel.veg[1].id)} on the side and a sauce for dipping.`,
    es: `Quesadillas crujientes y sin queso, rellenas de un puré rústico de ${c.p!.title.es} y ${c.sel.veg[0].title.es}, con ${c.sel.veg[1].title.es} al lado y una salsa para mojar.`,
  }),
};

// ─── 4. One-pan couscous ───────────────────────────────────────────────────
const couscous_skillet: Archetype = {
  id: "couscous_skillet", family: "bowl", technique: "sauteing", meals: ["dinner", "lunch"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["pan"], pool: [...LEGUMES, "tofu_smoked"] },
  veg: {
    slots: [
      { ops: ["saute"], pool: ["zucchini", "cherry_tomatoes", "corn", "peas", "asparagus", "artichoke", "roasted_peppers", "broccoli"] },
      { ops: ["saute", "raw"], pool: ["spinach", "kale", "arugula", "chard"] },
    ],
  },
  flavor: { family: "bowl", pool: ["moroccan", "harissa", "mediterranean_herb", "smoky_paprika", "garam_tomato", "lemon_tahini", "chipotle_lime", "cajun"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const cous = c.add("couscous", 70);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const { arom, top } = quickAromatics(c);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const stock = c.add("veg_stock", 110);
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a wide pan with a lid", es: "una sartén ancha con tapa" });
    c.step(
      `Add ${E([a1])} and cook over medium-high heat for ${v1.ops.saute} minutes, until just tender.`,
      `Añade ${S([a1])} y cocina a fuego medio-alto ${v1.ops.saute} minutos, hasta que ${tenderEs(a1)}.`,
      [a1], v1.ops.saute,
    );
    c.step(
      `Stir in ${E([...sp, p.id])} and cook for 2 minutes.`,
      `Incorpora ${S([...sp, p.id])} y rehoga 2 minutos.`,
      [...sp, p.id], 2,
    );
    c.step(
      `Pour in ${E([stock])} with a pinch of salt and bring to the boil. Stir in ${E([cous])}, cover, turn off the heat and leave for 5 minutes.`,
      `Vierte ${S([stock])} con una pizca de sal y lleva a ebullición. Incorpora ${S([cous])}, tapa, apaga el fuego y deja reposar 5 minutos.`,
      [stock, cous, "salt"], 5,
    );
    c.step(
      `Fluff the couscous with a fork and fold in ${E([a2])} so it wilts in the heat. Season with pepper.`,
      `Suelta el cuscús con un tenedor e incorpora ${S([a2])} para que se ablande con el calor. Añade pimienta.`,
      [cous, a2, "black_pepper"],
    );
    stepDressing(c, dr);
    stepFinish(c, { en: "Serve with the dressing spooned over.", es: "Sirve con el aliño por encima." }, [...top, ...fin], g);
    quick(c, 5, (arom.length ? 1 : 0) + v1.ops.saute! + 2 + 6);
  },
  title: (c) => T(
    `One-Pan ${c.f.en} Couscous with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`,
    `Cuscús en sartén con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`,
  ),
  desc: (c) => ({
    en: `Couscous cooked right in the pan with ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. On the table in 20 minutes.`,
    es: `Cuscús hecho en la misma sartén con ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}. En la mesa en 20 minutos.`,
  }),
};

// ─── 5. Stir-fried noodles ─────────────────────────────────────────────────
const quick_noodles: Archetype = {
  id: "quick_noodles", family: "stirfry", technique: "stir_frying", meals: ["dinner", "lunch"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["pan"], pool: ["tofu_smoked", "tempeh", "edamame"] },
  veg: {
    slots: [
      { ops: ["saute"], pool: ["bok_choy", "broccoli", "red_pepper", "peas", "corn", "zucchini", "mushrooms", "green_beans", "cabbage", "asparagus", "carrot"] },
      { ops: ["saute"], pool: ["spinach", "kale", "bok_choy", "red_cabbage"] },
    ],
  },
  grain: { pool: ["rice_noodles", "soba"] },
  flavor: { family: "stirfry", pool: ["ginger_soy", "miso_sesame", "gochujang", "peanut_lime", "thai_lime"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const gr = c.sel.grain!;
    const gi = c.addGrain(gr);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const { arom, top } = quickAromatics(c);
    const oil = c.oil(0.75); c.seasoning();
    const sauce = c.addLines(c.f.sauce);
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    const pt = c.opText(p, "pan");
    const vmin = Math.max(v1.ops.saute!, v2.ops.saute!);
    c.step(c.grainText(gr).en, c.grainText(gr).es, [gi], gr.min);
    c.step(`Whisk ${E(sauce)} with 3 tbsp water in a small bowl.`, `Bate ${S(sauce)} con 3 cucharadas de agua en un cuenco pequeño.`, sauce);
    c.step(`Heat a drizzle of the oil in a wok or large frying pan over high heat. ${pt.en} Transfer to a plate.`, `Calienta un chorro de aceite en un wok o una sartén grande a fuego fuerte. ${pt.es} Pásalo a un plato.`, [oil, p.id], pt.min);
    c.step(
      `Add a little more oil and stir-fry ${E([a1, a2])} for ${vmin} minutes, until crisp-tender.`,
      `Añade un poco más de aceite y saltea ${S([a1, a2])} ${vmin} minutos, hasta que todo esté tierno pero crujiente.`,
      [a1, a2], vmin,
    );
    c.step(
      `Add ${E(arom)} and stir for 30 seconds. Add the noodles, the ${shortEn(p.id)} and the sauce and toss for 1–2 minutes, until hot and glossy. Season with salt and pepper.`,
      `Añade ${S(arom)} y saltea 30 segundos. Incorpora los fideos, ${shortEsThe(p.id)} y la salsa y mezcla 1–2 minutos, hasta que todo brille y esté caliente. Salpimienta.`,
      [...arom, gi, p.id, "salt", "black_pepper"], 2,
    );
    stepFinish(c, { en: "Serve straight away.", es: "Sirve al momento." }, [...top, ...fin], g);
    quick(c, 5, pt.min + vmin + 2);
  },
  title: (c) => {
    const soba = c.sel.grain!.id === "soba";
    return T(`${c.f.en} ${soba ? "Soba" : "Rice Noodles"} with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `${soba ? "Fideos soba" : "Fideos de arroz"} salteados con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`);
  },
  desc: (c) => {
    const soba = c.sel.grain!.id === "soba";
    return {
      en: `Stir-fried ${soba ? "soba" : "rice noodles"} with ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)} in a ${c.f.descEn} sauce. Faster than takeout.`,
      es: `${soba ? "Fideos soba" : "Fideos de arroz"} salteados con ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es} en una salsa ${femEs(c.f.descEs)}. Más rápido que pedir a domicilio.`.replace("salsa con salsa", "salsa"),
    };
  },
};

// ─── 6. Warm spiced pitas ──────────────────────────────────────────────────
const RAW_FILL = ["cucumber", "cherry_tomatoes", "tomato", "romaine", "red_cabbage", "cabbage", "radish", "carrot", "arugula"];
const bean_pitas: Archetype = {
  id: "bean_pitas", family: "handheld", technique: "sauteing", meals: ["dinner", "lunch"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["pan"], pool: [...LEGUMES, "tempeh", "tofu_smoked"] },
  veg: { slots: [{ ops: ["raw"], pool: RAW_FILL }, { ops: ["raw"], pool: RAW_FILL }] },
  flavor: { family: "handheld", pool: ["moroccan", "harissa", "garam_tomato", "smoky_paprika", "lemon_tahini", "chipotle_lime", "mediterranean_herb", "bbq_maple", "cajun", "gochujang"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const pita = c.add("pita", 1.5);
    c.addProtein(p);
    const a1 = c.addVeg(v1, "main", "raw"), a2 = c.addVeg(v2, "side", "raw");
    const { arom, top } = quickAromatics(c);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a frying pan", es: "una sartén" });
    c.step(
      `Add ${E([p.id, ...sp])} with a splash of water and cook over medium-high heat for 5 minutes, stirring and breaking some of it up with the spoon, until hot and well coated. Season with salt and pepper.`,
      `Añade ${S([p.id, ...sp])} con un chorrito de agua y cocina a fuego medio-alto 5 minutos, removiendo y rompiendo una parte con la cuchara, hasta que todo esté caliente y bien impregnado. Salpimienta.`,
      [p.id, ...sp, "salt", "black_pepper"], 5,
    );
    stepDressing(c, dr);
    c.step(`Warm the pitas in a dry pan or toaster for 1 minute, then split them open.`, `Calienta los panes de pita 1 minuto en una sartén sin aceite o en la tostadora y ábrelos.`, [pita], 1);
    stepFinish(
      c,
      { en: `Fill the pitas with ${enList(["the warm filling", E([a1]), E([a2])])}, then spoon in the sauce.`, es: `Rellena los panes de pita con ${esList(["el relleno caliente", S([a1]), S([a2])])} y añade la salsa.` },
      [...top, ...fin], g,
    );
    c.steps[c.steps.length - 1].uses.push(pita, a1, a2);
    quick(c, 8, (arom.length ? 1 : 0) + 5 + 1);
  },
  title: (c) => T(
    `${c.f.en} ${pTitle(c.p!).en} Pitas with ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en}`,
    `Pitas de ${pTitle(c.p!).es} con ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])} ${c.f.es}`,
  ),
  desc: (c) => ({
    en: `Warm, spiced ${shortEn(c.p!.id)} tucked into pitas with crunchy ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. A 15-minute dinner that also packs well.`,
    es: `Pan de pita relleno de ${c.p!.title.es} con especias, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}. Una cena de 15 minutos que también sirve para llevar.`,
  }),
};

export const QUICK_ARCHETYPES: Archetype[] = [bean_skillet, quick_noodle_soup, quesadillas, couscous_skillet, quick_noodles, bean_pitas];
