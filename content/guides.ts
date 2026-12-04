/**
 * Short practical guides and challenges, written originally for this app (en-US / es-ES).
 * General information only; no medical claims.
 */
type L = { en: string; es: string };

export interface Guide {
  slug: string;
  minutes: number;
  title: L;
  summary: L;
  sections: { heading: L; body: L[] }[];
}

export interface Challenge {
  id: string;
  title: L;
  summary: L;
  days: L[];
}

export const GUIDES: Guide[] = [
  {
    slug: "plant-plate",
    minutes: 3,
    title: { en: "Building a plant-forward plate", es: "Cómo montar un plato a base de plantas" },
    summary: { en: "A simple way to put together filling meals without counting anything.", es: "Una forma sencilla de preparar comidas que sacian sin contar nada." },
    sections: [
      {
        heading: { en: "Start with a protein anchor", es: "Empieza por una base de proteína" },
        body: [
          { en: "Beans, lentils, chickpeas, tofu, tempeh, eggs or yogurt (if you eat them) make a meal last. Aim for a generous handful or a palm-sized piece.", es: "Las alubias, lentejas, garbanzos, tofu, tempeh, huevos o yogur (si los tomas) hacen que una comida sacie. Calcula un buen puñado o una pieza del tamaño de la palma." },
          { en: "Tinned pulses count. Rinse them and they're ready in a minute.", es: "Las legumbres en conserva valen. Enjuágalas y en un minuto están listas." },
        ],
      },
      {
        heading: { en: "Fill half with vegetables", es: "Llena la mitad con verduras" },
        body: [
          { en: "Raw, roasted, sautéed or frozen: all count. Two or three colours make the plate more interesting.", es: "Crudas, asadas, salteadas o congeladas: todas cuentan. Dos o tres colores hacen el plato más apetecible." },
        ],
      },
      {
        heading: { en: "Add a grain or starchy vegetable", es: "Añade un cereal o una verdura feculenta" },
        body: [
          { en: "Rice, bread, pasta, potatoes, oats or corn give energy. Wholegrain versions keep you full for longer.", es: "El arroz, el pan, la pasta, las patatas, la avena o el maíz aportan energía. Las versiones integrales sacian más tiempo." },
        ],
      },
      {
        heading: { en: "Finish with flavour", es: "Termina con sabor" },
        body: [
          { en: "A spoon of nuts or seeds, a drizzle of olive oil, lemon, herbs or a sauce turns a plate into a meal you look forward to.", es: "Una cucharada de frutos secos o semillas, un chorrito de aceite de oliva, limón, hierbas o una salsa convierten un plato en una comida apetecible." },
        ],
      },
    ],
  },
  {
    slug: "batch-cooking-basics",
    minutes: 4,
    title: { en: "Batch cooking in one hour", es: "Batch cooking en una hora" },
    summary: { en: "Cook a few building blocks on Sunday and weekday meals take minutes.", es: "Cocina unas cuantas bases el domingo y las comidas entre semana te llevarán minutos." },
    sections: [
      {
        heading: { en: "Pick three building blocks", es: "Elige tres bases" },
        body: [
          { en: "One grain (rice, quinoa, farro), one pulse (lentils or chickpeas) and one tray of roasted vegetables cover most combinations.", es: "Un cereal (arroz, quinoa, espelta), una legumbre (lentejas o garbanzos) y una bandeja de verduras asadas cubren la mayoría de combinaciones." },
        ],
      },
      {
        heading: { en: "Run them in parallel", es: "Prepáralas en paralelo" },
        body: [
          { en: "Oven on first. While vegetables roast, simmer the grain and the pulses on the hob. Chop tomorrow's salad while everything cooks.", es: "Primero enciende el horno. Mientras se asan las verduras, cuece el cereal y la legumbre en el fuego. Corta la ensalada de mañana mientras todo se hace." },
        ],
      },
      {
        heading: { en: "Cool quickly, store well", es: "Enfría rápido y guarda bien" },
        body: [
          { en: "Spread cooked food out to cool, then refrigerate in closed containers within two hours. Most cooked dishes keep three to four days in the fridge.", es: "Extiende la comida cocinada para que se enfríe y guárdala en recipientes cerrados en la nevera antes de dos horas. La mayoría de platos cocinados aguantan de tres a cuatro días en la nevera." },
          { en: "Cooked rice should be cooled fast and eaten within a day or two; reheat it until steaming hot.", es: "El arroz cocido debe enfriarse rápido y consumirse en uno o dos días; recaliéntalo hasta que humee." },
        ],
      },
      {
        heading: { en: "Use the plan's batch tags", es: "Usa las etiquetas de batch del plan" },
        body: [
          { en: "In Explore, the “Batch cooking” and “Freezer friendly” styles show recipes that scale and keep well.", es: "En Explorar, los estilos «Batch cooking» y «Se congela bien» muestran recetas que se pueden multiplicar y se conservan bien." },
        ],
      },
    ],
  },
  {
    slug: "protein-on-plants",
    minutes: 3,
    title: { en: "Protein on a plant-forward diet", es: "Proteína en una alimentación vegetal" },
    summary: { en: "Where it comes from and how to spread it through the day.", es: "De dónde viene y cómo repartirla a lo largo del día." },
    sections: [
      {
        heading: { en: "Variety does the work", es: "La variedad hace el trabajo" },
        body: [
          { en: "Pulses, soy foods, whole grains, nuts and seeds all contribute. Eating a mix across the day is what matters, not combining them at every meal.", es: "Las legumbres, la soja, los cereales integrales, los frutos secos y las semillas suman. Lo importante es combinarlos a lo largo del día, no en cada comida." },
        ],
      },
      {
        heading: { en: "Spread it out", es: "Repártela" },
        body: [
          { en: "Include a protein source at breakfast too: yogurt or soy yogurt, peanut butter on toast, or beans on toast work well.", es: "Incluye una fuente de proteína también en el desayuno: yogur o yogur de soja, crema de cacahuete en tostada o alubias sobre pan funcionan bien." },
        ],
      },
      {
        heading: { en: "Specific needs", es: "Necesidades concretas" },
        body: [
          { en: "Needs differ with age, activity, pregnancy and health conditions. A registered dietitian can give personal advice.", es: "Las necesidades cambian con la edad, la actividad, el embarazo y las condiciones de salud. Un dietista-nutricionista puede darte consejo personalizado." },
        ],
      },
    ],
  },
  {
    slug: "reading-labels-allergens",
    minutes: 3,
    title: { en: "Allergens: what the app does and what you still check", es: "Alérgenos: qué hace la app y qué debes revisar tú" },
    summary: { en: "How filtering works and why labels still matter.", es: "Cómo funciona el filtrado y por qué las etiquetas siguen siendo importantes." },
    sections: [
      {
        heading: { en: "What the app filters", es: "Qué filtra la app" },
        body: [
          { en: "If you mark an allergen, any recipe containing it, even as an optional topping, is never planned or suggested. The filter is never relaxed, even when few recipes remain.", es: "Si marcas un alérgeno, cualquier receta que lo contenga, aunque sea como extra opcional, nunca se planifica ni se sugiere. El filtro no se relaja nunca, aunque queden pocas recetas." },
        ],
      },
      {
        heading: { en: "What you still need to check", es: "Qué tienes que revisar tú" },
        body: [
          { en: "Recipes are tagged by ingredient type. Brands differ: stock cubes, sauces, breads and plant milks can contain gluten, soy, nuts or sesame. Always read the label of the product you buy.", es: "Las recetas se etiquetan por tipo de ingrediente. Las marcas varían: pastillas de caldo, salsas, panes y bebidas vegetales pueden contener gluten, soja, frutos secos o sésamo. Lee siempre la etiqueta del producto que compras." },
          { en: "For a diagnosed allergy, follow your clinician's advice about cross-contact.", es: "Si tienes una alergia diagnosticada, sigue las indicaciones de tu profesional sanitario sobre la contaminación cruzada." },
        ],
      },
    ],
  },
  {
    slug: "start-moving-gently",
    minutes: 3,
    title: { en: "Starting to move again", es: "Volver a moverse poco a poco" },
    summary: { en: "How the movement plan adapts and how to listen to your body.", es: "Cómo se adapta el plan de movimiento y cómo escuchar a tu cuerpo." },
    sections: [
      {
        heading: { en: "Start below your limit", es: "Empieza por debajo de tu límite" },
        body: [
          { en: "The first two weeks should feel easy. Finishing a session wanting a little more is the goal.", es: "Las dos primeras semanas deberían resultar fáciles. El objetivo es terminar la sesión con ganas de un poco más." },
        ],
      },
      {
        heading: { en: "Your filters are respected", es: "Se respetan tus filtros" },
        body: [
          { en: "Sessions only use exercises at or below your level, impact and the equipment you have. Each exercise links to an easier version.", es: "Las sesiones solo usan ejercicios de tu nivel o inferior, con tu impacto máximo y el material que tienes. Cada ejercicio enlaza con una versión más fácil." },
        ],
      },
      {
        heading: { en: "When to stop", es: "Cuándo parar" },
        body: [
          { en: "Stop if you feel sharp pain, dizziness or chest discomfort. If you have a health condition, check with a professional before starting.", es: "Para si notas un dolor agudo, mareo o molestias en el pecho. Si tienes alguna condición de salud, consulta a un profesional antes de empezar." },
        ],
      },
    ],
  },
  {
    slug: "less-food-waste",
    minutes: 2,
    title: { en: "Wasting less food", es: "Desperdiciar menos comida" },
    summary: { en: "Small habits that save money and fridge space.", es: "Pequeños hábitos que ahorran dinero y espacio en la nevera." },
    sections: [
      {
        heading: { en: "Shop from the list", es: "Compra con la lista" },
        body: [
          { en: "The shopping list adds up only the meals still ahead this week and scales them to your household. Tick off what you already have.", es: "La lista de la compra suma solo las comidas que quedan esta semana y las ajusta a tu hogar. Marca lo que ya tienes." },
        ],
      },
      {
        heading: { en: "Let the plan reuse ingredients", es: "Deja que el plan reaproveche ingredientes" },
        body: [
          { en: "The planner favours recipes that use up fresh ingredients from earlier in the week; you'll see “reuses ingredients from this week” as a reason.", es: "El planificador favorece recetas que aprovechan ingredientes frescos de días anteriores; lo verás como motivo «aprovecha ingredientes de esta semana»." },
        ],
      },
      {
        heading: { en: "Freeze before it's too late", es: "Congela a tiempo" },
        body: [
          { en: "Bread, cooked pulses, ripe bananas and fresh herbs in oil all freeze well.", es: "El pan, las legumbres cocidas, los plátanos maduros y las hierbas frescas en aceite se congelan bien." },
        ],
      },
    ],
  },
];

export const CHALLENGES: Challenge[] = [
  {
    id: "plants-7",
    title: { en: "7 days, 30 plants", es: "7 días, 30 plantas" },
    summary: { en: "Eat 30 different plant foods in a week: vegetables, fruit, grains, pulses, nuts, seeds, herbs and spices all count.", es: "Come 30 alimentos vegetales distintos en una semana: verduras, fruta, cereales, legumbres, frutos secos, semillas, hierbas y especias cuentan." },
    days: [
      { en: "Write down every plant you eat today.", es: "Apunta todos los vegetales que comas hoy." },
      { en: "Add a new vegetable you rarely buy.", es: "Añade una verdura que casi nunca compras." },
      { en: "Swap one refined grain for a whole one, such as brown rice, quinoa or buckwheat.", es: "Cambia un cereal refinado por uno integral, como arroz integral, quinoa o trigo sarraceno." },
      { en: "Sprinkle a mix of seeds on one meal.", es: "Espolvorea una mezcla de semillas en una comida." },
      { en: "Cook a pulse you haven't tried in a while.", es: "Cocina una legumbre que hace tiempo que no pruebas." },
      { en: "Use three different herbs or spices.", es: "Usa tres hierbas o especias distintas." },
      { en: "Count them up. How close did you get to 30?", es: "Haz recuento. ¿Cuánto te has acercado a 30?" },
    ],
  },
  {
    id: "move-14",
    title: { en: "14 days of moving a little", es: "14 días moviéndote un poco" },
    summary: { en: "Ten minutes of movement a day for two weeks. Workouts, gentle sessions or a walk all count.", es: "Diez minutos de movimiento al día durante dos semanas. Entrenos, sesiones suaves o un paseo cuentan." },
    days: [
      { en: "A 10-minute walk.", es: "Un paseo de 10 minutos." },
      { en: "The morning wake-up flow.", es: "El flujo para despertar." },
      { en: "Your planned workout, or 10 minutes of it.", es: "Tu entreno planificado, o 10 minutos de él." },
      { en: "The desk reset, twice.", es: "La pausa activa del escritorio, dos veces." },
      { en: "Take the stairs whenever you can.", es: "Sube por las escaleras siempre que puedas." },
      { en: "Rest-day mobility.", es: "Movilidad para días de descanso." },
      { en: "A longer walk, outside if possible.", es: "Un paseo más largo, al aire libre si puedes." },
      { en: "Your planned workout.", es: "Tu entreno planificado." },
      { en: "Box breathing and a short stretch.", es: "Respiración cuadrada y un estiramiento corto." },
      { en: "Dance to three songs.", es: "Baila tres canciones." },
      { en: "Your planned workout.", es: "Tu entreno planificado." },
      { en: "Evening unwind.", es: "Relajación de la noche." },
      { en: "Walk while on a phone call.", es: "Camina mientras hablas por teléfono." },
      { en: "Pick your favourite session from these two weeks.", es: "Elige tu sesión favorita de estas dos semanas." },
    ],
  },
];
