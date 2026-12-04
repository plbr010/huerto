/** Lunch & dinner archetypes cooked in the oven, pan or assembled. */
import type { Ctx } from "./builder";
import type { Line } from "./flavors";
import { femEs, shortEsPlural } from "./lang";
import {
  type Archetype, T, E, S, EC, SC, EL, SL, a, A, parts, splitAromatics, stepAromatics, stepSpices, stepDressing, stepFinish, shortEn, shortEsThe, esList, enList,
} from "./arch-types";

const ROASTABLE_P = ["chickpeas", "butter_beans", "tofu_firm", "tempeh", "seitan", "halloumi", "feta", "salmon", "hake", "chicken_thigh"];
const GREENS = ["spinach", "kale", "arugula", "romaine"];
const RAW_VEG = ["carrot", "red_pepper", "green_pepper", "cherry_tomatoes", "tomato", "cucumber", "cabbage", "red_cabbage", "radish", "fennel", "corn", "artichoke", "beetroot", "roasted_peppers"];

/** Roast vegetables + protein; shared by tray bake and gnocchi. */
function roastBlock(c: Ctx, vegIds: string[], vegMin: number, oil: string, spices: string[], panArom: string[]) {
  const p = c.p!;
  const op = c.opText(p, "roast");
  c.step(
    `Heat the oven to [[oven:220]] and line a large baking tray with parchment paper.`,
    `Precalienta el horno a [[oven:220]] y forra una bandeja grande con papel de horno.`,
    [],
  );
  const t = parts(["a good drizzle of the oil", spices.length > 0 && E(spices), "salt and pepper"], ["un buen chorro de aceite", spices.length > 0 && S(spices), "sal y pimienta"]);
  c.step(
    `Spread ${E([...vegIds, ...panArom])} on the tray and toss with ${t.en}.`,
    `Reparte ${S([...vegIds, ...panArom])} en la bandeja y mézclalo todo con ${t.es}.`,
    [...vegIds, ...panArom, oil, ...spices, "salt", "black_pepper"],
  );
  if (op.min >= vegMin - 5) {
    c.step(
      `${op.en} Add the ${shortEn(p.id)} to the tray and roast everything for ${vegMin} minutes, stirring once halfway, until golden.`,
      `${op.es} Incorpora ${shortEsThe(p.id)} a la bandeja y hornea ${vegMin} minutos, removiendo a mitad de cocción, hasta que todo esté dorado.`,
      [p.id],
      vegMin,
    );
  } else {
    c.step(`Roast for ${vegMin - op.min} minutes.`, `Hornea ${vegMin - op.min} minutos.`, [], vegMin - op.min);
    c.step(
      `${op.en} Add the ${shortEn(p.id)} to the tray, give everything a stir and roast for ${op.min} minutes more, until cooked through and golden.`,
      `${op.es} Incorpora ${shortEsThe(p.id)} a la bandeja, remueve y hornea ${op.min} minutos más, hasta que todo esté hecho y dorado.`,
      [p.id],
      op.min,
    );
  }
}

const tray_bake: Archetype = {
  id: "tray_bake", family: "roast", technique: "roasting", meals: ["dinner", "lunch"], target: 40, servings: 2, difficulty: "easy",
  protein: { ops: ["roast"], pool: ROASTABLE_P },
  veg: { slots: [{ ops: ["roast"] }, { ops: ["roast"] }] },
  flavor: { family: "roast" },
  build(c) {
    const [v1, v2] = c.sel.veg;
    const a1 = c.addVeg(v1, "main", "roast"), a2 = c.addVeg(v2, "side", "roast");
    c.addProtein(c.p!);
    const ar = splitAromatics(c.f.aromatics);
    const pan = c.addLines(ar.pan, { mode: "roast" });
    const gin = c.addLines(ar.ginger), top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices);
    const oil = c.oil(0.75); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    const vegMin = Math.max(v1.ops.roast!, v2.ops.roast!);
    roastBlock(c, [a1, a2], vegMin, oil, sp, pan);
    stepDressing(c, dr, gin);
    stepFinish(c, { en: "Drizzle the dressing over the tray.", es: "Riega la bandeja con la salsa." }, [...top, ...fin], g, { en: "Serve straight from the tray.", es: "Sirve directamente de la bandeja." });
    c.prepMin = 15; c.cookMin = vegMin + 2;
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} & ${c.sel.veg[0].title.en} Tray Bake`, `Bandeja de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} al horno ${c.f.es}`),
  desc: (c) => ({
    en: `${A(c.f.descEn)} tray bake: ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)} roast together while you get on with something else.`,
    es: `Un plato al horno ${c.f.descEs}: ${shortEsThe(c.p!.id)}, ${shortEsThe(c.sel.veg[0].id)} y ${shortEsThe(c.sel.veg[1].id)} se asan juntos mientras haces otra cosa.`,
  }),
};

const sheet_gnocchi: Archetype = {
  id: "sheet_gnocchi", family: "roast", technique: "roasting", meals: ["dinner"], target: 16, servings: 2, difficulty: "easy",
  protein: { ops: ["roast"], pool: ["chickpeas", "butter_beans", "tofu_firm", "feta", "halloumi", "tempeh", "chicken_thigh"] },
  veg: { slots: [{ ops: ["roast"], pool: ["cherry_tomatoes", "zucchini", "red_pepper", "broccoli", "mushrooms", "brussels_sprouts", "fennel", "asparagus", "green_beans", "eggplant", "butternut_squash"] }, { ops: ["roast"], pool: ["kale", "cherry_tomatoes", "zucchini", "red_pepper", "broccoli", "mushrooms", "fennel", "asparagus"] }] },
  flavor: { family: "roast", pool: ["smoky_paprika", "mediterranean_herb", "tomato_basil", "pesto", "garlic_rosemary", "harissa", "romesco", "zaatar"] },
  build(c) {
    const [v1, v2] = c.sel.veg;
    const gn = c.add("gnocchi", 200);
    const a1 = c.addVeg(v1, "main", "roast"), a2 = c.addVeg(v2, "side", "roast");
    c.addProtein(c.p!);
    const ar = splitAromatics(c.f.aromatics);
    const pan = c.addLines(ar.pan, { mode: "roast" });
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    const vegMin = Math.max(v1.ops.roast!, v2.ops.roast!, 22);
    c.step(
      `Break apart any gnocchi that are stuck together; there is no need to boil them first.`,
      `Separa los ñoquis que estén pegados; no hace falta cocerlos antes.`,
      [gn],
    );
    roastBlock(c, [gn, a1, a2], vegMin, oil, sp, pan);
    stepDressing(c, dr);
    stepFinish(c, { en: "Spoon the sauce over the crisp gnocchi and vegetables.", es: "Reparte la salsa sobre los ñoquis crujientes y las verduras." }, fin, g);
    c.prepMin = 10; c.cookMin = vegMin + 2;
  },
  title: (c) => T(`${c.f.en} Crispy Gnocchi with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `Ñoquis crujientes al horno con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Shelf-stable gnocchi go straight onto the tray and crisp up with ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)}, finished with a ${c.f.descEn} dressing.`,
    es: `Los ñoquis van directos a la bandeja y se doran con ${shortEsThe(c.sel.veg[0].id)}, ${shortEsThe(c.sel.veg[1].id)} y ${shortEsThe(c.p!.id)}; se terminan con un aliño ${c.f.descEs}.`,
  }),
};

const grain_bowl: Archetype = {
  id: "grain_bowl", family: "bowl", technique: "assembling", meals: ["lunch", "dinner"], target: 45, servings: 2, difficulty: "easy",
  protein: { ops: ["pan", "roast", "cold"] },
  veg: { slots: [{ ops: ["roast"] }, { ops: ["raw"], pool: [...RAW_VEG, ...GREENS] }] },
  grain: { pool: ["brown_rice", "white_rice", "quinoa", "millet", "couscous", "bulgur"] },
  flavor: { family: "bowl" },
  build(c) {
    const [v1, v2] = c.sel.veg; const gr = c.sel.grain!; const p = c.p!; const op = c.sel.pOp!;
    const gi = c.addGrain(gr);
    const a1 = c.addVeg(v1, "main", "roast"), a2 = c.addVeg(v2, "side", "raw");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const garlicEtc = c.addLines(ar.pan.filter(([id]) => id === "garlic"), { mode: "raw" });
    const gin = c.addLines(ar.ginger), top = c.addLines([...ar.top, ...ar.pan.filter(([id]) => id === "red_onion" || id === "onion")], { mode: "raw" });
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    const g1 = c.grainText(gr);
    c.step(`Heat the oven to [[oven:210]]. ${g1.en}`, `Precalienta el horno a [[oven:210]]. ${g1.es}`, [gi], gr.min);
    const t = parts(["a drizzle of the oil", sp.length > 0 && E(sp), "salt"], ["un chorro de aceite", sp.length > 0 && S(sp), "sal"]);
    c.step(
      `Toss ${E([a1])} with ${t.en}, spread on a lined tray and roast for ${v1.ops.roast} minutes, until tender and caramelized at the edges.`,
      `Mezcla ${S([a1])} con ${t.es}, repárte${agreeShort(a1, "l")} en una bandeja forrada y hornea ${v1.ops.roast} minutos, hasta que ${shortEsPlural(a1) ? "estén" : "esté"} ${agreeShort(a1, "tiern")} y ${agreeShort(a1, "dorad")} por los bordes.`,
      [a1, oil, ...sp, "salt"], v1.ops.roast,
    );
    const pt = c.opText(p, op);
    if (op === "roast") {
      c.step(`${pt.en} Roast the ${shortEn(p.id)} on a second tray for ${pt.min} minutes.`, `${pt.es} Hornea ${shortEsThe(p.id)} en otra bandeja durante ${pt.min} minutos.`, [p.id], pt.min);
    } else if (op === "pan") {
      c.step(`Heat a little oil in a pan. ${pt.en}`, `Calienta un poco de aceite en una sartén. ${pt.es}`, [p.id, oil], pt.min);
    } else {
      c.step(pt.en, pt.es, [p.id], pt.min || undefined);
    }
    stepDressing(c, [...dr, ...garlicEtc], gin);
    c.step(
      `Divide the ${shortEn(gi)} between bowls. Arrange the roasted ${shortEn(a1)}, ${shortEn(a2)} and ${shortEn(p.id)} on top and season with pepper.`,
      `Reparte ${shortEsThe(gi)} en cuencos. Coloca encima ${esList([shortEsThe(a1) + " asado", shortEsThe(a2), shortEsThe(p.id)])} y añade pimienta.`.replace("asado", agreeShort(a1)),
      [gi, a1, a2, p.id, "black_pepper"],
    );
    stepFinish(c, { en: "Drizzle with the dressing.", es: "Aliña con la salsa." }, [...top, ...fin], g);
    c.prepMin = 15; c.cookMin = Math.max(gr.min, v1.ops.roast!) + 3;
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} Bowl with ${c.sel.veg[0].title.en} & ${c.sel.grain!.title.en}`, `Bol de ${c.sel.grain!.title.es} con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `${A(c.f.descEn)} bowl that holds well for lunch: ${shortEn(c.sel.grain!.id)}, roasted ${shortEn(c.sel.veg[0].id)}, crisp ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)}.`,
    es: `Un bol ${c.f.descEs} que aguanta bien para llevar: ${shortEsThe(c.sel.grain!.id)}, ${shortEsThe(c.sel.veg[0].id)} asado, ${shortEsThe(c.sel.veg[1].id)} crujiente y ${shortEsThe(c.p!.id)}.`.replace("asado", agreeShort(c.sel.veg[0].id)),
  }),
};

/** "asado/asada/asados/asadas" agreeing with the short Spanish name. */
function agreeShort(id: string, stem = "asad") {
  const the = shortEsThe(id);
  const pl = the.startsWith("los ") || the.startsWith("las ");
  const f = the.startsWith("la ") || the.startsWith("las ");
  return stem + (f ? "a" : "o") + (pl ? "s" : "");
}

const warm_salad: Archetype = {
  id: "warm_salad", family: "salad", technique: "roasting", meals: ["lunch", "dinner"], target: 30, servings: 2, difficulty: "easy",
  protein: { ops: ["pan", "roast", "cold"] },
  veg: { slots: [{ ops: ["roast"] }, { ops: ["raw"], pool: GREENS }] },
  flavor: { family: "salad" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!;
    const a1 = c.addVeg(v1, "main", "roast"), a2 = c.addVeg(v2, "main", "raw");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const raw = c.addLines(ar.pan.filter(([id]) => id !== "rosemary"), { mode: "raw" });
    const gin = c.addLines(ar.ginger), top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    const t = parts(["a drizzle of the oil", sp.length > 0 && E(sp), "salt and pepper"], ["un chorro de aceite", sp.length > 0 && S(sp), "sal y pimienta"]);
    c.step(
      `Heat the oven to [[oven:210]]. Toss ${E([a1])} with ${t.en} and roast on a lined tray for ${v1.ops.roast} minutes.`,
      `Precalienta el horno a [[oven:210]]. Mezcla ${S([a1])} con ${t.es} y hornea en una bandeja forrada durante ${v1.ops.roast} minutos.`,
      [a1, oil, ...sp, "salt", "black_pepper"], v1.ops.roast,
    );
    const pt = c.opText(p, op);
    if (op === "roast") c.step(`${pt.en} Add the ${shortEn(p.id)} to the tray for the last ${Math.min(pt.min, v1.ops.roast!)} minutes.`, `${pt.es} Añade ${shortEsThe(p.id)} a la bandeja en los últimos ${Math.min(pt.min, v1.ops.roast!)} minutos.`, [p.id]);
    else if (op === "pan") c.step(`Meanwhile, heat a little oil in a pan. ${pt.en}`, `Mientras tanto, calienta un poco de aceite en una sartén. ${pt.es}`, [p.id, oil], pt.min);
    else c.step(pt.en, pt.es, [p.id]);
    stepDressing(c, [...dr, ...raw], gin);
    c.step(
      `Toss ${E([a2])} with half the dressing in a wide bowl. Add the warm ${shortEn(a1)} and ${shortEn(p.id)} and turn gently.`,
      `Mezcla ${S([a2])} con la mitad del aliño en una fuente amplia. Añade ${shortEsThe(a1)} templado y ${shortEsThe(p.id)} y mezcla con cuidado.`.replace("templado", agreeShort(a1, "templad")),
      [a2, a1, p.id],
    );
    stepFinish(c, { en: "Spoon over the rest of the dressing.", es: "Riega con el resto del aliño." }, [...top, ...fin], g);
    c.prepMin = 12; c.cookMin = v1.ops.roast! + 2;
  },
  title: (c) => T(`Warm ${c.sel.veg[0].title.en} & ${c.p!.title.en} Salad with ${c.sel.veg[1].title.en}`, `Ensalada templada de ${esList([c.sel.veg[0].title.es, c.p!.title.es])} con ${c.sel.veg[1].title.es} ${c.f.es}`),
  desc: (c) => ({
    en: `Roasted ${shortEn(c.sel.veg[0].id)} still warm from the oven, tossed with ${shortEn(c.sel.veg[1].id)}, ${shortEn(c.p!.id)} and a ${c.f.descEn} dressing.`,
    es: `${shortEsThe(c.sel.veg[0].id).replace(/^./, (m) => m.toUpperCase())} recién asado con ${shortEsThe(c.sel.veg[1].id)}, ${shortEsThe(c.p!.id)} y un aliño ${c.f.descEs}.`.replace("asado", agreeShort(c.sel.veg[0].id)),
  }),
};

const chopped_salad: Archetype = {
  id: "chopped_salad", family: "salad", technique: "no-cook", meals: ["lunch"], target: 35, servings: 2, difficulty: "easy",
  protein: { ops: ["cold"] },
  veg: { slots: [{ ops: ["raw"], pool: RAW_VEG }, { ops: ["raw"], pool: [...RAW_VEG, ...GREENS] }] },
  flavor: { family: "salad" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const a1 = c.addVeg(v1, "main", "raw"), a2 = c.addVeg(v2, "main", "raw");
    const lettuce = c.sel.veg.some((v) => ["romaine", "arugula", "spinach", "kale"].includes(v.id)) ? undefined : c.add("romaine", 50, { note: { en: "shredded", es: "cortad{o} en tiras" } });
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const raw = c.addLines(ar.pan.filter(([id]) => id !== "rosemary"), { mode: "raw" });
    const gin = c.addLines(ar.ginger), top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices.filter(([id]) => !["curry_powder", "berbere", "garam_masala", "cinnamon"].includes(id)));
    c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    const pt = c.opText(p, "cold");
    c.step(pt.en, pt.es, [p.id], pt.min || undefined);
    stepDressing(c, [...dr, ...raw, ...sp], gin);
    c.step(
      `Put ${E([a1, a2, lettuce, p.id])} in a large bowl. Pour over the dressing, season with pepper and toss well.`,
      `Pon ${S([a1, a2, lettuce, p.id])} en una ensaladera. Añade el aliño, pimienta y mezcla bien.`,
      [a1, a2, ...(lettuce ? [lettuce] : []), p.id, "black_pepper"],
    );
    stepFinish(c, { en: "Taste and add a little more salt if needed.", es: "Prueba y rectifica de sal si hace falta." }, [...top, ...fin], g, { en: "It keeps well for a packed lunch if you dress it just before eating.", es: "Aguanta bien en táper si la aliñas justo antes de comer." });
    c.prepMin = 15; c.cookMin = pt.min;
    c.tags.add("no_cook");
  },
  title: (c) => T(`${c.f.en} Chopped Salad with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `Ensalada picada de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `A crunchy no-cook salad of ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)} with a ${c.f.descEn} dressing.`,
    es: `Una ensalada crujiente y sin fuego de ${c.sel.veg[0].title.es}, ${c.sel.veg[1].title.es} y ${c.p!.title.es} con un aliño ${c.f.descEs}.`,
  }),
};

const noodle_salad: Archetype = {
  id: "noodle_salad", family: "salad", technique: "boiling", meals: ["lunch", "dinner"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["cold", "pan"], pool: ["tofu_firm", "tofu_smoked", "edamame", "tempeh", "eggs", "prawns", "chicken_thigh", "salmon"] },
  veg: { slots: [{ ops: ["raw"], pool: ["carrot", "cucumber", "red_pepper", "red_cabbage", "cabbage", "radish", "corn"] }, { ops: ["raw"], pool: ["cucumber", "red_cabbage", "radish", "spinach", "romaine", "carrot", "red_pepper"] }] },
  grain: { pool: ["rice_noodles", "soba"] },
  flavor: { family: "salad", pool: ["ginger_soy", "miso_sesame", "peanut_lime", "thai_lime", "gochujang"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!; const gr = c.sel.grain!;
    const gi = c.addGrain(gr);
    const a1 = c.addVeg(v1, "main", "raw"), a2 = c.addVeg(v2, "side", "raw");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const raw = c.addLines(ar.pan, { mode: "raw" });
    const gin = c.addLines(ar.ginger), top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); c.seasoning();
    const oil = op === "pan" ? c.oil(0.5) : undefined;
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    const g1 = c.grainText(gr);
    c.step(g1.en, g1.es, [gi], gr.min);
    const pt = c.opText(p, op);
    if (op === "pan") c.step(`Heat a little oil in a pan. ${pt.en}`, `Calienta un poco de aceite en una sartén. ${pt.es}`, [p.id, oil!], pt.min);
    else c.step(pt.en, pt.es, [p.id], pt.min || undefined);
    stepDressing(c, [...dr, ...raw, ...sp], gin);
    c.step(
      `Toss the noodles with ${EL([a1, a2], ["the dressing"])} until everything is coated. Season with salt and pepper.`,
      `Mezcla los fideos con ${SL([a1, a2], ["el aliño"])} hasta que todo quede bien impregnado. Salpimienta.`,
      [gi, a1, a2, "salt", "black_pepper"],
    );
    stepFinish(c, { en: `Top with the ${shortEn(p.id)}.`, es: `Coloca encima ${shortEsThe(p.id)}.` }, [...top, ...fin], g, { en: "Serve cold or at room temperature.", es: "Sirve fría o a temperatura ambiente." });
    c.prepMin = 15; c.cookMin = gr.min + (op === "pan" ? pt.min : 0);
  },
  title: (c) => T(`${c.f.en} ${c.sel.grain!.title.en} Salad with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `Ensalada de ${c.sel.grain!.title.es} con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Cold noodles tossed with crunchy ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}, ${shortEn(c.p!.id)} and a ${c.f.descEn} dressing. Good the next day too.`,
    es: `Fideos fríos con ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es} crujientes, ${c.p!.title.es} y un aliño ${c.f.descEs}. Al día siguiente sigue estando buena.`,
  }),
};

const stir_fry: Archetype = {
  id: "stir_fry", family: "stirfry", technique: "stir-frying", meals: ["dinner", "lunch"], target: 45, servings: 2, difficulty: "easy",
  protein: { ops: ["pan"], pool: ["tofu_firm", "tofu_smoked", "tempeh", "edamame", "seitan", "chickpeas", "prawns", "chicken_thigh", "eggs"] },
  veg: { slots: [{ ops: ["saute"], pool: ["broccoli", "red_pepper", "green_pepper", "mushrooms", "zucchini", "carrot", "green_beans", "asparagus", "bok_choy", "cabbage", "cauliflower", "eggplant", "corn", "peas"] }, { ops: ["saute"], pool: ["bok_choy", "spinach", "cabbage", "red_cabbage", "peas", "carrot", "red_pepper", "mushrooms", "kale", "corn", "green_beans", "zucchini"] }] },
  grain: { pool: ["white_rice", "brown_rice", "rice_noodles", "soba", "quinoa"] },
  flavor: { family: "stirfry" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const gr = c.sel.grain!;
    const gi = c.addGrain(gr);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]);
    const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const sauce = c.addLines(c.f.sauce); const cs = c.add("cornstarch", 0.5);
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    const g1 = c.grainText(gr);
    c.step(g1.en, g1.es, [gi], gr.min);
    c.step(
      `Whisk ${E([...sauce, cs])} with 4 tbsp water in a small bowl. Set aside.`,
      `Bate ${S([...sauce, cs])} con 4 cucharadas de agua en un cuenco pequeño. Reserva.`,
      [...sauce, cs],
    );
    const pt = c.opText(p, "pan");
    c.step(
      `Heat a drizzle of the oil in a wok or large frying pan. ${pt.en} Transfer to a plate.`,
      `Calienta un chorro de aceite en un wok o una sartén grande. ${pt.es} Pásalo a un plato.`,
      [oil, p.id], pt.min,
    );
    const vmin = Math.max(v1.ops.saute!, v2.ops.saute!);
    c.step(
      `Add a little more oil and stir-fry ${E([a1, a2])} over high heat for ${vmin} minutes, until crisp-tender.`,
      `Añade un poco más de aceite y saltea ${S([a1, a2])} a fuego fuerte durante ${vmin} minutos, hasta que todo esté tierno pero crujiente.`,
      [a1, a2], vmin,
    );
    c.step(
      `Add ${E([...arom, ...sp])} and stir for 1 minute. Return the ${shortEn(p.id)}, pour in the sauce and toss until glossy and thickened, 1–2 minutes. Season to taste.`,
      `Añade ${S([...arom, ...sp])} y saltea 1 minuto. Devuelve ${shortEsThe(p.id)} a la sartén, vierte la salsa y remueve hasta que brille y espese, 1–2 minutos. Ajusta de sal y pimienta.`,
      [...arom, ...sp, p.id, "salt", "black_pepper"],
    );
    stepFinish(c, { en: `Serve over the ${shortEn(gi)}.`, es: `Sirve sobre ${shortEsThe(gi)}.` }, [...top, ...fin], g);
    c.prepMin = 15; c.cookMin = Math.max(gr.min, pt.min + vmin + 3);
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} Stir-Fry with ${c.sel.veg[0].title.en}`, `Salteado de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `${A(c.f.descEn)} stir-fry of ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}, served with ${shortEn(c.sel.grain!.id)}.`,
    es: `Salteado de ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}, ${c.f.descEs.startsWith("con ") ? c.f.descEs : `de sabor ${c.f.descEs}`}, servido con ${c.sel.grain!.title.es}.`,
  }),
};

const pasta: Archetype = {
  id: "pasta", family: "pasta", technique: "boiling", meals: ["dinner", "lunch"], target: 45, servings: 2, difficulty: "easy",
  protein: { ops: ["pan", "cold", "simmer"], pool: ["white_beans", "chickpeas", "butter_beans", "brown_lentils", "tofu_smoked", "tempeh", "feta", "tuna_canned", "sardines_canned", "prawns", "salmon", "chicken_thigh", "kidney_beans"] },
  veg: { slots: [{ ops: ["saute"] }, { ops: ["saute"] }] },
  grain: { pool: ["pasta", "spaghetti"] },
  flavor: { family: "pasta" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!; const gr = c.sel.grain!;
    const gi = c.add(gr.id, 85);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const tomatoSauce = c.f.sauce.some(([id]) => ["passata", "canned_tomatoes"].includes(id));
    const blend = c.f.sauce.some(([id]) => ["basil", "roasted_peppers"].includes(id));
    const sauce = c.addLines(c.f.sauce); const fin = c.addLines(c.f.finish); const g = c.garnish();
    c.step(
      `Bring a large pot of well-salted water to the boil and cook the pasta until al dente. Save a mug of the cooking water, then drain.`,
      `Pon a hervir una olla grande con agua y bastante sal y cuece la pasta hasta que esté al dente. Reserva una taza del agua de cocción y escurre.`,
      [gi, "salt"], 11,
    );
    if (blend) stepDressing(c, sauce);
    stepAromatics(c, arom, oil, { en: "a large frying pan", es: "una sartén grande" });
    const vmin = Math.max(v1.ops.saute!, v2.ops.saute!);
    c.step(`Add ${E([a1, a2])} and cook for ${vmin} minutes, stirring now and then, until tender.`, `Añade ${S([a1, a2])} y cocina ${vmin} minutos, removiendo de vez en cuando, hasta que todo esté tierno.`, [a1, a2], vmin);
    stepSpices(c, sp);
    const pt = c.opText(p, op);
    if (tomatoSauce && !blend) {
      c.step(`Pour in ${E(sauce)} and simmer for 8 minutes.`, `Vierte ${S(sauce)} y deja hervir suavemente 8 minutos.`, sauce, 8);
    } else if (!blend && sauce.length) {
      c.step(`Add ${E(sauce)} and let it bubble for 3 minutes.`, `Añade ${S(sauce)} y deja que hierva 3 minutos.`, sauce, 3);
    }
    if (op === "cold" || (op === "simmer" && (blend || !sauce.length))) {
      // Ready-to-eat proteins still go into the hot pan, not onto a separate plate.
      c.step(
        `Add ${E([p.id])} to the pan and stir for 2 minutes to warm through.`,
        `Añade ${S([p.id])} a la sartén y remueve 2 minutos para que se ${shortEsPlural(p.id) ? "calienten" : "caliente"}.`,
        [p.id], 2,
      );
    } else c.step(pt.en, pt.es, [p.id], pt.min || undefined);
    c.step(
      `Add the drained pasta${blend ? " and the sauce" : ""} with a splash of the cooking water and toss for 1 minute until everything is glossy. Season with salt and pepper.`,
      `Incorpora la pasta escurrida${blend ? " y la salsa" : ""} con un chorrito del agua de cocción y mezcla 1 minuto hasta que todo quede brillante. Salpimienta.`,
      [gi, "salt", "black_pepper"],
    );
    stepFinish(c, { en: "Serve straight away.", es: "Sirve al momento." }, fin, g);
    c.prepMin = 10; c.cookMin = Math.max(12, 5 + vmin + (tomatoSauce ? 8 : 3) + pt.min);
  },
  title: (c) => T(`${c.f.en} ${c.sel.grain!.id === "spaghetti" ? "Spaghetti" : "Pasta"} with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `${c.sel.grain!.id === "spaghetti" ? "Espaguetis" : "Pasta"} con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Weeknight ${c.sel.grain!.id === "spaghetti" ? "spaghetti" : "pasta"} with ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)} in a ${c.f.descEn} sauce.`,
    es: `${c.sel.grain!.id === "spaghetti" ? "Espaguetis" : "Pasta"} de diario con ${c.sel.veg[0].title.es}, ${c.sel.veg[1].title.es} y ${c.p!.title.es} en una salsa ${femEs(c.f.descEs)}.`.replace("salsa con salsa", "salsa"),
  }),
};

const baked_pasta: Archetype = {
  id: "baked_pasta", family: "pasta", technique: "baking", meals: ["dinner", "lunch"], target: 20, servings: 4, difficulty: "medium",
  protein: { ops: ["simmer", "cold"], pool: ["white_beans", "brown_lentils", "chickpeas", "kidney_beans", "tofu_smoked", "butter_beans", "tuna_canned", "chicken_thigh"] },
  veg: { slots: [{ ops: ["saute"], pool: ["zucchini", "eggplant", "mushrooms", "red_pepper", "spinach", "kale", "broccoli", "cauliflower", "butternut_squash", "leek", "artichoke", "chard"] }, { ops: ["saute"], pool: ["spinach", "kale", "chard", "peas", "carrot", "red_pepper", "mushrooms", "zucchini", "corn"] }] },
  flavor: { family: "pasta", pool: ["tomato_basil", "smoky_paprika", "mediterranean_herb", "garlic_rosemary", "romesco", "harissa"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const gi = c.add("pasta", 80);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const tom = c.add("passata", c.f.sauce.some(([id]) => id === "passata") ? 0 : 150);
    const sauce = c.addLines(c.f.sauce.filter(([id]) => !["basil", "sunflower_seeds", "nutritional_yeast", "almonds", "roasted_peppers"].includes(id)));
    const top = [c.add("breadcrumbs", 10), c.add("nutritional_yeast", 0.5)];
    const cheese = c.add("mozzarella", 30, { optional: true, note: { en: "torn", es: "troceada" } });
    const fin = c.addLines(c.f.finish);
    c.step(`Heat the oven to [[oven:200]]. Cook the pasta in salted boiling water for 3 minutes less than the packet says, then drain.`, `Precalienta el horno a [[oven:200]]. Cuece la pasta en agua hirviendo con sal 3 minutos menos de lo que indica el paquete y escúrrela.`, [gi, "salt"], 8);
    stepAromatics(c, arom, oil, { en: "a large deep pan", es: "una cazuela amplia" });
    const vmin = Math.max(v1.ops.saute!, v2.ops.saute!);
    c.step(`Add ${E([a1, a2])} and cook for ${vmin} minutes.`, `Añade ${S([a1, a2])} y cocina ${vmin} minutos.`, [a1, a2], vmin);
    stepSpices(c, sp);
    c.step(
      `Pour in ${EL([tom, ...sauce].filter((x) => x !== "olive_oil"), ["200 ml water"])}, add the ${shortEn(p.id)} and simmer for 10 minutes. Season well with salt and pepper.`,
      `Vierte ${SL([tom, ...sauce].filter((x) => x !== "olive_oil"), ["200 ml de agua"])}, añade ${shortEsThe(p.id)} y cuece a fuego suave 10 minutos. Salpimienta bien.`,
      [tom, ...sauce.filter((x) => x !== "olive_oil"), p.id, "salt", "black_pepper"], 10,
    );
    c.step(
      `Stir the pasta into the sauce and tip into a baking dish. Scatter over ${EL(top, ["the mozzarella, if using"])}.`,
      `Mezcla la pasta con la salsa y pásala a una fuente de horno. Espolvorea ${SL(top, ["la mozzarella, si la usas"])}.`,
      [gi, ...top, cheese],
    );
    stepFinish(c, { en: "Bake for 20 minutes, until bubbling and crisp on top. Rest for 5 minutes.", es: "Hornea 20 minutos, hasta que burbujee y esté gratinada. Deja reposar 5 minutos." }, fin);
    c.steps[c.steps.length - 1].timerSec = 20 * 60;
    c.prepMin = 20; c.cookMin = 45;
    c.tags.add("batch"); c.tags.add("make_ahead");
    c.storage = { en: "Keeps 4 days in the fridge. Reheat covered at 180 °C / 350 °F for 20 minutes.", es: "Se conserva 4 días en la nevera. Recalienta tapada a 180 °C durante 20 minutos." };
  },
  title: (c) => T(`${c.f.en} Baked Pasta with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `Pasta al horno con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `A family-size bake for four with ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)} under a crisp crumb. Leftovers reheat well.`,
    es: `Una fuente para cuatro con ${c.sel.veg[0].title.es}, ${c.sel.veg[1].title.es} y ${c.p!.title.es} bajo una capa crujiente. Las sobras se recalientan muy bien.`,
  }),
};

const one_pot_orzo: Archetype = {
  id: "one_pot_orzo", family: "rice", technique: "one-pot", meals: ["dinner", "lunch"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["simmer"], pool: ["chickpeas", "white_beans", "butter_beans", "brown_lentils", "prawns", "chicken_thigh", "tofu_firm", "hake"] },
  veg: { slots: [{ ops: ["saute"] }, { ops: ["simmer"], pool: ["spinach", "kale", "chard", "peas", "cherry_tomatoes", "zucchini", "asparagus", "artichoke", "broccoli"] }] },
  flavor: { family: "rice" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const gi = c.add("orzo", 80);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "simmer");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const stock = c.add("veg_stock", 250);
    const sauce = c.addLines(c.f.sauce.filter(([id]) => ["passata", "canned_tomatoes", "coconut_milk", "tomato_paste", "soy_sauce", "lemon"].includes(id)));
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil, { en: "a wide, lidded pan", es: "una cazuela ancha con tapa" });
    c.step(`Add ${E([a1])} and cook for ${v1.ops.saute} minutes.`, `Añade ${S([a1])} y cocina ${v1.ops.saute} minutos.`, [a1], v1.ops.saute);
    stepSpices(c, sp);
    c.step(
      `Stir in the orzo, then pour in ${E([stock, ...sauce])}. Bring to a simmer, cover and cook for 8 minutes, stirring twice so it doesn't stick.`,
      `Incorpora el orzo y vierte ${S([stock, ...sauce])}. Lleva a ebullición suave, tapa y cuece 8 minutos, removiendo un par de veces para que no se pegue.`,
      [gi, stock, ...sauce], 8,
    );
    const pt = c.opText(p, "simmer");
    c.step(
      `${pt.en} Add ${E([a2])} too and cook, uncovered, for ${Math.max(pt.min, v2.ops.simmer ?? 3, 3)} minutes more, until the orzo is tender and creamy. Add a splash of water if it gets too thick.`,
      `${pt.es} Añade también ${S([a2])} y cocina sin tapa ${Math.max(pt.min, v2.ops.simmer ?? 3, 3)} minutos más, hasta que el orzo esté tierno y meloso. Si espesa demasiado, añade un chorrito de agua.`,
      [p.id, a2], Math.max(pt.min, v2.ops.simmer ?? 3, 3),
    );
    stepFinish(c, { en: "Season with salt and pepper.", es: "Salpimienta." }, [...top, ...fin], g);
    c.steps[c.steps.length - 1].uses.push("salt", "black_pepper");
    c.prepMin = 10; c.cookMin = 12 + v1.ops.saute! + Math.max(pt.min, 3);
    c.tags.add("one_pot");
  },
  title: (c) => T(`One-Pot ${c.f.en} Orzo with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `Orzo en una sola cazuela con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Orzo cooks right in the broth with ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)}, so there's one pan to wash.`,
    es: `El orzo se cuece en el propio caldo con ${c.sel.veg[0].title.es}, ${c.sel.veg[1].title.es} y ${c.p!.title.es}: solo una cazuela que fregar.`,
  }),
};

const risotto: Archetype = {
  id: "risotto", family: "rice", technique: "simmering", meals: ["dinner"], target: 20, servings: 2, difficulty: "medium",
  protein: { ops: ["pan", "simmer"], pool: ["white_beans", "butter_beans", "chickpeas", "tofu_smoked", "prawns", "chicken_thigh", "halloumi", "edamame"] },
  veg: { slots: [{ ops: ["saute"], pool: ["mushrooms", "butternut_squash", "asparagus", "leek", "zucchini", "peas", "fennel", "red_pepper", "cauliflower", "artichoke"] }, { ops: ["saute"], pool: ["spinach", "kale", "chard", "peas", "mushrooms", "zucchini", "cherry_tomatoes"] }] },
  flavor: { family: "rice", pool: ["garlic_rosemary", "mediterranean_herb", "smoky_paprika", "tomato_basil", "harissa", "moroccan"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!;
    const gi = c.add("short_rice", 80);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines(ar.pan.length ? ar.pan : [["onion", 0.25] as Line]);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const stock = c.add("veg_stock", 400);
    const ny = c.add("nutritional_yeast", 0.5);
    const lemon = c.add("lemon", 0.25, { note: { en: "zested and juiced", es: "con su ralladura y su zumo" } });
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    c.step(`Warm the broth in a small pan and keep it hot over low heat.`, `Calienta el caldo en un cazo y mantenlo caliente a fuego bajo.`, [stock]);
    stepAromatics(c, arom, oil, { en: "a wide, heavy pan", es: "una cazuela ancha de fondo grueso" });
    c.step(`Add ${E([a1])} and cook for ${v1.ops.saute} minutes.`, `Añade ${S([a1])} y cocina ${v1.ops.saute} minutos.`, [a1], v1.ops.saute);
    stepSpices(c, sp);
    c.step(
      `Add the rice and stir for 1 minute to coat. Add a ladle of hot broth and stir until it is mostly absorbed. Keep adding broth a ladle at a time, stirring often, for 18–20 minutes, until the rice is creamy and just tender.`,
      `Añade el arroz y remueve 1 minuto para que se impregne. Agrega un cazo de caldo caliente y remueve hasta que casi se absorba. Sigue añadiendo caldo poco a poco, removiendo a menudo, durante 18–20 minutos, hasta que el arroz esté cremoso y en su punto.`,
      [gi, stock], 20,
    );
    const pt = c.opText(p, op);
    if (op === "pan") c.step(`Meanwhile, in another pan with a little oil: ${pt.en.charAt(0).toLowerCase() + pt.en.slice(1)}`, `Mientras tanto, en otra sartén con un poco de aceite: ${pt.es.charAt(0).toLowerCase() + pt.es.slice(1)}`, [p.id, oil], pt.min);
    else c.step(`For the last minutes: ${pt.en.charAt(0).toLowerCase() + pt.en.slice(1)}`, `En los últimos minutos: ${pt.es.charAt(0).toLowerCase() + pt.es.slice(1)}`, [p.id], pt.min);
    c.step(
      `Stir in ${E([a2, ny, lemon])}, season with salt and pepper and let it stand for 2 minutes.`,
      `Incorpora ${S([a2, ny, lemon])}, salpimienta y deja reposar 2 minutos.`,
      [a2, ny, lemon, "salt", "black_pepper"], 2,
    );
    stepFinish(c, { en: `Serve${op === "pan" ? ` topped with the ${shortEn(p.id)}` : ""}.`, es: `Sirve${op === "pan" ? ` con ${shortEsThe(p.id)} por encima` : ""}.` }, fin, g);
    c.prepMin = 10; c.cookMin = 30;
  },
  title: (c) => T(`${c.sel.veg[0].title.en} Risotto with ${c.p!.title.en}`, `Risotto de ${c.sel.veg[0].title.es} con ${c.p!.title.es} ${c.f.es}`),
  desc: (c) => ({
    en: `A ${c.f.descEn} risotto built on ${shortEn(c.sel.veg[0].id)}, finished with ${shortEn(c.sel.veg[1].id)}, lemon and ${shortEn(c.p!.id)}. Creamy without butter or cream.`,
    es: `Un risotto de ${c.sel.veg[0].title.es} ${c.f.descEs}, terminado con ${c.sel.veg[1].title.es}, limón y ${c.p!.title.es}. Cremoso sin mantequilla ni nata.`,
  }),
};

const spanish_rice: Archetype = {
  id: "spanish_rice", family: "rice", technique: "pan-cooked rice", meals: ["lunch", "dinner"], target: 25, servings: 4, difficulty: "medium",
  protein: { ops: ["simmer", "pan"], pool: ["chickpeas", "butter_beans", "white_beans", "prawns", "chicken_thigh", "tofu_firm", "hake", "edamame", "tempeh"] },
  veg: { slots: [{ ops: ["saute"], pool: ["red_pepper", "green_pepper", "artichoke", "green_beans", "mushrooms", "cauliflower", "zucchini", "eggplant", "butternut_squash", "fennel", "asparagus"] }, { ops: ["saute"], pool: ["green_beans", "peas", "artichoke", "red_pepper", "chard", "spinach", "tomato", "mushrooms", "zucchini"] }] },
  flavor: { family: "rice", pool: ["smoky_paprika", "mediterranean_herb", "cajun", "chipotle_lime", "harissa", "moroccan", "garlic_rosemary"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const gi = c.add("short_rice", 75);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines(ar.pan.length ? ar.pan : [["garlic", 0.5] as Line]);
    const sp = c.addLines([...c.f.spices, ["sweet_paprika", 0.25] as Line]); const oil = c.oil(0.75); c.seasoning();
    const tom = c.add("canned_tomatoes", 50);
    const stock = c.add("veg_stock", 230);
    const lemon = c.add("lemon", 0.25, { note: { en: "cut into wedges", es: "cortad{o} en gajos" } });
    const fin = c.addLines(c.f.finish);
    const pt = c.opText(p, c.sel.pOp!);
    c.step(`Warm the broth in a saucepan.`, `Calienta el caldo en un cazo.`, [stock]);
    if (c.sel.pOp === "pan") c.step(`Heat a drizzle of the oil in a wide, shallow pan (a paella pan if you have one). ${pt.en} Set aside.`, `Calienta un chorro de aceite en una paellera o sartén amplia y baja. ${pt.es} Reserva.`, [oil, p.id], pt.min);
    c.step(
      `${c.sel.pOp === "pan" ? "Add a little more oil to the same pan and cook" : "Heat a drizzle of the oil in a wide, shallow pan and cook"} ${E([a1, a2])} over medium heat for ${Math.max(v1.ops.saute!, v2.ops.saute!)} minutes.`,
      `${c.sel.pOp === "pan" ? "En la misma sartén, con un poco más de aceite, sofríe" : "Calienta un chorro de aceite en una paellera o sartén amplia y sofríe"} ${S([a1, a2])} a fuego medio durante ${Math.max(v1.ops.saute!, v2.ops.saute!)} minutos.`,
      [oil, a1, a2], Math.max(v1.ops.saute!, v2.ops.saute!),
    );
    c.step(
      `Add ${E(arom)} and cook for 1 minute, then add ${E([tom, ...sp])} and cook for 3 minutes until jammy.`,
      `Añade ${S(arom)} y rehoga 1 minuto; después incorpora ${S([tom, ...sp])} y cocina 3 minutos hasta que se concentre.`,
      [...arom, tom, ...sp], 4,
    );
    c.step(
      `Stir in the rice to coat, then pour over the hot broth and season with salt. Spread the rice evenly and ${c.sel.pOp === "simmer" ? `nestle in the ${shortEn(p.id)}. ` : ""}Cook over medium-high heat for 10 minutes without stirring.`,
      `Incorpora el arroz y remueve para que se impregne; vierte el caldo caliente y sala. Reparte bien el arroz${c.sel.pOp === "simmer" ? ` y coloca ${shortEsThe(p.id)} por encima` : ""}. Cuece a fuego medio-alto 10 minutos sin remover.`,
      [gi, stock, "salt", ...(c.sel.pOp === "simmer" ? [p.id] : [])], 10,
    );
    c.step(
      `Lower the heat and cook for 8 minutes more${c.sel.pOp === "pan" ? `, returning the ${shortEn(p.id)} to the pan for the last 3 minutes` : ""}. Turn off the heat, cover with a clean towel and rest for 5 minutes.`,
      `Baja el fuego y cocina 8 minutos más${c.sel.pOp === "pan" ? `, devolviendo ${shortEsThe(p.id)} a la sartén en los últimos 3 minutos` : ""}. Apaga el fuego, cubre con un paño limpio y deja reposar 5 minutos.`,
      c.sel.pOp === "pan" ? [p.id] : [], 8,
    );
    stepFinish(c, { en: "Serve with the lemon wedges and black pepper.", es: "Sirve con los gajos de limón y pimienta negra." }, fin);
    c.steps[c.steps.length - 1].uses.push(lemon, "black_pepper");
    c.prepMin = 15; c.cookMin = 35;
  },
  title: (c) => T(`${c.f.en} Skillet Rice with ${c.p!.title.en} & ${c.sel.veg[0].title.en}`, `Arroz en sartén con ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `A shallow-pan rice in the Spanish style, with ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)}. Serves four, or two with lunch the next day.`,
    es: `Un arroz seco en sartén con ${c.sel.veg[0].title.es}, ${c.sel.veg[1].title.es} y ${c.p!.title.es}. Para cuatro, o para dos y el táper del día siguiente.`,
  }),
};

const tacos: Archetype = {
  id: "tacos", family: "handheld", technique: "pan-frying", meals: ["dinner", "lunch"], target: 35, servings: 2, difficulty: "easy",
  protein: { ops: ["pan", "roast"], pool: ["black_beans", "pinto_beans", "kidney_beans", "chickpeas", "tofu_firm", "tempeh", "seitan", "brown_lentils", "prawns", "chicken_thigh", "halloumi"] },
  veg: { slots: [{ ops: ["saute"], pool: ["sweet_potato", "red_pepper", "green_pepper", "mushrooms", "zucchini", "cauliflower", "corn", "butternut_squash", "eggplant", "potato"] }, { ops: ["raw"], pool: ["red_cabbage", "cabbage", "radish", "cucumber", "romaine", "corn", "tomato", "carrot"] }] },
  flavor: { family: "handheld" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!;
    const tor = c.add("corn_tortillas", 3);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "raw");
    c.addProtein(p);
    const avo = c.add("avocado", 0.5, { note: { en: "sliced", es: "en láminas" } });
    const lime = c.add("lime", 0.25, { note: { en: "cut into wedges", es: "cortad{o} en gajos" } });
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const dr = c.addLines(c.f.dressing.filter(([id]) => id !== "lime")); const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil);
    const vmin = v1.ops.saute!;
    c.step(`Add ${E([a1])} and cook for ${vmin} minutes, until tender and browned in places.`, `Añade ${S([a1])} y cocina ${vmin} minutos, hasta que ${shortEsPlural(a1) ? "estén" : "esté"} ${agreeShort(a1, "tiern")} y algo ${agreeShort(a1, "tostad")}.`, [a1], vmin);
    stepSpices(c, sp);
    const pt = c.opText(p, op === "roast" ? "pan" : op);
    c.step(`${pt.en} Season with salt and pepper.`, `${pt.es} Salpimienta.`, [p.id, "salt", "black_pepper"], pt.min);
    if (dr.length) stepDressing(c, dr);
    c.step(
      `Warm the tortillas in a dry pan for 30 seconds per side and wrap them in a clean towel.`,
      `Calienta las tortillas en una sartén sin aceite 30 segundos por cada lado y envuélvelas en un paño limpio.`,
      [tor],
    );
    stepFinish(
      c,
      { en: `Fill the tortillas with the filling, ${shortEn(a2)} and avocado${dr.length ? ", then spoon over the sauce" : ""}.`, es: `Rellena las tortillas con el relleno, ${shortEsThe(a2)} y el aguacate${dr.length ? ", y añade la salsa" : ""}.` },
      [...top, ...fin], g, { en: "Serve with lime wedges.", es: "Sirve con gajos de lima." },
    );
    c.steps[c.steps.length - 1].uses.push(a2, avo, lime);
    c.prepMin = 15; c.cookMin = 5 + vmin + pt.min + 2;
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} & ${c.sel.veg[0].title.en} Tacos`, `Tacos de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Soft corn tortillas filled with ${shortEn(c.p!.id)} and ${shortEn(c.sel.veg[0].id)}, topped with crunchy ${shortEn(c.sel.veg[1].id)} and avocado.`,
    es: `Tortillas de maíz rellenas de ${c.p!.title.es} y ${c.sel.veg[0].title.es}, con ${c.sel.veg[1].title.es} crujiente y aguacate.`,
  }),
};

const wraps: Archetype = {
  id: "wraps", family: "handheld", technique: "assembling", meals: ["lunch"], target: 30, servings: 2, difficulty: "easy",
  protein: { ops: ["cold", "pan"], pool: ["chickpeas", "white_beans", "black_beans", "tofu_smoked", "tofu_firm", "tempeh", "eggs", "feta", "halloumi", "tuna_canned", "chicken_thigh", "edamame", "brown_lentils"] },
  veg: { slots: [{ ops: ["raw"], pool: RAW_VEG }, { ops: ["raw"], pool: [...GREENS, "cucumber", "red_cabbage", "carrot"] }] },
  flavor: { family: "handheld" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!;
    const tor = c.add("flour_tortillas", 1);
    const a1 = c.addVeg(v1, "main", "raw"), a2 = c.addVeg(v2, "side", "raw");
    c.addProtein(p);
    const hum = c.add("hummus", 40);
    const ar = splitAromatics(c.f.aromatics);
    const raw = c.addLines(ar.pan.filter(([id]) => id !== "rosemary"), { mode: "raw" });
    const gin = c.addLines(ar.ginger); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices.filter(([id]) => !["curry_powder", "berbere"].includes(id)));
    c.seasoning();
    const oil = op === "pan" ? c.oil(0.5) : undefined;
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish);
    const pt = c.opText(p, op);
    if (op === "pan") c.step(`Heat a little oil in a pan. ${pt.en}`, `Calienta un poco de aceite en una sartén. ${pt.es}`, [p.id, oil!], pt.min);
    else c.step(pt.en, pt.es, [p.id], pt.min || undefined);
    stepDressing(c, [...dr, ...raw, ...sp], gin);
    c.step(
      `Spread each tortilla with hummus. Pile ${E([a2, a1, p.id])} down the middle, season with salt and pepper and spoon over the dressing.`,
      `Unta cada tortilla con hummus. Coloca en el centro ${S([a2, a1, p.id])}, salpimienta y añade el aliño.`,
      [tor, hum, a1, a2, p.id, "salt", "black_pepper"],
    );
    stepFinish(c, { en: "Fold in the sides, roll up tightly and cut in half.", es: "Dobla los laterales, enrolla bien apretado y corta por la mitad." }, [...top, ...fin], undefined, { en: "Wrap in foil or paper to take with you.", es: "Envuélvelo en papel para llevar." });
    c.prepMin = 12; c.cookMin = op === "pan" ? pt.min : pt.min;
    if (c.cookMin === 0) c.tags.add("no_cook");
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} Wrap with ${c.sel.veg[0].title.en}`, `Wrap de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `A packable lunch: ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)} rolled up with hummus and a ${c.f.descEn} dressing.`,
    es: `Una comida para llevar: ${c.p!.title.es}, ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es} enrollados con hummus y un aliño ${c.f.descEs}.`,
  }),
};

const burgers: Archetype = {
  id: "burgers", family: "handheld", technique: "pan-frying", meals: ["dinner"], target: 25, servings: 4, difficulty: "medium",
  protein: { ops: ["mash"], pool: ["chickpeas", "black_beans", "white_beans", "kidney_beans", "pinto_beans", "brown_lentils", "butter_beans"] },
  veg: { slots: [{ ops: ["raw", "saute"], pool: ["carrot", "beetroot", "mushrooms", "sweet_potato", "zucchini", "corn", "spinach", "red_pepper", "kale"] }, { ops: ["raw"], pool: ["romaine", "tomato", "cucumber", "red_cabbage", "arugula", "radish"] }] },
  flavor: { family: "handheld" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const grated = ["carrot", "beetroot", "zucchini", "sweet_potato"].includes(v1.id);
    const a1 = c.add(v1.id, 60, { note: grated ? { en: "coarsely grated and squeezed dry", es: "rallad{o} y bien escurrid{o}" } : { en: "finely chopped", es: "picad{o} fin{o}" } });
    const a2 = c.addVeg(v2, "side", "raw");
    c.addProtein(p, 0.9);
    const oats = c.add("oats", 20);
    const flax = c.add("flaxseed", 0.5);
    const buns = c.add("burger_buns", 1);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish);
    c.step(`Mix ${E([flax])} with 3 tbsp water and leave for 5 minutes to thicken.`, `Mezcla ${S([flax])} con 3 cucharadas de agua y deja 5 minutos para que espese.`, [flax], 5);
    stepAromatics(c, arom, oil);
    c.step(
      `Add ${E([a1])}${grated ? "" : ""} and cook for ${grated ? 3 : v1.ops.saute ?? 5} minutes, until any moisture has evaporated. Stir in ${sp.length ? E(sp) : "a pinch of salt"} and let cool slightly.`,
      `Añade ${S([a1])} y cocina ${grated ? 3 : v1.ops.saute ?? 5} minutos, hasta que se evapore el agua. Incorpora ${sp.length ? S(sp) : "una pizca de sal"} y deja templar.`,
      [a1, ...sp], grated ? 3 : v1.ops.saute ?? 5,
    );
    const pt = c.opText(p, "mash");
    c.step(
      `${pt.en} Add the cooked vegetables, the oats and the flax mixture, season with salt and pepper and mix well. Shape into 4 patties and chill for 10 minutes if you have time.`,
      `${pt.es} Añade las verduras cocinadas, la avena y la mezcla de linaza, salpimienta y mezcla bien. Forma 4 hamburguesas y, si tienes tiempo, refrigéralas 10 minutos.`,
      [p.id, oats, flax, "salt", "black_pepper"],
    );
    c.step(
      `Heat a thin layer of the oil in a nonstick pan over medium heat. Cook the patties for 4–5 minutes per side, turning carefully, until deep golden.`,
      `Calienta una capa fina de aceite en una sartén antiadherente a fuego medio. Cocina las hamburguesas 4–5 minutos por cada lado, dándoles la vuelta con cuidado, hasta que estén bien doradas.`,
      [oil], 10,
    );
    if (dr.length) stepDressing(c, dr);
    stepFinish(c, { en: `Toast the buns and fill them with the patties, ${shortEn(a2)}${dr.length ? " and the sauce" : ""}.`, es: `Tuesta los panecillos y rellénalos con las hamburguesas, ${shortEsThe(a2)}${dr.length ? " y la salsa" : ""}.` }, [...top, ...fin]);
    c.steps[c.steps.length - 1].uses.push(buns, a2);
    c.prepMin = 25; c.cookMin = 20;
    c.tags.add("make_ahead");
    c.storage = { en: "Uncooked patties keep 2 days in the fridge or 2 months frozen.", es: "Las hamburguesas crudas aguantan 2 días en la nevera o 2 meses congeladas." };
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} & ${c.sel.veg[0].title.en} Burgers`, `Hamburguesas de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Homemade ${shortEn(c.p!.id).replace(/s$/, "")} patties with ${shortEn(c.sel.veg[0].id)}, pan-fried until crisp and served in toasted buns with ${shortEn(c.sel.veg[1].id)}. Makes four.`,
    es: `Hamburguesas caseras de ${c.p!.title.es} con ${c.sel.veg[0].title.es}, doradas en sartén y servidas en pan tostado con ${c.sel.veg[1].title.es}. Salen cuatro.`,
  }),
};

const fritters: Archetype = {
  id: "fritters", family: "handheld", technique: "pan-frying", meals: ["lunch", "snack"], target: 30, servings: 2, difficulty: "easy",
  protein: { ops: ["cold"], none: true },
  veg: { slots: [{ ops: ["raw", "saute"], pool: ["zucchini", "carrot", "corn", "sweet_potato", "butternut_squash", "cauliflower", "broccoli", "spinach", "kale", "peas", "red_pepper", "leek", "cabbage"] }, { ops: ["raw", "saute"], pool: ["spinach", "peas", "corn", "carrot", "zucchini", "kale", "red_pepper", "chard"] }] },
  flavor: { family: "handheld" },
  build(c) {
    const [v1, v2] = c.sel.veg;
    const fl = c.add("chickpea_flour", 45);
    const bp = c.add("baking_powder", 0.25);
    const a1 = c.addGrams(v1.id, 90, { note: ["zucchini", "carrot", "sweet_potato", "butternut_squash"].includes(v1.id) ? { en: "coarsely grated", es: "rallad{o} grues{o}" } : { en: "finely chopped", es: "picad{o} fin{o}" } });
    const a2 = c.addGrams(v2.id, 50, { note: ["zucchini", "carrot"].includes(v2.id) ? { en: "coarsely grated", es: "rallad{o} grues{o}" } : { en: "finely chopped", es: "picad{o} fin{o}" } });
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines(ar.pan.filter(([id]) => id !== "rosemary"), { mode: "raw" }); const extra = c.addLines([...ar.top, ...ar.ginger]);
    const sp = c.addLines(c.f.spices); const oil = c.oil(1); c.seasoning();
    const yo = c.add("soy_yogurt", 50);
    const fin = c.addLines(c.f.finish);
    const lem = c.f.dressing.some(([id]) => id === "lemon") ? c.add("lemon", 0.25, { note: { en: "juiced", es: "exprimid{o}" } }) : undefined;
    c.step(
      `In a bowl, whisk ${E([fl, bp, ...sp])} with about 90 ml water per serving and a good pinch of salt to a thick batter. Rest for 5 minutes.`,
      `En un cuenco, bate ${S([fl, bp, ...sp])} con unos 90 ml de agua por ración y una buena pizca de sal hasta tener una masa espesa. Deja reposar 5 minutos.`,
      [fl, bp, ...sp, "salt"], 5,
    );
    c.step(
      `Fold in ${E([a1, a2, ...arom, ...extra])}. The batter should just coat the vegetables.`,
      `Incorpora ${S([a1, a2, ...arom, ...extra])}. La masa solo debe envolver las verduras.`,
      [a1, a2, ...arom, ...extra],
    );
    c.step(
      `Heat a thin layer of the oil in a nonstick pan over medium heat. Drop in heaped spoonfuls, flatten slightly and cook for 3–4 minutes per side until golden and set. Work in batches.`,
      `Calienta una capa fina de aceite en una sartén antiadherente a fuego medio. Pon cucharadas colmadas de masa, aplánalas un poco y cocina 3–4 minutos por cada lado hasta que estén doradas y cuajadas. Hazlas por tandas.`,
      [oil], 8,
    );
    c.step(
      `Stir ${E([yo, lem])} with a pinch of salt and pepper for a quick dip.`,
      `Mezcla ${S([yo, lem])} con una pizca de sal y pimienta para hacer una salsa rápida.`,
      [yo, ...(lem ? [lem] : []), "black_pepper"],
    );
    stepFinish(c, { en: "Serve the fritters warm with the dip.", es: "Sirve las tortitas calientes con la salsa." }, fin);
    c.prepMin = 15; c.cookMin = 16;
  },
  key: (s) => `fritters|${s.veg.map((v) => v.id).sort().join("+")}`,
  title: (c) => T(`${c.f.en} ${c.sel.veg[0].title.en} & ${c.sel.veg[1].title.en} Fritters`, `Tortitas de ${esList([c.sel.veg[0].title.es, c.sel.veg[1].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Crisp-edged chickpea-flour fritters packed with ${shortEn(c.sel.veg[0].id)} and ${shortEn(c.sel.veg[1].id)}, with a quick yogurt dip. Naturally egg-free.`,
    es: `Tortitas de harina de garbanzo con los bordes crujientes, llenas de ${c.sel.veg[0].title.es} y ${c.sel.veg[1].title.es}, con una salsa rápida de yogur. Sin huevo.`,
  }),
};

const stuffed_veg: Archetype = {
  id: "stuffed_veg", family: "roast", technique: "baking", meals: ["dinner", "lunch"], target: 30, servings: 2, difficulty: "medium",
  protein: { ops: ["cold", "simmer"], pool: ["chickpeas", "black_beans", "brown_lentils", "white_beans", "kidney_beans", "feta", "tofu_smoked", "tuna_canned", "butter_beans"] },
  veg: { slots: [{ ops: ["roast"], pool: ["red_pepper", "zucchini", "eggplant", "sweet_potato"] }, { ops: ["saute"], pool: ["spinach", "mushrooms", "kale", "tomato", "corn", "peas", "chard", "cherry_tomatoes"] }] },
  grain: { pool: ["quinoa", "couscous", "bulgur", "brown_rice", "millet"] },
  flavor: { family: "roast" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const gr = c.sel.grain!;
    const vessel = c.add(v1.id, v1.id === "sweet_potato" ? 220 : v1.id === "red_pepper" ? 160 : 200, {
      note: v1.id === "sweet_potato" ? { en: "1 medium per person, scrubbed", es: "1 mediano por persona, bien lavad{o}" } : { en: "halved lengthwise", es: "partid{o} a lo largo" },
    });
    const gi = c.addGrain(gr, 0.6);
    const a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p, 0.8);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    const pre = v1.id === "sweet_potato" ? 40 : v1.id === "eggplant" ? 20 : 15;
    c.step(
      v1.id === "sweet_potato"
        ? `Heat the oven to [[oven:200]]. Prick the sweet potatoes, rub with a little oil and salt and bake for ${pre} minutes, until soft.`
        : `Heat the oven to [[oven:200]]. ${v1.id === "red_pepper" ? "Remove the seeds from the peppers" : `Scoop out the center of the ${shortEn(v1.id)}, leaving a [[cm:1]] shell, and chop the flesh`}. Brush with a little oil, season and roast cut side up for ${pre} minutes.`,
      v1.id === "sweet_potato"
        ? `Precalienta el horno a [[oven:200]]. Pincha los boniatos, úntalos con un poco de aceite y sal y hornéalos ${pre} minutos, hasta que estén blandos.`
        : `Precalienta el horno a [[oven:200]]. ${v1.id === "red_pepper" ? "Quita las semillas a los pimientos" : `Vacía el centro ${v1.id === "zucchini" ? "del calabacín" : "de la berenjena"} dejando [[cm:1]] de pared y pica la pulpa`}. Píntalos con un poco de aceite, sazona y ásalos boca arriba ${pre} minutos.`,
      [vessel, oil, "salt"], pre,
    );
    const g1 = c.grainText(gr);
    c.step(g1.en, g1.es, [gi], gr.min);
    stepAromatics(c, arom, oil);
    c.step(
      `Add ${E([a2])}${v1.id === "zucchini" || v1.id === "eggplant" ? " and the chopped flesh" : ""} and cook for ${v2.ops.saute} minutes. Stir in ${sp.length ? E(sp) + ", " : ""}the ${shortEn(gi)} and the ${shortEn(p.id)}. Season well with salt and pepper.`,
      `Añade ${S([a2])}${v1.id === "zucchini" || v1.id === "eggplant" ? " y la pulpa picada" : ""} y cocina ${v2.ops.saute} minutos. Incorpora ${sp.length ? S(sp) + ", " : ""}${shortEsThe(gi)} y ${shortEsThe(p.id)}. Salpimienta bien.`,
      [a2, ...sp, gi, p.id, "salt", "black_pepper"], v2.ops.saute,
    );
    c.step(
      v1.id === "sweet_potato" ? `Split the sweet potatoes open, fluff the insides and pile in the filling. Return to the oven for 10 minutes.` : `Fill the ${({ red_pepper: "peppers", zucchini: "zucchini halves", eggplant: "eggplant halves" } as Record<string, string>)[v1.id]} generously and bake for 15 minutes more, until the filling is hot and the edges are browned.`,
      v1.id === "sweet_potato" ? `Abre los boniatos, ahueca la pulpa con un tenedor y rellénalos. Vuelve a hornear 10 minutos.` : `Rellena ${({ red_pepper: "los pimientos", zucchini: "los calabacines", eggplant: "las berenjenas" } as Record<string, string>)[v1.id]} y hornea 15 minutos más, hasta que el relleno esté caliente y los bordes dorados.`,
      [], v1.id === "sweet_potato" ? 10 : 15,
    );
    stepDressing(c, dr);
    stepFinish(c, { en: "Spoon the dressing over to serve.", es: "Sirve con la salsa por encima." }, [...top, ...fin], g);
    c.prepMin = 20; c.cookMin = pre + (v1.id === "sweet_potato" ? 10 : 15);
  },
  title: (c) => T(`${c.f.en} Stuffed ${c.sel.veg[0].id === "red_pepper" ? "Peppers" : c.sel.veg[0].id === "sweet_potato" ? "Sweet Potatoes" : c.sel.veg[0].title.en} with ${c.p!.title.en} & ${c.sel.grain!.title.en}`,
    `${{ red_pepper: "Pimientos rellenos", sweet_potato: "Boniatos rellenos", zucchini: "Calabacines rellenos", eggplant: "Berenjenas rellenas" }[c.sel.veg[0].id as "red_pepper"]} de ${esList([c.p!.title.es, c.sel.grain!.title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `${c.sel.veg[0].title.en} shells baked until tender and filled with ${shortEn(c.sel.grain!.id)}, ${shortEn(c.p!.id)} and ${shortEn(c.sel.veg[1].id)}. ${A(c.f.descEn)} sauce goes on at the end.`,
    es: `Verduras asadas y rellenas de ${c.sel.grain!.title.es}, ${c.p!.title.es} y ${c.sel.veg[1].title.es}, con una salsa ${femEs(c.f.descEs)} al final.`.replace("salsa con salsa", "salsa"),
  }),
};

const flatbread: Archetype = {
  id: "flatbread", family: "handheld", technique: "baking", meals: ["dinner", "lunch"], target: 25, servings: 2, difficulty: "easy",
  protein: { ops: ["roast", "cold", "pan"], pool: ["chickpeas", "white_beans", "feta", "halloumi", "tofu_smoked", "tempeh", "eggs", "sardines_canned", "butter_beans"] },
  veg: { slots: [{ ops: ["roast"], pool: ["zucchini", "red_pepper", "mushrooms", "eggplant", "cherry_tomatoes", "artichoke", "butternut_squash", "asparagus", "fennel", "broccoli"] }, { ops: ["raw"], pool: ["arugula", "spinach", "cherry_tomatoes", "red_cabbage", "cucumber", "radish", "roasted_peppers"] }] },
  flavor: { family: "handheld" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!;
    const pita = c.add("pita", 1);
    const a1 = c.addVeg(v1, "main", "roast"), a2 = c.addVeg(v2, "side", "raw");
    c.addProtein(p, 0.8);
    const tom = c.add("passata", 40);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines(ar.pan.filter(([id]) => id !== "rosemary"), { mode: "raw" }); const top = c.addLines([...ar.top, ...ar.ginger]);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.5); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    c.step(
      `Heat the oven to [[oven:220]]. Toss ${E([a1])} with a little oil and salt and roast on a lined tray for ${v1.ops.roast} minutes.`,
      `Precalienta el horno a [[oven:220]]. Mezcla ${S([a1])} con un poco de aceite y sal y hornea en una bandeja forrada ${v1.ops.roast} minutos.`,
      [a1, oil, "salt"], v1.ops.roast,
    );
    c.step(
      `Mix ${E([tom, ...arom, ...sp])} with a pinch of salt and spread it thinly over the pitas.`,
      `Mezcla ${S([tom, ...arom, ...sp])} con una pizca de sal y extiéndelo en una capa fina sobre los panes de pita.`,
      [tom, ...arom, ...sp, pita],
    );
    const pt = c.opText(p, op);
    c.step(
      `${op === "pan" ? `Heat a little oil in a pan. ${pt.en} ` : op === "cold" ? `${pt.en} ` : `${pt.en} `}Top the pitas with the roasted ${shortEn(a1)} and the ${shortEn(p.id)}, then bake for 8–10 minutes until the edges are crisp.`,
      `${op === "pan" ? `Calienta un poco de aceite en una sartén. ${pt.es} ` : `${pt.es} `}Cubre los panes con ${shortEsThe(a1)} asado y ${shortEsThe(p.id)} y hornea 8–10 minutos, hasta que los bordes estén crujientes.`.replace("asado", agreeShort(a1)),
      [a1, p.id], 10,
    );
    stepDressing(c, dr);
    stepFinish(c, { en: `Pile ${E([a2])} on top, drizzle with the dressing and season with pepper.`, es: `Pon encima ${S([a2])}, riega con la salsa y añade pimienta.` }, [...top, ...fin], g);
    c.steps[c.steps.length - 1].uses.push(a2, "black_pepper");
    c.prepMin = 10; c.cookMin = v1.ops.roast! + 10;
  },
  title: (c) => T(`${c.f.en} Flatbreads with ${c.sel.veg[0].title.en} & ${c.p!.title.en}`, `Panes planos con ${esList([c.sel.veg[0].title.es, c.p!.title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Pita turned into crisp flatbreads, topped with roasted ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.p!.id)} and fresh ${shortEn(c.sel.veg[1].id)}.`,
    es: `Pan de pita convertido en una base crujiente con ${shortEsThe(c.sel.veg[0].id)} ${agreeShort(c.sel.veg[0].id)}, ${c.p!.title.es} y ${c.sel.veg[1].title.es}.`,
  }),
};

const polenta_bowl: Archetype = {
  id: "polenta_bowl", family: "bowl", technique: "simmering", meals: ["dinner"], target: 20, servings: 2, difficulty: "easy",
  protein: { ops: ["pan", "simmer"], pool: ["white_beans", "butter_beans", "chickpeas", "tempeh", "tofu_smoked", "halloumi", "eggs", "prawns", "chicken_thigh", "brown_lentils"] },
  veg: { slots: [{ ops: ["saute"], pool: ["mushrooms", "cherry_tomatoes", "zucchini", "red_pepper", "kale", "chard", "eggplant", "leek", "broccoli", "fennel"] }, { ops: ["saute"], pool: ["spinach", "kale", "chard", "cherry_tomatoes", "mushrooms", "peas", "corn"] }] },
  flavor: { family: "bowl", pool: ["smoky_paprika", "mediterranean_herb", "garlic_rosemary", "romesco", "harissa", "cajun", "pesto", "zaatar", "moroccan"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!;
    const pol = c.add("polenta", 55);
    const ny = c.add("nutritional_yeast", 0.5);
    const a1 = c.addVeg(v1, "main", "saute"), a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(0.75); c.seasoning();
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish); const g = c.garnish();
    stepAromatics(c, arom, oil);
    const vmin = Math.max(v1.ops.saute!, v2.ops.saute!);
    c.step(`Add ${E([a1, a2])} and cook for ${vmin} minutes, until tender and lightly browned.`, `Añade ${S([a1, a2])} y cocina ${vmin} minutos, hasta que todo esté tierno y algo dorado.`, [a1, a2], vmin);
    stepSpices(c, sp);
    const pt = c.opText(p, op);
    c.step(`${pt.en} Season with salt and pepper and keep warm.`, `${pt.es} Salpimienta y mantén caliente.`, [p.id, "salt", "black_pepper"], pt.min);
    c.step(
      `Meanwhile, bring 4 times the polenta's volume of salted water to a simmer. Whisk in the polenta and stir for 5 minutes until thick and smooth. Stir in the nutritional yeast and a drizzle of the oil.`,
      `Mientras tanto, lleva a ebullición suave 4 veces el volumen de polenta en agua con sal. Añade la polenta en forma de lluvia sin dejar de batir y remueve 5 minutos hasta que espese. Incorpora la levadura nutricional y un chorrito de aceite.`,
      [pol, ny, oil, "salt"], 5,
    );
    stepDressing(c, dr);
    stepFinish(c, { en: `Spoon the polenta into bowls, top with the vegetables, the ${shortEn(c.p!.id)} and the dressing.`, es: `Reparte la polenta en platos hondos y cubre con las verduras, ${shortEsThe(c.p!.id)} y la salsa.` }, [...top, ...fin], g);
    c.prepMin = 10; c.cookMin = 5 + vmin + pt.min;
  },
  title: (c) => T(`${c.f.en} Polenta Bowl with ${c.sel.veg[0].title.en} & ${c.p!.title.en}`, `Polenta cremosa con ${esList([c.sel.veg[0].title.es, c.p!.title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Soft, quick-cook polenta topped with pan-fried ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)}: comfort food ready in about half an hour.`,
    es: `Polenta suave y rápida con ${c.sel.veg[0].title.es}, ${c.sel.veg[1].title.es} y ${c.p!.title.es} salteados: comida reconfortante en media hora.`,
  }),
};

const sandwich: Archetype = {
  id: "sandwich", family: "handheld", technique: "assembling", meals: ["lunch"], target: 25, servings: 2, difficulty: "easy",
  protein: { ops: ["cold", "mash", "pan"], pool: ["chickpeas", "white_beans", "tofu_smoked", "tempeh", "eggs", "tuna_canned", "sardines_canned", "feta", "halloumi", "butter_beans", "chicken_thigh"] },
  veg: { slots: [{ ops: ["raw"], pool: RAW_VEG }, { ops: ["raw"], pool: GREENS }] },
  flavor: { family: "handheld" },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!; const op = c.sel.pOp!;
    const br = c.add("bread", 2);
    const a1 = c.addVeg(v1, "main", "raw"), a2 = c.addVeg(v2, "side", "raw");
    c.addProtein(p, 0.8);
    const ar = splitAromatics(c.f.aromatics);
    const raw = c.addLines(ar.pan.filter(([id]) => id !== "rosemary"), { mode: "raw" }); const extra = c.addLines([...ar.top, ...ar.ginger]);
    const sp = c.addLines(c.f.spices.filter(([id]) => !["curry_powder", "berbere", "cinnamon"].includes(id)));
    c.seasoning();
    const oil = op === "pan" ? c.oil(0.25) : undefined;
    const dr = c.addLines(c.f.dressing); const fin = c.addLines(c.f.finish);
    const pt = c.opText(p, op);
    if (op === "mash") {
      stepDressing(c, [...dr, ...raw, ...sp], extra);
      c.step(`${pt.en} Stir in half the dressing and season with salt and pepper.`, `${pt.es} Mezcla con la mitad de la salsa y salpimienta.`, [p.id, "salt", "black_pepper"]);
    } else {
      if (op === "pan") c.step(`Heat a little oil in a pan. ${pt.en}`, `Calienta un poco de aceite en una sartén. ${pt.es}`, [p.id, oil!], pt.min);
      else c.step(pt.en, pt.es, [p.id], pt.min || undefined);
      stepDressing(c, [...dr, ...raw, ...sp], extra);
    }
    const seasonEn = op === "mash" ? "" : " Season the vegetables with a pinch of salt and pepper.";
    const seasonEs = op === "mash" ? "" : " Salpimienta ligeramente las verduras.";
    c.step(
      `Toast the bread. Spread the ${op === "mash" ? "filling" : "dressing"} over half the slices and layer with ${op === "mash" ? E([a1, a2]) : E([a1, a2, p.id])}.${seasonEn}`,
      `Tuesta el pan. Unta la mitad de las rebanadas con ${op === "mash" ? "el relleno" : "la salsa"} y coloca encima ${op === "mash" ? S([a1, a2]) : S([a1, a2, p.id])}.${seasonEs}`,
      op === "mash" ? [br, a1, a2] : [br, a1, a2, "salt", "black_pepper"],
    );
    stepFinish(c, { en: "Close the sandwiches, press down lightly and cut in half.", es: "Cierra los bocadillos, presiona un poco y córtalos por la mitad." }, fin);
    c.prepMin = 10; c.cookMin = op === "pan" ? pt.min + 2 : 2 + (pt.min ?? 0);
  },
  title: (c) => T(`${c.f.en} ${c.p!.title.en} Sandwich with ${c.sel.veg[0].title.en}`, `Bocadillo de ${esList([c.p!.title.es, c.sel.veg[0].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `A proper lunch sandwich on toasted whole-grain bread: ${shortEn(c.p!.id)}, ${shortEn(c.sel.veg[0].id)}, ${shortEn(c.sel.veg[1].id)} and a ${c.f.descEn} spread.`,
    es: `Un bocadillo de verdad con pan integral tostado: ${c.p!.title.es}, ${c.sel.veg[0].title.es}, ${c.sel.veg[1].title.es} y una salsa ${femEs(c.f.descEs)}.`.replace("salsa con salsa", "salsa"),
  }),
};

const hash: Archetype = {
  id: "hash", family: "roast", technique: "pan-frying", meals: ["breakfast", "dinner"], target: 25, servings: 2, difficulty: "easy",
  protein: { ops: ["pan"], pool: ["eggs", "tofu_firm", "tempeh", "chickpeas", "black_beans", "tofu_smoked", "halloumi", "butter_beans", "seitan"] },
  veg: { slots: [{ ops: ["saute"], pool: ["potato", "sweet_potato", "butternut_squash"] }, { ops: ["saute"], pool: ["red_pepper", "green_pepper", "kale", "spinach", "mushrooms", "brussels_sprouts", "zucchini", "corn", "chard", "leek", "broccoli", "cabbage"] }] },
  flavor: { family: "roast", pool: ["smoky_paprika", "cajun", "chipotle_lime", "garlic_rosemary", "harissa", "bbq_maple", "berbere", "zaatar", "mediterranean_herb"] },
  build(c) {
    const [v1, v2] = c.sel.veg; const p = c.p!;
    const a1 = c.add(v1.id, 180, { note: { en: "cut into [[cm:1]] cubes", es: "cortad{o} en dados de [[cm:1]]" } });
    const a2 = c.addVeg(v2, "side", "saute");
    c.addProtein(p);
    const ar = splitAromatics(c.f.aromatics);
    const arom = c.addLines([...ar.pan, ...ar.ginger]); const top = c.addLines(ar.top);
    const sp = c.addLines(c.f.spices); const oil = c.oil(1); c.seasoning();
    const fin = c.addLines(c.f.finish); const g = c.garnish();
    c.step(
      `Put ${E([a1])} in a large nonstick pan with 2 tbsp water and a drizzle of the oil. Cover and cook over medium heat for 8 minutes, until nearly tender.`,
      `Pon ${S([a1])} en una sartén antiadherente grande con 2 cucharadas de agua y un chorro de aceite. Tapa y cocina a fuego medio 8 minutos, hasta que esté casi ${agreeShort(a1, "tiern")}.`,
      [a1, oil], 8,
    );
    c.step(
      `Uncover, add a little more oil and fry for 8–10 minutes, turning only now and then, until crisp. Add ${E([...arom, a2])} for the last ${Math.max(4, v2.ops.saute!)} minutes.`,
      `Destapa, añade un poco más de aceite y fríe 8–10 minutos, removiendo solo de vez en cuando, hasta que se dore. Añade ${S([...arom, a2])} en los últimos ${Math.max(4, v2.ops.saute!)} minutos.`,
      [...arom, a2], 10,
    );
    c.step(`Stir in ${sp.length ? E(sp) + ", " : ""}salt and pepper.`, `Incorpora ${sp.length ? S(sp) + ", " : ""}sal y pimienta.`, [...sp, "salt", "black_pepper"]);
    const pt = c.opText(p, "pan");
    c.step(pt.en, pt.es, [p.id], pt.min);
    stepFinish(c, { en: "Serve hot from the pan.", es: "Sirve bien caliente, directamente de la sartén." }, [...top, ...fin], g);
    c.prepMin = 10; c.cookMin = 18 + pt.min;
  },
  title: (c) => T(`${c.f.en} ${c.sel.veg[0].title.en} Hash with ${c.p!.title.en} & ${c.sel.veg[1].title.en}`, `Salteado crujiente de ${c.sel.veg[0].title.es} con ${esList([c.p!.title.es, c.sel.veg[1].title.es])} ${c.f.es}`),
  desc: (c) => ({
    en: `Crisp pan-fried ${shortEn(c.sel.veg[0].id)} with ${shortEn(c.sel.veg[1].id)} and ${shortEn(c.p!.id)}. Works as a weekend breakfast or an easy dinner.`,
    es: `${c.sel.veg[0].title.es.charAt(0).toUpperCase() + c.sel.veg[0].title.es.slice(1)} crujiente con ${c.sel.veg[1].title.es} y ${c.p!.title.es}. Sirve como desayuno de fin de semana o como cena fácil.`,
  }),
};

export const MAIN_ARCHETYPES: Archetype[] = [
  tray_bake, sheet_gnocchi, grain_bowl, warm_salad, chopped_salad, noodle_salad, stir_fry, pasta, baked_pasta,
  one_pot_orzo, risotto, spanish_rice, tacos, wraps, burgers, fritters, stuffed_veg, flatbread, polenta_bowl, sandwich, hash,
];
void EC; void SC; void a; void enList;
