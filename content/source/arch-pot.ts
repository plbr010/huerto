/** Simmered dishes: curries, stews, chili, soups, dal. Most are batch-friendly. */
import type { Ctx } from "./builder";
import type { Line } from "./flavors";
import { saborEs } from "./lang";
import { ing } from "./ingredients";
import { type Archetype, T, E, S, EL, SL, A, splitAromatics, stepAromatics, stepSpices, stepFinish, shortEn, shortEsThe, esList } from "./arch-types";

const DRY = new Set(["red_lentils", "green_lentils_dry", "yellow_split_peas"]);
const BATCH_STORAGE = {
  en: "Keeps 4 days in the fridge and up to 3 months in the freezer. It tastes even better the next day.",
  es: "Se conserva 4 días en la nevera y hasta 3 meses en el congelador. Al día siguiente está aún más rico.",
};

/** Shared simmer body for curry/stew/chili/dal. */
function simmerPot(c: Ctx, opts: { vegIds: string[]; vegMin: number; liquids: string[]; extraWater: number; lead?: string }) {
  const p = c.p!;
  const pt = c.opText(p, "simmer");
  const dry = DRY.has(p.id);
  const water = opts.extraWater + (dry ? 150 * c.servings : 0);
  const liquidEn = water ? EL(opts.liquids, [`${water} ml water`]) : E(opts.liquids);
  const liquidEs = water ? SL(opts.liquids, [`${water} ml de agua`]) : S(opts.liquids);
  if (dry) {
    c.step(
      `${pt.en} Stir in ${liquidEn}${opts.vegIds.length ? `, add ${E(opts.vegIds)}` : ""} and bring to the boil.`,
      `${pt.es} Incorpora ${liquidEs}${opts.vegIds.length ? `, añade ${S(opts.vegIds)}` : ""} y lleva a ebullición.`,
      [p.id, ...opts.liquids, ...opts.vegIds],
    );
    const t = Math.max(pt.min, opts.vegMin);
    c.step(
      `Lower the heat, partly cover and simmer for ${t} minutes, stirring now and then, until thick and tender. Add a splash of water if it catches.`,
      `Baja el fuego, tapa parcialmente y cuece ${t} minutos, removiendo de vez en cuando, hasta que espese y todo esté tierno. Si se pega, añade un chorrito de agua.`,
      [], t,
    );
    return t;
  }
  c.step(
    `Add ${E(opts.vegIds)}, pour in ${liquidEn} and bring to a simmer. Cover and cook for ${opts.vegMin} minutes, until the vegetables are tender.`,
    `Añade ${S(opts.vegIds)}, vierte ${liquidEs} y lleva a ebullición suave. Tapa y cocina ${opts.vegMin} minutos, hasta que las verduras estén tiernas.`,
    [...opts.vegIds, ...opts.liquids], opts.vegMin,
  );
  c.step(pt.en, pt.es, [p.id], pt.min);
  return opts.vegMin + pt.min;
}

const curry: Archetype = {
  id: "curry", family: "simmer", technique: "simmering", meals: ["dinner", "lunch"], target: 35, servings: 4, difficulty: "easy",
  protein: { ops: ["simmer"], pool: ["chickpeas", "kidney_beans", "butter_beans", "tofu_firm", "tempeh", "edamame", "red_lentils", "brown_lentils", "prawns", "chicken_thigh", "hake", "white_beans"] },
  veg: { slots: [{ ops: ["simmer"], pool: ["sweet_potato", "cauliflower", "butternut_squash", "potato", "eggplant", "carrot", "broccoli", "zucchini", "green_beans", "mushrooms", "red_pepper"] }, { ops: ["simmer"], pool: ["spinach", "kale", "chard", "peas", "green_beans", "tomato", "bok_choy", "zucchini", "red_pepper", "cabbage"] }] },
  grain: { pool: ["white_rice", "brown_rice", "millet", "quinoa"] },
  flavor: { family: "simmer", pool: ["coconut_curry", "garam_tomato", "berbere", "peanut_stew"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const gr = c.sel.grain!;
    const gi = c.addGrain(gr);
    const a1 = c.addVeg(v1, "main", "simmer"), a2 = c.addVeg(v2, "side", "simmer");
    c.addProtein(c.p!);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.4); c.seasoning();
    const liq = c.addLines(c.f.sauce.filter(([id]) => id !== "lime" && id !== "lemon"));
    const acid = c.addLines(c.f.dressing.filter(([id]) => id === "lime" || id === "lemon"));
    const yo = c.addLines(c.f.dressing.filter(([id]) => id.endsWith("yogurt")), { optional: true });
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    const g1 = c.grainText(gr);
    stepAromatics(c, arom, oil, { en: "a large, heavy pot", es: "una olla grande de fondo grueso" });
    stepSpices(c, sp);
    const late = (v2.ops.simmer ?? 5) <= 6;
    const t = simmerPot(c, { vegIds: late ? [a1] : [a1, a2], vegMin: Math.max(v1.ops.simmer!, late ? 0 : v2.ops.simmer!), liquids: liq, extraWater: 0 });
    c.step(g1.en, g1.es, [gi], gr.min);
    c.step(
      `${late ? `Stir in ${E([a2])} and cook for ${v2.ops.simmer} minutes. ` : ""}Season with salt, pepper and ${E(acid)}.`,
      `${late ? `Incorpora ${S([a2])} y cocina ${v2.ops.simmer} minutos. ` : ""}Sazona con sal, pimienta y ${S(acid)}.`,
      [...(late ? [a2] : []), "salt", "black_pepper", ...acid], late ? v2.ops.simmer : undefined,
    );
    stepFinish(c, { en: `Serve over the ${shortEn(gi)}${yo.length ? ", with a spoonful of yogurt if you like" : ""}.`, es: `Sirve con ${shortEsThe(gi)}${yo.length ? " y, si quieres, una cucharada de yogur" : ""}.` }, [...top, ...fin], g);
    c.steps[c.steps.length - 1].uses.push(...yo);
    c.prepMin = 15; c.cookMin = 8 + t + (late ? v2.ops.simmer! : 0);
    c.tags.add("batch"); c.tags.add("one_pot"); c.tags.add("freezer_friendly");
    c.storage = BATCH_STORAGE;
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} & ${c.sel.veg[0].title.en} Curry`, `Curri de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es.replace("al curri con coco", "con coco")}`),
  desc: (c) => ({
    en: `${A(c.f.descEn.replace(/ curry$/, ""))} curry for four with ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. Make it on Sunday and lunch is sorted.`,
    es: `Un curri de ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es} para cuatro, ${saborEs(c.f.descEs)}. Hazlo el domingo y tendrás comidas resueltas.`,
  }),
};

const stew: Archetype = {
  id: "stew", family: "simmer", technique: "stewing", meals: ["dinner", "lunch"], target: 40, servings: 4, difficulty: "easy",
  protein: { ops: ["simmer"], pool: ["chickpeas", "white_beans", "butter_beans", "kidney_beans", "green_lentils_dry", "brown_lentils", "tempeh", "chicken_thigh", "hake", "tofu_firm", "pinto_beans"] },
  veg: { slots: [{ ops: ["simmer"], pool: ["potato", "carrot", "butternut_squash", "sweet_potato", "fennel", "leek", "red_pepper", "green_pepper", "eggplant", "mushrooms", "cauliflower", "artichoke"] }, { ops: ["simmer"], pool: ["chard", "spinach", "kale", "green_beans", "peas", "zucchini", "cabbage", "tomato", "carrot", "red_pepper"] }] },
  flavor: { family: "simmer", pool: ["smoky_paprika", "mediterranean_herb", "moroccan", "harissa", "cajun", "garlic_rosemary", "tomato_basil", "bbq_maple"] },
  build(c) {
    const [v1, v2] = c.sel.veg;
    const a1 = c.addVeg(v1, "main", "simmer"), a2 = c.addVeg(v2, "side", "simmer");
    c.addProtein(c.p!);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.4); c.seasoning();
    const bay = c.add("bay_leaf", 1, { fixed: true });
    const liq = c.addLines([...c.f.sauce.filter(([id]) => !["lemon", "basil", "sunflower_seeds", "nutritional_yeast"].includes(id)), ["veg_stock", 120] as Line]);
    const bread = c.add("bread", 1, { optional: true, note: { en: "to serve", es: "para acompañar" } });
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a large, heavy pot", es: "una olla grande de fondo grueso" });
    stepSpices(c, sp);
    c.step(`Add the bay leaves.`, `Añade el laurel.`, [bay]);
    const late = (v2.ops.simmer ?? 5) <= 6;
    const t = simmerPot(c, { vegIds: late ? [a1] : [a1, a2], vegMin: Math.max(v1.ops.simmer!, late ? 0 : v2.ops.simmer!) + 5, liquids: liq, extraWater: 0 });
    c.step(
      `${late ? `Stir in ${E([a2])} and cook for ${v2.ops.simmer} minutes. ` : ""}Remove the bay leaves, season well with salt and pepper and let the stew rest for 5 minutes.`,
      `${late ? `Incorpora ${S([a2])} y cocina ${v2.ops.simmer} minutos. ` : ""}Retira el laurel, salpimienta bien y deja reposar el guiso 5 minutos.`,
      [...(late ? [a2] : []), "salt", "black_pepper"], 5,
    );
    stepFinish(c, { en: "Ladle into bowls.", es: "Sirve en platos hondos." }, [...top, ...fin], g, { en: "Bread on the side is optional.", es: "El pan para acompañar es opcional." });
    c.steps[c.steps.length - 1].uses.push(bread);
    c.prepMin = 15; c.cookMin = 8 + t + 5;
    c.tags.add("batch"); c.tags.add("one_pot"); c.tags.add("freezer_friendly");
    c.storage = BATCH_STORAGE;
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} & ${c.sel.veg[0].title.en} Stew`, `Guiso de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `${A(c.f.descEn)} stew of ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}. Serves four and freezes well.`,
    es: `Un guiso de ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}, ${saborEs(c.f.descEs)}. Para cuatro y se congela muy bien.`,
  }),
};

const chili: Archetype = {
  id: "chili", family: "simmer", technique: "simmering", meals: ["dinner", "lunch"], target: 25, servings: 4, difficulty: "easy",
  protein: { ops: ["simmer"], pool: ["kidney_beans", "black_beans", "pinto_beans", "green_lentils_dry", "brown_lentils", "tempeh", "chicken_thigh", "white_beans", "tofu_firm"] },
  veg: { slots: [{ ops: ["simmer"], pool: ["red_pepper", "green_pepper", "sweet_potato", "butternut_squash", "zucchini", "mushrooms", "carrot", "eggplant", "cauliflower"] }, { ops: ["simmer", "saute"], pool: ["corn", "red_pepper", "green_pepper", "zucchini", "spinach", "kale", "carrot", "mushrooms"] }] },
  grain: { pool: ["white_rice", "brown_rice", "quinoa"] },
  flavor: { family: "simmer", pool: ["chipotle_lime", "smoky_paprika", "bbq_maple", "cajun", "berbere"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const gr = c.sel.grain!;
    const gi = c.addGrain(gr, 0.8);
    const a1 = c.addVeg(v1, "main", "simmer"), a2 = c.addVeg(v2, "side", "simmer");
    c.addProtein(c.p!);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines([...c.f.spices, ["cumin", 0.25] as Line]); const oil = c.oil(0.4); c.seasoning();
    const tp = c.add("tomato_paste", 0.5);
    const liq = c.addLines([["canned_tomatoes", 150] as Line, ...c.f.sauce.filter(([id]) => ["maple_syrup", "cider_vinegar", "veg_stock"].includes(id))]);
    const choc = c.add("cocoa", 0.25);
    const avo = c.add("avocado", 0.25, { optional: true, note: { en: "diced, to serve", es: "en dados, para servir" } });
    const lime = c.add("lime", 0.25, { note: { en: "cut into wedges", es: "cortad{o} en gajos" } });
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a large, heavy pot", es: "una olla grande de fondo grueso" });
    c.step(`Stir in ${E([...sp, tp, choc])} and cook for 2 minutes.`, `Incorpora ${S([...sp, tp, choc])} y rehoga 2 minutos.`, [...sp, tp, choc], 2);
    const t = simmerPot(c, { vegIds: [a1, a2], vegMin: Math.max(v1.ops.simmer!, v2.ops.simmer ?? 8) + 10, liquids: liq, extraWater: 100 * c.servings });
    const g1 = c.grainText(gr);
    c.step(g1.en, g1.es, [gi], gr.min);
    c.step(`Season the chili with salt and pepper. It should be thick; simmer uncovered for a few minutes if it isn't.`, `Salpimienta el chili. Debe quedar espeso; si no, déjalo unos minutos más sin tapa.`, ["salt", "black_pepper"]);
    stepFinish(c, { en: `Serve with the ${shortEn(gi)}, lime wedges and avocado if you like.`, es: `Sirve con ${shortEsThe(gi)}, gajos de lima y, si quieres, aguacate.` }, [...top, ...fin], g);
    c.steps[c.steps.length - 1].uses.push(gi, lime, avo);
    c.prepMin = 15; c.cookMin = 10 + t;
    c.tags.add("batch"); c.tags.add("one_pot"); c.tags.add("freezer_friendly");
    c.storage = BATCH_STORAGE;
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} Chili with ${c.sel.veg[0].title.en}`, `Chili de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `A thick, ${c.f.descEn} chili with ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}; a spoonful of cocoa adds depth. Serves four.`,
    es: `Un chili espeso ${saborEs(c.f.descEs.split(",")[0])}, con ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}; una cucharadita de cacao le da profundidad. Para cuatro.`,
  }),
};

const blended_soup: Archetype = {
  id: "blended_soup", family: "soup", technique: "simmering and blending", meals: ["lunch", "dinner"], target: 40, servings: 4, difficulty: "easy",
  protein: { ops: ["simmer"], pool: ["white_beans", "red_lentils", "chickpeas", "butter_beans", "yellow_split_peas", "green_lentils_dry"] },
  veg: { slots: [{ ops: ["simmer"], pool: ["butternut_squash", "sweet_potato", "carrot", "cauliflower", "broccoli", "zucchini", "leek", "mushrooms", "red_pepper", "tomato", "potato", "fennel", "peas", "beetroot"] }, { ops: ["simmer"], pool: ["leek", "carrot", "potato", "spinach", "kale", "zucchini", "red_pepper", "peas", "cauliflower"] }] },
  flavor: { family: "soup" },
  build(c) {
    const [v1, v2] = c.sel.veg;
    const a1 = c.add(v1.id, v1.qty * 1.3, { note: v1.cut });
    const a2 = c.addVeg(v2, "side", "simmer");
    c.addProtein(c.p!, 0.7);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.4); c.seasoning();
    const stock = c.add("veg_stock", 250);
    const extra = c.addLines(c.f.sauce.filter(([id]) => ["coconut_milk", "miso", "tahini", "peanut_butter", "tomato_paste", "soy_sauce"].includes(id)));
    const acid = c.addLines(c.f.dressing.filter(([id]) => id === "lemon" || id === "lime"));
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a large pot", es: "una olla grande" });
    stepSpices(c, sp);
    const pt = c.opText(c.p!, "simmer");
    const t = Math.max(v1.ops.simmer ?? 15, v2.ops.simmer ?? 10, pt.min, 15);
    c.step(
      `Add ${E([a1, a2, c.p!.id])} and pour in the broth with 250 ml water. Bring to the boil, then cover and simmer for ${t} minutes, until everything is very soft.`,
      `Añade ${S([a1, a2, c.p!.id])} y vierte el caldo con 250 ml de agua. Lleva a ebullición, tapa y cuece a fuego suave ${t} minutos, hasta que todo esté muy tierno.`,
      [a1, a2, c.p!.id, stock], t,
    );
    c.step(
      `${extra.length ? `Stir in ${E(extra)}, then blend` : "Blend"} until completely smooth with a stick blender (or carefully in batches). Add water to reach the thickness you like.`,
      `${extra.length ? `Incorpora ${S(extra)} y tritura` : "Tritura"} con la batidora de mano (o por tandas en el vaso, con cuidado) hasta que quede muy fina. Añade agua hasta lograr la textura que te guste.`,
      extra,
    );
    c.step(`Season with salt, pepper${acid.length ? ` and ${E(acid)}` : ""}.`, `Sazona con sal, pimienta${acid.length ? ` y ${S(acid)}` : ""}.`, ["salt", "black_pepper", ...acid]);
    stepFinish(c, { en: "Ladle into bowls and finish with a drizzle of the oil.", es: "Sirve en cuencos con un hilo de aceite." }, [...top, ...fin], g);
    c.prepMin = 15; c.cookMin = 7 + t;
    c.tags.add("batch"); c.tags.add("one_pot"); c.tags.add("freezer_friendly");
    c.storage = BATCH_STORAGE;
  },
  title: (c) => T(`Creamy ${c.f.en} ${c.sel.veg[0].title.en} & ${c.p!.title.en} Soup`, `Crema de ${esList([c.sel.veg[0].title.es, c.p!.title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Silky ${shortEn(c.sel.veg[0].id)} soup made creamy with ${shortEn(c.p!.id)} instead of cream, with ${shortEn(c.sel.veg[1].id)} for sweetness. Makes four bowls.`,
    es: `Una crema suave de ${c.sel.veg[0].title.es} con ${c.p!.title.es} en lugar de nata y ${c.sel.veg[1].title.es} para dar dulzor. Salen cuatro cuencos.`,
  }),
};

const brothy_soup: Archetype = {
  id: "brothy_soup", family: "soup", technique: "simmering", meals: ["lunch", "dinner"], target: 25, servings: 4, difficulty: "easy",
  protein: { ops: ["simmer"], pool: ["white_beans", "chickpeas", "tofu_firm", "edamame", "kidney_beans", "green_lentils_dry", "prawns", "chicken_thigh", "butter_beans", "hake"] },
  veg: { slots: [{ ops: ["simmer"], pool: ["carrot", "leek", "zucchini", "potato", "cabbage", "fennel", "mushrooms", "green_beans", "broccoli", "bok_choy", "butternut_squash"] }, { ops: ["simmer"], pool: ["spinach", "kale", "chard", "peas", "bok_choy", "cabbage", "tomato", "corn", "zucchini"] }] },
  grain: { pool: ["pasta", "orzo", "rice_noodles", "white_rice", "soba"] },
  flavor: { family: "soup" },
  build(c) {
    const [v1, v2] = c.sel.veg; const gr = c.sel.grain!;
    const gi = c.add(gr.id, 30);
    const a1 = c.addVeg(v1, "main", "simmer"), a2 = c.addVeg(v2, "side", "simmer");
    c.addProtein(c.p!, 0.8);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.4); c.seasoning();
    const stock = c.add("veg_stock", 350);
    const extra = c.addLines(c.f.sauce.filter(([id]) => ["soy_sauce", "miso", "tomato_paste", "canned_tomatoes", "passata", "coconut_milk"].includes(id)));
    const acid = c.addLines(c.f.dressing.filter(([id]) => id === "lemon" || id === "lime"));
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a large pot", es: "una olla grande" });
    stepSpices(c, sp);
    const t = simmerPot(c, { vegIds: [a1], vegMin: v1.ops.simmer!, liquids: [stock, ...extra], extraWater: 150 * c.servings });
    const gmin = gr.id === "white_rice" ? 14 : gr.min;
    c.step(
      `Add the ${shortEn(gi)} and ${E([a2]).replace(/^the /, "")}, and simmer for ${gmin} minutes, until the ${shortEn(gi)} is tender.`,
      `Añade ${shortEsThe(gi)} y ${S([a2])} y cuece ${gmin} minutos, hasta que ${shortEsThe(gi)} esté en su punto.`.replace(/(los fideos|los ñoquis) esté/, "$1 estén"),
      [gi, a2], gmin,
    );
    c.step(`Season with salt, pepper${acid.length ? ` and ${E(acid)}` : ""}.`, `Sazona con sal, pimienta${acid.length ? ` y ${S(acid)}` : ""}.`, ["salt", "black_pepper", ...acid]);
    stepFinish(c, { en: "Ladle into deep bowls.", es: "Sirve en cuencos hondos." }, [...top, ...fin], g);
    c.prepMin = 15; c.cookMin = 7 + t + gmin;
    c.tags.add("batch"); c.tags.add("one_pot");
    c.storage = { en: "Keeps 3 days in the fridge. The pasta or grain softens as it sits; add a splash of water when reheating.", es: "Se conserva 3 días en la nevera. La pasta o el cereal se ablanda con el tiempo; añade un chorrito de agua al recalentar." };
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en}, ${c.sel.veg[0].title.en} & ${c.sel.grain!.title.en} Soup`, `Sopa de ${esList([c.p!.title.es, c.sel.veg[0].title.es, c.sel.grain!.title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `A brothy, ${c.f.descEn} soup with ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and a little ${shortEn(c.sel.grain!.id)} to make it a meal.`,
    es: `Sopa de ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}, ${saborEs(c.f.descEs)}, con un poco de ${c.sel.grain!.title.es} para que sea plato único.`,
  }),
};

const dal: Archetype = {
  id: "dal", family: "simmer", technique: "simmering", meals: ["dinner", "lunch"], target: 25, servings: 4, difficulty: "easy",
  protein: { ops: ["simmer"], pool: ["red_lentils", "yellow_split_peas"] },
  veg: { slots: [{ ops: ["simmer"], pool: ["spinach", "chard", "kale", "sweet_potato", "butternut_squash", "cauliflower", "carrot", "tomato", "peas", "zucchini", "eggplant", "potato", "green_beans"] }] },
  grain: { pool: ["white_rice", "brown_rice", "millet"] },
  flavor: { family: "simmer", pool: ["coconut_curry", "garam_tomato", "berbere", "peanut_stew"] },
  key: (s) => `dal|${s.protein!.id}|${s.veg[0].id}|${s.flavor!.id}`,
  build(c) {
    const [v1] = c.sel.veg; const gr = c.sel.grain!;
    const gi = c.addGrain(gr, 0.8);
    const leafy = ["spinach", "chard", "kale", "peas"].includes(v1.id);
    const a1 = c.addVeg(v1, "main", "simmer");
    c.addProtein(c.p!, 1.2);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines([...c.f.spices, ["turmeric", 0.25] as Line]); const oil = c.oil(0.4); c.seasoning();
    const liq = c.addLines(c.f.sauce.filter(([id]) => id !== "lime" && id !== "lemon"));
    const acid = c.addLines(c.f.dressing.filter(([id]) => id === "lime" || id === "lemon"));
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a large pot", es: "una olla grande" });
    stepSpices(c, sp);
    const t = simmerPot(c, { vegIds: leafy ? [] : [a1], vegMin: leafy ? 0 : v1.ops.simmer!, liquids: liq, extraWater: 100 * c.servings });
    const g1 = c.grainText(gr);
    c.step(g1.en, g1.es, [gi], gr.min);
    c.step(
      `${leafy ? `Stir in ${E([a1])} and let it wilt for 2–3 minutes. ` : ""}Season with salt, pepper and ${E(acid)}. The dal should be thick but pourable.`,
      `${leafy ? `Incorpora ${S([a1])} y deja que se ablande 2–3 minutos. ` : ""}Sazona con sal, pimienta y ${S(acid)}. El dal debe quedar espeso pero fluido.`,
      [...(leafy ? [a1] : []), "salt", "black_pepper", ...acid], leafy ? 3 : undefined,
    );
    stepFinish(c, { en: `Serve with the ${shortEn(gi)}.`, es: `Sirve con ${shortEsThe(gi)}.` }, [...top, ...fin], g);
    c.prepMin = 10; c.cookMin = 8 + t + (leafy ? 3 : 0);
    c.tags.add("batch"); c.tags.add("one_pot"); c.tags.add("freezer_friendly");
    c.storage = BATCH_STORAGE;
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} Dal with ${c.sel.veg[0].title.en}`, `Dal de ${c.p!.title.es} con ${c.sel.veg[0].title.es} ${c.f.es}`),
  desc: (c) => ({
    en: `Pantry-friendly ${shortEn(c.p!.id)} cooked down until creamy with ${shortEn(c.sel.veg[0].id)} and ${c.f.descEn} spices. Cheap, filling and better the next day.`,
    es: `${c.p!.title.es.charAt(0).toUpperCase() + c.p!.title.es.slice(1)} de despensa ${ing(c.p!.id).esGender === "m" ? "cocinados hasta quedar cremosos" : "cocinadas hasta quedar cremosas"} con ${c.sel.veg[0].title.es} y especias. Barato, saciante y aún mejor al día siguiente.`,
  }),
};

const COLD_BASES: Record<string, { en: string; es: string; ids: [string, number, { en: string; es: string }?][] }> = {
  tomato: { en: "Classic", es: "clásico", ids: [["tomato", 220], ["cucumber", 60], ["green_pepper", 40], ["bread", 0.5]] },
  beet: { en: "Beet", es: "de remolacha", ids: [["tomato", 150], ["beetroot", 100], ["cucumber", 40], ["red_pepper", 40]] },
  green: { en: "Green", es: "verde", ids: [["cucumber", 180], ["spinach", 30], ["avocado", 0.5], ["green_pepper", 40]] },
  thick: { en: "Thick Tomato", es: "espeso de tomate", ids: [["tomato", 250], ["bread", 1], ["red_pepper", 30]] },
};

const cold_soup: Archetype = {
  id: "cold_soup", family: "soup", technique: "no-cook blending", meals: ["lunch", "dinner"], target: 8, servings: 2, difficulty: "easy",
  protein: { ops: ["cold"], pool: ["eggs", "chickpeas", "tuna_canned", "white_beans", "edamame", "feta", "tofu_smoked"] },
  veg: { slots: [] },
  variants: ["tomato", "beet", "green", "thick"],
  flavor: { family: "soup", pool: ["smoky_paprika"] },
  key: (s) => `cold_soup|${s.variant}|${s.protein!.id}`,
  build(c) {
    const base = COLD_BASES[c.sel.variant!];
    const ids = base.ids.map(([id, q]) => c.add(id, q, { note: id === "bread" ? { en: "day-old, torn", es: "del día anterior, troceado" } : { en: "roughly chopped", es: "trocead{o}" } }));
    const garlic = c.add("garlic", 0.5);
    const oil = c.add("olive_oil", 1.5);
    const vin = c.add("sherry_vinegar", 0.75);
    c.seasoning();
    c.addProtein(c.p!, 0.6);
    const chives = c.add("chives", 2, { note: { en: "snipped", es: "picad{o}" } });
    c.step(
      `Put ${E([...ids, garlic])} in a blender with ${E([vin])}, a good pinch of salt and 100 ml cold water.`,
      `Pon en el vaso de la batidora ${S([...ids, garlic])} con ${S([vin])}, una buena pizca de sal y 100 ml de agua fría.`,
      [...ids, garlic, vin, "salt"],
    );
    c.step(
      `Blend until very smooth, then, with the motor running, pour in the olive oil so it emulsifies. Taste for salt and vinegar.`,
      `Tritura hasta que quede muy fino y, con la batidora en marcha, añade el aceite en hilo para que emulsione. Prueba y ajusta de sal y vinagre.`,
      [oil],
    );
    c.step(`Chill for at least 1 hour (or serve over ice if you're in a hurry).`, `Enfría al menos 1 hora (o sírvelo con hielo si tienes prisa).`, [], 60);
    const pt = c.opText(c.p!, "cold");
    c.step(pt.en, pt.es, [c.p!.id], pt.min || undefined);
    stepFinish(c, { en: `Pour into bowls, top with the ${shortEn(c.p!.id)} and a little black pepper.`, es: `Sirve en cuencos con ${shortEsThe(c.p!.id)} por encima y un poco de pimienta negra.` }, [chives]);
    c.steps[c.steps.length - 1].uses.push("black_pepper");
    c.prepMin = 15; c.cookMin = c.p!.id === "eggs" ? 10 : 0;
    c.tags.add("no_cook"); c.tags.add("season:summer"); c.tags.add("make_ahead");
  },
  title: (c) => T(`${COLD_BASES[c.sel.variant!].en} Gazpacho with ${c.p!.title.en}`, `Gazpacho ${COLD_BASES[c.sel.variant!].es} con ${c.p!.title.es}`),
  desc: (c) => ({
    en: `A chilled, no-cook Spanish soup for hot days, topped with ${shortEn(c.p!.id)} so it works as a light meal.`,
    es: `Una sopa fría sin fuego para los días de calor, con ${c.p!.title.es} por encima para que sea una comida ligera.`,
  }),
};

export const POT_ARCHETYPES: Archetype[] = [curry, stew, chili, blended_soup, brothy_soup, dal, cold_soup];
void shortEsThe;
