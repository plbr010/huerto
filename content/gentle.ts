/**
 * Gentle guided sessions (yoga flows, recovery and breathing), written originally for this app.
 * Separate from the exercise library: no equipment, no impact, suitable on rest days.
 */
import type { GentleSession } from "../src/lib/engine/movement";

export const GENTLE_SESSIONS: GentleSession[] = [
  {
    id: "morning-wake-up-flow",
    kind: "yoga",
    minutes: 8,
    title: { en: "Morning wake-up flow", es: "Flujo para despertar" },
    intro: { en: "A slow sequence to loosen the spine and hips before the day starts.", es: "Una secuencia lenta para soltar la columna y las caderas antes de empezar el día." },
    steps: [
      { seconds: 60, en: "Sit tall, cross-legged or on a chair. Breathe in through the nose for four counts and out for six.", es: "Siéntate erguido, con las piernas cruzadas o en una silla. Inhala por la nariz en cuatro tiempos y exhala en seis." },
      { seconds: 60, en: "On hands and knees, round your back as you breathe out and let it dip gently as you breathe in.", es: "A cuatro patas, redondea la espalda al exhalar y déjala bajar suavemente al inhalar." },
      { seconds: 60, en: "Sit your hips back towards your heels with arms long in front. Let your forehead rest.", es: "Lleva la cadera hacia los talones con los brazos estirados delante. Deja que la frente descanse." },
      { seconds: 60, en: "Step one foot forward into a low lunge, back knee down. Lift your chest. Switch sides halfway.", es: "Adelanta un pie a una zancada baja con la rodilla de atrás apoyada. Eleva el pecho. Cambia de lado a mitad." },
      { seconds: 60, en: "Stand with feet hip-width apart and fold forward with soft knees. Let your head hang.", es: "De pie, con los pies a la anchura de la cadera, flexiona el tronco con las rodillas sueltas. Deja colgar la cabeza." },
      { seconds: 60, en: "Roll up slowly, one vertebra at a time. Reach your arms overhead and lean gently to each side.", es: "Sube despacio, vértebra a vértebra. Estira los brazos por encima de la cabeza e inclínate suavemente a cada lado." },
      { seconds: 60, en: "Stand still with eyes closed or soft. Notice your feet on the floor and take five slow breaths.", es: "Quédate quieto con los ojos cerrados o la mirada suave. Siente los pies en el suelo y haz cinco respiraciones lentas." },
      { seconds: 60, en: "Shake out your hands and shoulders. That's it: you're ready for the day.", es: "Sacude las manos y los hombros. Ya está: listo para el día." },
    ],
  },
  {
    id: "desk-reset",
    kind: "yoga",
    minutes: 5,
    title: { en: "Desk reset", es: "Pausa activa en el escritorio" },
    intro: { en: "For neck, shoulders and wrists after screen time. Can be done in a chair.", es: "Para cuello, hombros y muñecas después de muchas horas de pantalla. Se puede hacer sentado." },
    steps: [
      { seconds: 45, en: "Sit near the front of your chair, feet flat. Roll your shoulders back slowly ten times.", es: "Siéntate en el borde de la silla con los pies apoyados. Lleva los hombros hacia atrás en círculos lentos diez veces." },
      { seconds: 60, en: "Let your right ear drop towards your right shoulder. Breathe. Repeat on the left.", es: "Deja caer la oreja derecha hacia el hombro derecho. Respira. Repite a la izquierda." },
      { seconds: 45, en: "Interlace your fingers, turn the palms away and push your arms forward, rounding your upper back.", es: "Entrelaza los dedos, gira las palmas hacia fuera y empuja los brazos hacia delante, redondeando la parte alta de la espalda." },
      { seconds: 60, en: "Hold the back of the chair and twist gently to the right, then to the left. Keep your hips facing forward.", es: "Sujeta el respaldo y gira suavemente a la derecha y luego a la izquierda. Mantén la cadera mirando al frente." },
      { seconds: 45, en: "Circle your wrists in both directions, then open and close your hands.", es: "Gira las muñecas en ambos sentidos y luego abre y cierra las manos." },
      { seconds: 45, en: "Look out of a window or at something far away for a few breaths to rest your eyes.", es: "Mira por una ventana o a algo lejano durante unas respiraciones para descansar la vista." },
    ],
  },
  {
    id: "evening-unwind",
    kind: "yoga",
    minutes: 10,
    title: { en: "Evening unwind", es: "Relajación de la noche" },
    intro: { en: "Floor-based stretches to slow down before bed. Use a mat or a rug.", es: "Estiramientos en el suelo para bajar el ritmo antes de dormir. Usa una esterilla o una alfombra." },
    steps: [
      { seconds: 90, en: "Lie on your back with knees bent. Place one hand on your belly and breathe into it slowly.", es: "Túmbate boca arriba con las rodillas dobladas. Pon una mano en el abdomen y respira despacio hacia ella." },
      { seconds: 90, en: "Hug both knees to your chest and rock gently from side to side.", es: "Abraza las dos rodillas contra el pecho y balancéate suavemente de lado a lado." },
      { seconds: 90, en: "Let both knees fall to the right and look left. Switch sides halfway.", es: "Deja caer las dos rodillas a la derecha y mira a la izquierda. Cambia de lado a mitad." },
      { seconds: 90, en: "Cross your right ankle over your left knee and draw the legs in. Switch halfway.", es: "Cruza el tobillo derecho sobre la rodilla izquierda y acerca las piernas al pecho. Cambia a mitad." },
      { seconds: 60, en: "Rest your legs up a wall or on a sofa, arms relaxed by your sides.", es: "Apoya las piernas en la pared o en el sofá, con los brazos relajados a los lados." },
      { seconds: 180, en: "Stretch out completely and let the floor hold you. Breathe out a little longer than you breathe in.", es: "Estírate por completo y deja que el suelo te sostenga. Exhala un poco más largo de lo que inhalas." },
    ],
  },
  {
    id: "post-workout-recovery",
    kind: "recovery",
    minutes: 7,
    title: { en: "Post-workout recovery", es: "Recuperación después de entrenar" },
    intro: { en: "Gentle holds for legs, hips and back after a session.", es: "Posturas suaves para piernas, caderas y espalda después de una sesión." },
    steps: [
      { seconds: 60, en: "Walk slowly on the spot and let your breathing settle.", es: "Camina despacio en el sitio y deja que la respiración se calme." },
      { seconds: 60, en: "Standing, hold a wall and bend one knee to bring your heel towards you. Switch halfway.", es: "De pie y apoyado en la pared, dobla una rodilla y lleva el talón hacia ti. Cambia a mitad." },
      { seconds: 60, en: "Place one heel forward with a straight leg and hinge at the hips. Switch halfway.", es: "Adelanta un talón con la pierna estirada e inclina el tronco desde la cadera. Cambia a mitad." },
      { seconds: 60, en: "Press your hands into a wall, step one foot back and press the heel down. Switch halfway.", es: "Apoya las manos en la pared, lleva un pie atrás y empuja el talón hacia el suelo. Cambia a mitad." },
      { seconds: 90, en: "On the floor, rest in a wide-knee child's pose with arms forward.", es: "En el suelo, descansa con las rodillas separadas y la cadera hacia los talones, brazos hacia delante." },
      { seconds: 90, en: "Lie on your back and breathe slowly. Have a glass of water when you get up.", es: "Túmbate boca arriba y respira despacio. Bebe un vaso de agua al levantarte." },
    ],
  },
  {
    id: "rest-day-mobility",
    kind: "recovery",
    minutes: 9,
    title: { en: "Rest-day mobility", es: "Movilidad para días de descanso" },
    intro: { en: "Easy joint circles from head to toe. Keeps you moving without tiring you.", es: "Círculos articulares suaves de la cabeza a los pies. Para moverte sin cansarte." },
    steps: [
      { seconds: 60, en: "Slow head nods and turns, as if saying yes and no.", es: "Asiente y niega con la cabeza despacio." },
      { seconds: 60, en: "Big arm circles forwards, then backwards.", es: "Círculos amplios con los brazos hacia delante y luego hacia atrás." },
      { seconds: 60, en: "Hands on hips, draw slow circles with your hips in both directions.", es: "Con las manos en la cintura, dibuja círculos lentos con la cadera en ambos sentidos." },
      { seconds: 90, en: "Hold a chair and swing one leg forward and back, then side to side. Switch halfway.", es: "Sujétate a una silla y balancea una pierna adelante y atrás, luego de lado a lado. Cambia a mitad." },
      { seconds: 60, en: "Lift one foot and circle the ankle in both directions. Switch halfway.", es: "Levanta un pie y gira el tobillo en ambos sentidos. Cambia a mitad." },
      { seconds: 90, en: "Slow squats to a comfortable depth, holding the chair if you need it.", es: "Sentadillas lentas hasta donde te resulte cómodo, sujetándote a la silla si lo necesitas." },
      { seconds: 120, en: "Finish with an easy walk around your home or outside.", es: "Termina con un paseo tranquilo por casa o al aire libre." },
    ],
  },
  {
    id: "lower-back-relief",
    kind: "recovery",
    minutes: 8,
    title: { en: "Lower back relief", es: "Alivio para la zona lumbar" },
    intro: { en: "Gentle positions many people find soothing after sitting. Stop if anything increases pain.", es: "Posiciones suaves que a mucha gente le sientan bien después de estar sentada. Para si algo aumenta el dolor." },
    steps: [
      { seconds: 90, en: "Lie on your back with knees bent and feet flat. Let your lower back rest naturally.", es: "Túmbate boca arriba con las rodillas dobladas y los pies apoyados. Deja que la zona lumbar descanse de forma natural." },
      { seconds: 60, en: "Gently tilt your pelvis to flatten your back into the floor, then release. Move slowly.", es: "Bascula suavemente la pelvis para apoyar la espalda en el suelo y suelta. Muévete despacio." },
      { seconds: 90, en: "Bring one knee towards your chest and hold, then the other.", es: "Lleva una rodilla hacia el pecho y mantén; luego la otra." },
      { seconds: 90, en: "With knees together, let them drop a little to each side, only as far as feels easy.", es: "Con las rodillas juntas, déjalas caer un poco a cada lado, solo hasta donde resulte fácil." },
      { seconds: 90, en: "On hands and knees, move slowly between a rounded and a neutral back.", es: "A cuatro patas, alterna despacio entre la espalda redondeada y la espalda neutra." },
      { seconds: 60, en: "Rest on your back again and breathe. Get up by rolling to your side first.", es: "Vuelve a descansar boca arriba y respira. Para levantarte, gira primero de lado." },
    ],
  },
  {
    id: "box-breathing",
    kind: "meditation",
    minutes: 4,
    title: { en: "Box breathing", es: "Respiración cuadrada" },
    intro: { en: "Equal counts in, hold, out and hold. A simple way to steady yourself.", es: "Mismos tiempos para inhalar, retener, exhalar y retener. Una forma sencilla de calmarte." },
    steps: [
      { seconds: 30, en: "Sit comfortably and let your shoulders drop. Breathe normally for a moment.", es: "Siéntate cómodo y deja caer los hombros. Respira con normalidad un momento." },
      { seconds: 90, en: "Breathe in for four, hold for four, breathe out for four, hold for four. Repeat.", es: "Inhala en cuatro, retén en cuatro, exhala en cuatro, retén en cuatro. Repite." },
      { seconds: 90, en: "Keep the rhythm. If holding feels uncomfortable, shorten the holds to two.", es: "Mantén el ritmo. Si retener te resulta incómodo, acorta las pausas a dos." },
      { seconds: 30, en: "Let the counting go and breathe naturally. Notice how you feel.", es: "Deja de contar y respira con naturalidad. Observa cómo te sientes." },
    ],
  },
  {
    id: "longer-exhale",
    kind: "meditation",
    minutes: 5,
    title: { en: "Longer exhale", es: "Exhalación larga" },
    intro: { en: "Breathing out for longer than you breathe in helps many people slow down.", es: "Exhalar durante más tiempo del que inhalas ayuda a mucha gente a bajar el ritmo." },
    steps: [
      { seconds: 60, en: "Sit or lie down. Rest one hand on your chest and one on your belly.", es: "Siéntate o túmbate. Apoya una mano en el pecho y otra en el abdomen." },
      { seconds: 120, en: "Breathe in through the nose for four counts and out through the mouth for six.", es: "Inhala por la nariz en cuatro tiempos y exhala por la boca en seis." },
      { seconds: 90, en: "If it feels easy, stretch the exhale to eight counts.", es: "Si te resulta fácil, alarga la exhalación a ocho tiempos." },
      { seconds: 30, en: "Return to your natural breath before getting up.", es: "Vuelve a tu respiración natural antes de levantarte." },
    ],
  },
  {
    id: "body-scan",
    kind: "meditation",
    minutes: 7,
    title: { en: "Short body scan", es: "Escaneo corporal breve" },
    intro: { en: "Move your attention slowly through the body, without trying to change anything.", es: "Recorre el cuerpo con la atención, despacio y sin intentar cambiar nada." },
    steps: [
      { seconds: 60, en: "Lie down or sit back. Close your eyes if you like and take three slow breaths.", es: "Túmbate o recuéstate. Cierra los ojos si quieres y haz tres respiraciones lentas." },
      { seconds: 75, en: "Notice your feet and legs: warmth, weight, contact with the floor.", es: "Observa los pies y las piernas: el calor, el peso, el contacto con el suelo." },
      { seconds: 75, en: "Move to your hips, belly and lower back. Let them soften with each exhale.", es: "Pasa a la cadera, el abdomen y la zona lumbar. Deja que se suelten con cada exhalación." },
      { seconds: 75, en: "Notice your chest, shoulders, arms and hands.", es: "Observa el pecho, los hombros, los brazos y las manos." },
      { seconds: 75, en: "Notice your neck, jaw, eyes and forehead. Let your jaw hang loose.", es: "Observa el cuello, la mandíbula, los ojos y la frente. Deja la mandíbula suelta." },
      { seconds: 60, en: "Feel the whole body breathing together. Open your eyes when you're ready.", es: "Siente todo el cuerpo respirando a la vez. Abre los ojos cuando quieras." },
    ],
  },
];

export const GENTLE_MAP = new Map(GENTLE_SESSIONS.map((g) => [g.id, g]));
