// Las listas de cuerdas van siempre de la 6ª (grave) a la 1ª (aguda).
const STRINGS = [
  { n: 6, note: 'Mi', letter: 'E', midi: 40 },
  { n: 5, note: 'La', letter: 'A', midi: 45 },
  { n: 4, note: 'Re', letter: 'D', midi: 50 },
  { n: 3, note: 'Sol', letter: 'G', midi: 55 },
  { n: 2, note: 'Si', letter: 'B', midi: 59 },
  { n: 1, note: 'Mi', letter: 'E', midi: 64 },
];

// frets: -1 = no se toca, 0 = al aire. fingers: 1 índice, 2 medio, 3 anular, 4 meñique.
const CHORDS = {
  Em: { name: 'Mi menor', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] },
  Am: { name: 'La menor', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] },
  E: { name: 'Mi mayor', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
  D: { name: 'Re mayor', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
  A: { name: 'La mayor', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] },
  E7: { name: 'Mi séptima', frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0] },
  A7: { name: 'La séptima', frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0] },
  Dm: { name: 'Re menor', frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
  C: { name: 'Do mayor', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
  G: { name: 'Sol mayor', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
  D7: { name: 'Re séptima', frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3] },
  B7: { name: 'Si séptima', frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4] },
  F: { name: 'Fa mayor', frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1] },
  'F#m': { name: 'Fa sostenido menor', frets: [2, 4, 4, 2, 2, 2], fingers: [1, 3, 4, 1, 1, 1] },
  Bm: { name: 'Si menor', frets: [-1, 2, 4, 4, 3, 2], fingers: [0, 1, 3, 4, 2, 1] },
};

// Escala de Do en los primeros trastes. open: qué cuerdas al aire llevan esa nota.
const SCALE = [
  { note: 'Do', letter: 'C', string: 5, fret: 3, finger: 3 },
  { note: 'Re', letter: 'D', string: 4, fret: 0, open: 'Es la nota de la 4ª cuerda al aire.' },
  { note: 'Mi', letter: 'E', string: 4, fret: 2, finger: 2, open: 'Es la nota de la 6ª y la 1ª cuerda al aire.' },
  { note: 'Fa', letter: 'F', string: 4, fret: 3, finger: 3 },
  { note: 'Sol', letter: 'G', string: 3, fret: 0, open: 'Es la nota de la 3ª cuerda al aire.' },
  { note: 'La', letter: 'A', string: 3, fret: 2, finger: 2, open: 'Es la nota de la 5ª cuerda al aire.' },
  { note: 'Si', letter: 'B', string: 2, fret: 0, open: 'Es la nota de la 2ª cuerda al aire.' },
  { note: 'Do', letter: 'C', string: 2, fret: 1, finger: 1 },
];

const PARTS = [
  { name: 'Clavijas', x: 62, y: 72, text: 'Se giran para tensar o aflojar cada cuerda. Con ellas afinás.' },
  { name: 'Cejuela', x: 110, y: 72, text: 'La pieza ranurada donde termina el mástil. En los diagramas es la línea gruesa de arriba.' },
  { name: 'Trastes', x: 185, y: 72, text: 'Las barritas de metal. También se llama traste al espacio entre dos barritas, donde pisás.' },
  { name: 'Mástil', x: 265, y: 158, text: 'La parte larga donde la mano izquierda pisa las cuerdas.' },
  { name: 'Boca', x: 410, y: 115, text: 'Por acá sale el sonido. La mano derecha toca cerca de esta zona.' },
  { name: 'Puente', x: 505, y: 115, text: 'Sujeta las cuerdas al cuerpo y le pasa la vibración a la madera.' },
];

const text = (title, html) => ({ type: 'text', title, html });
const choice = (title, options, why, sound) => ({ type: 'choice', title, options, why, sound }); // la primera opción es la correcta

function chordLesson(key, { summary, html, tips, extra }) {
  const c = CHORDS[key];
  return {
    id: 'acorde-' + key.replace('#', 's'), title: `${key}, ${c.name}`, summary, chord: key,
    steps: [
      { type: 'chord', title: `Así se arma ${key}`, chord: key, html },
      { type: 'chord', title: 'Revisá cuerda por cuerda', chord: key, slow: true, html: `<p>Armá el acorde en tu guitarra y tocá las cuerdas de a una. Compará con el sonido de acá.</p><ul>${tips.map(t => `<li>${t}</li>`).join('')}</ul>` },
      { type: 'build', title: `Armá ${key} de memoria`, chord: key },
      { type: 'listen', title: `Tocá ${key} y te escucho`, chord: key },
      ...extra,
    ],
  };
}

// Compases con notas [cuerda, traste, tiempos], como los pide la tablatura.
const plainBars = bars => {
  const starts = [];
  let at = 0;
  bars.forEach(b => { starts.push(at); at += b.length; });
  const notes = bars.flat();
  return { notes: notes.map(([s, f]) => [s, f]), beats: notes.map(n => n[2]), starts };
};

// Himno a la alegría: lo usan la lección y la sección Canciones.
const ODE_A = [[[1, 0, 1], [1, 0, 1], [1, 1, 1], [1, 3, 1]], [[1, 3, 1], [1, 1, 1], [1, 0, 1], [2, 3, 1]], [[2, 1, 1], [2, 1, 1], [2, 3, 1], [1, 0, 1]]];
const ODE_END = [[2, 3, 1.5], [2, 1, .5], [2, 1, 2]];
const ODE = [
  ...ODE_A, [[1, 0, 1.5], [2, 3, .5], [2, 3, 2]],
  ...ODE_A, ODE_END,
  [[2, 3, 1], [2, 3, 1], [1, 0, 1], [2, 1, 1]], [[2, 3, 1], [1, 0, .5], [1, 1, .5], [1, 0, 1], [2, 1, 1]],
  [[2, 3, 1], [1, 0, .5], [1, 1, .5], [1, 0, 1], [2, 3, 1]], [[2, 1, 1], [2, 3, 1], [3, 0, 2]],
  ...ODE_A, ODE_END,
];
const odeTab = (from, to) => ({ ...plainBars(ODE.slice(from - 1, to)), ms: 650, real: 500 });

const LEVELS = [
  { title: 'Conocé tu guitarra', lessons: [
    { id: 'partes', title: 'Las partes y la postura', summary: 'Qué es cada cosa y cómo sentarte', steps: [
      { type: 'parts', title: 'Las partes de la guitarra' },
      text('Sentate cómodo', `<p>Una buena postura evita dolores y hace que los dedos lleguen mejor.</p><ul><li>Sentate en una silla sin apoyabrazos, con la espalda derecha.</li><li>Apoyá la curva de la guitarra sobre el muslo derecho.</li><li>El antebrazo derecho descansa sobre el borde del cuerpo.</li><li>El pulgar izquierdo va detrás del mástil, sin apretar.</li></ul><p class="soft">¿Sos zurdo y usás guitarra para zurdos? Invertí izquierda y derecha en todas las lecciones.</p>`),
      choice('¿Qué girás para afinar una cuerda?', ['Las clavijas', 'El puente', 'Los trastes'], 'Cada clavija controla la tensión de una cuerda.'),
      choice('¿Para qué sirve la mano izquierda?', ['Para pisar las cuerdas en el mástil', 'Para rasguear cerca de la boca', 'Para sostener el peso de la guitarra'], 'La izquierda pisa, la derecha hace sonar. El peso lo sostienen la pierna y el antebrazo.'),
    ] },
    { id: 'cuerdas', title: 'Las seis cuerdas', summary: 'Sus números, sus nombres y cómo suenan', steps: [
      { type: 'strings', title: 'Escuchá cada cuerda', html: '<p>Se cuentan desde la más fina: la 1ª es la más aguda y la 6ª la más gruesa y grave. Tocalas acá para escucharlas.</p><p class="soft">¿No suena? Subí el volumen y sacá el modo silencio del celular.</p>' },
      text('Dos formas de nombrarlas', '<p>Vas a ver las notas escritas con letras en casi todas las canciones. Es la misma nota con otro nombre:</p><p><strong>Do = C, Re = D, Mi = E, Fa = F, Sol = G, La = A, Si = B</strong></p><p>De la 6ª a la 1ª: Mi, La, Re, Sol, Si, Mi. Decilo en voz alta mientras las tocás en tu guitarra.</p>'),
      { type: 'scale', title: 'Do, re, mi, fa, sol, la, si', html: '<p>Son las siete notas de la escala. Después de Si vuelve a empezar en Do, más agudo. Tocá cada una para escucharla.</p>' },
      text('¿Por qué las cuerdas no van en ese orden?', '<p>Porque saltean notas. De una cuerda a la siguiente se avanzan cuatro, contando la de salida:</p><p><strong>Mi</strong>, Fa, Sol, <strong>La</strong>, Si, Do, <strong>Re</strong>, Mi, Fa, <strong>Sol</strong></p><p>La excepción es de Sol a Si, que son tres. Con estos saltos los acordes quedan más cómodos para la mano.</p><p>¿Y Do y Fa? Ninguna cuerda al aire los tiene: aparecen cuando pisás. Ya los vas a encontrar.</p>'),
      choice('¿Qué nota viene después de Mi en la escala?', ['Fa', 'Sol', 'La'], 'Do, re, mi, fa, sol, la, si. En las cuerdas, en cambio, después de Mi viene La.'),
      choice('¿Cuál es la cuerda más gruesa?', ['La 6ª', 'La 1ª', 'La 3ª'], 'La 6ª es la más gruesa y la más grave.'),
      choice('¿Qué nota es la 5ª cuerda?', ['La (A)', 'Re (D)', 'Sol (G)'], 'De grave a agudo: Mi, La, Re, Sol, Si, Mi.'),
      choice('Escuchá. ¿Qué cuerda sonó?', ['La 6ª, grave', 'La 1ª, aguda'], 'Ese sonido grave es la 6ª al aire.', { midi: 40 }),
    ] },
    { id: 'afinar', title: 'Afinar', summary: 'Dejá la guitarra lista para tocar', steps: [
      text('Afiná siempre antes de tocar', '<p>Con la guitarra desafinada, un acorde bien armado suena mal igual.</p><ul><li>Si tu cuerda suena <strong>más grave</strong> que la referencia, tensala.</li><li>Si suena <strong>más aguda</strong>, aflojala.</li><li>Girá la clavija de a poco y mientras la cuerda suena.</li></ul><p>No sigas tensando una cuerda que ya pasó la nota: se puede cortar.</p>'),
      { type: 'strings', loop: true, title: 'Afiná con esta referencia', html: '<p>Elegí una cuerda. La nota se repite hasta que la vuelvas a tocar. Ajustá la tuya hasta que suenen igual.</p>' },
      { type: 'tuner', title: 'Comprobalo con el micrófono', html: '<p>El afinador escucha tu guitarra y te dice si te falta tensar o aflojar. Lo tenés siempre a mano en el menú.</p>' },
      choice('Tu cuerda suena más grave que la referencia. ¿Qué hacés?', ['La tenso', 'La aflojo', 'Cambio de cuerda'], 'Más tensión da un sonido más agudo.'),
    ] },
  ] },
  { title: 'Leer lo que vas a tocar', lessons: [
    { id: 'dedos', title: 'Trastes y dedos', summary: 'Dónde pisar y con qué dedo', steps: [
      text('Cada dedo tiene un número', '<p>En la mano izquierda:</p><ul><li><strong>1</strong> índice</li><li><strong>2</strong> medio</li><li><strong>3</strong> anular</li><li><strong>4</strong> meñique</li></ul><p>El pulgar no se numera: va detrás del mástil.</p>'),
      text('Pisá cerca de la barrita', '<p>Apoyá la punta del dedo justo antes de la barrita de metal, del lado de la cejuela. Ahí hace falta menos fuerza y la cuerda no zumba.</p><p>Al principio molestan las yemas. Es normal: practicá ratos cortos y pará si duele.</p>'),
      { type: 'find', title: 'Encontrá la posición', targets: [[6, 1], [2, 1], [5, 2], [1, 3], [3, 2]] },
      choice('¿Qué dedo es el 3?', ['El anular', 'El medio', 'El meñique'], 'Índice 1, medio 2, anular 3, meñique 4.'),
    ] },
    { id: 'diagramas', title: 'Diagramas de acordes', summary: 'El dibujo que vas a ver en todos lados', steps: [
      { type: 'chord', title: 'El mástil, parado y de frente', chord: 'Am', html: '<p>Un acorde son varias notas que suenan juntas. El diagrama te dice cómo armarlo:</p><ul><li>Las líneas verticales son las cuerdas, con la 6ª a la izquierda.</li><li>Los puntos dicen dónde pisar y el número, con qué dedo.</li><li><strong>○</strong> es una cuerda al aire: suena sin pisarla.</li><li><strong>×</strong> es una cuerda que no se toca.</li></ul>' },
      choice('¿Qué significa la × sobre una cuerda?', ['Que no se toca', 'Que suena al aire', 'Que se pisa con el pulgar'], '× no se toca, ○ suena al aire.'),
      choice('En un diagrama, ¿qué cuerda está más a la izquierda?', ['La 6ª, la gruesa', 'La 1ª, la fina'], 'Es como mirar la guitarra parada y de frente.'),
    ] },
    { id: 'tablatura', title: 'Tablatura', summary: 'La escala y tu primera melodía', steps: [
      { type: 'tab', title: 'La escala en tablatura', html: '<p>La tablatura tiene seis líneas, una por cuerda, con la <strong>1ª arriba</strong>. El número es el traste; 0 es al aire. Se lee de izquierda a derecha.</p><p>Esto que ves es do, re, mi, fa, sol, la, si, do.</p>', notes: SCALE.map(n => [n.string, n.fret]), beats: SCALE.map(() => 1) },
      { type: 'scale', positions: true, title: 'Ahora tocala vos', html: '<p>Elegí una nota y mirá dónde va. El número del dedo coincide con el del traste.</p>' },
      { type: 'tab', title: 'Himno a la alegría', html: '<p>Tu primera melodía. Usa solo la 1ª y la 2ª cuerda.</p><p>Escuchala y después probala en tu guitarra, sin apuro.</p>', notes: [[1,0],[1,0],[1,1],[1,3],[1,3],[1,1],[1,0],[2,3],[2,1],[2,1],[2,3],[1,0],[1,0],[2,3],[2,3]], beats: [1,1,1,1,1,1,1,1,1,1,1,1,1.5,.5,2] },
      choice('Hay un 3 en la línea de arriba. ¿Qué tocás?', ['1ª cuerda, traste 3', '6ª cuerda, traste 3', '3ª cuerda al aire'], 'La línea de arriba es la 1ª cuerda y el número es el traste.'),
      choice('¿Y un 0?', ['La cuerda al aire', 'Un silencio', 'La cuerda no se toca'], 'Traste 0 es la cuerda sin pisar.'),
    ] },
  ] },
  { title: 'Tus primeros cinco acordes', lessons: [
    chordLesson('Em', { summary: 'Dos dedos y suenan las seis cuerdas',
      html: '<p>El más amable para empezar: dedos 2 y 3 juntos en el traste 2. Rasgueá las seis cuerdas hacia abajo.</p>',
      tips: ['Si una cuerda zumba, acercá el dedo a la barrita.', 'Si suena apagada, puede que otro dedo la esté rozando. Curvá más los dedos.'],
      extra: [choice('¿Cuántas cuerdas se rasguean en Em?', ['Las seis', 'Cinco', 'Cuatro'], 'Em no tiene ninguna ×.')] }),
    chordLesson('Am', { summary: 'Tu primer cambio de acorde',
      html: '<p>Los dedos 2 y 3 siguen juntos en el traste 2, una cuerda más abajo que en Em. Sumás el índice en la 2ª cuerda. Rasgueá desde la 5ª.</p>',
      tips: ['La 1ª cuerda tiene que sonar al aire: que el índice no la toque.', 'Evitá la 6ª cuerda al rasguear.'],
      extra: [{ type: 'pair', title: 'Cambiá entre Em y Am', chords: ['Em', 'Am'], html: '<p>Mové los dedos 2 y 3 juntos, como un bloque. Un rasgueo por tiempo, cuatro por acorde. Si no llegás, practicá el cambio más lento por tu cuenta.</p>' }] }),
    chordLesson('E', { summary: 'De menor a mayor con un dedo',
      html: '<p>Es Em más el índice en el traste 1 de la 3ª cuerda. También es la forma de Am corrida una cuerda hacia las gruesas.</p>',
      tips: ['Escuchá la 3ª cuerda: es la que cambia el color del acorde.', 'Suenan las seis cuerdas.'],
      extra: [
        { type: 'pair', title: 'Compará Em y E', chords: ['Em', 'E'], html: '<p>Los acordes mayores suelen sonar más luminosos y los menores más melancólicos. La <strong>m</strong> indica menor.</p>' },
        choice('Escuchá. ¿Cuál sonó?', ['E, mayor', 'Em, menor'], 'Era Mi mayor, el más luminoso.', { chord: 'E' }) ] }),
    chordLesson('D', { summary: 'Un triángulo en las cuerdas finas',
      html: '<p>Los tres dedos forman un triángulo. Rasgueá solo desde la 4ª cuerda.</p>',
      tips: ['Curvá el anular para que no apague la 1ª cuerda.', 'Rasgueá corto: solo cuatro cuerdas.'],
      extra: [choice('¿Desde qué cuerda rasgueás D?', ['Desde la 4ª', 'Desde la 5ª', 'Desde la 6ª'], 'La 6ª y la 5ª llevan ×.')] }),
    chordLesson('A', { summary: 'Tres dedos en fila',
      html: '<p>Los dedos 1, 2 y 3 van en fila en el traste 2. Entran apretados: es normal. Rasgueá desde la 5ª.</p>',
      tips: ['No todos los dedos van a quedar pegados a la barrita. Buscá que las tres notas suenen limpias.', 'La 1ª cuerda suena al aire.'],
      extra: [
        { type: 'pair', title: 'Cambiá entre A y D', chords: ['A', 'D'], html: '<p>Con estos dos acordes ya podés acompañar canciones sencillas.</p>' },
        choice('¿Cuál de estos acordes es menor?', ['Am', 'A', 'D'], 'La m minúscula indica menor.') ] }),
  ] },
  { title: 'Tu primera canción completa', lessons: [
    // El id es de la canción que estaba antes acá. No cambiarlo: borraría el progreso guardado.
    { id: 'romance', title: 'Himno a la alegría', summary: 'La melodía que ya empezaste, ahora entera', steps: [
      { type: 'tab', title: 'Primero, el tema', ...odeTab(1, 8), html: '<p>El comienzo ya lo tocaste en la lección de tablatura. Son dos frases casi iguales: solo cambia el final.</p><p>El dedo coincide con el traste: índice en el 1, anular en el 3. Las líneas verticales separan los compases, de cuatro tiempos cada uno.</p>' },
      { type: 'tab', title: 'Ahora, el medio', ...odeTab(9, 12), html: '<p>Acá hay dos notas rápidas seguidas, 0 y 1 en la 1ª cuerda. Practicalas solas antes de tocar la parte entera.</p>' },
      { type: 'tab', title: 'La canción completa', ...odeTab(1, 16), html: '<p>El final repite la segunda frase del tema, así que ya sabés todo. Tocala lento y sin parar, aunque se te escape alguna nota.</p><p>Cuando te salga, buscala en <strong>Canciones</strong>: ahí la app te escucha y te da púas.</p>' },
      choice('La última nota del medio es un 0 en la 3ª línea. ¿Qué tocás?', ['La 3ª cuerda al aire', 'La 1ª cuerda, traste 3', 'La 4ª cuerda al aire'], 'Es Sol, la única nota de la canción fuera de las dos primeras cuerdas.'),
    ] },
  ] },
  { title: 'Más acordes', lessons: [
    chordLesson('E7', { summary: 'Un E con un dedo menos',
      html: '<p>Armá E y levantá el anular: la 4ª cuerda queda al aire. Rasgueá las seis.</p><p>El <strong>7</strong> se lee “séptima”. Estos acordes suenan a que falta algo: piden pasar a otro.</p>',
      tips: ['Que el medio no roce la 4ª cuerda: tiene que sonar al aire.', 'La 4ª cuerda es la que le da el color de séptima. Escuchala sola.'],
      extra: [{ type: 'pair', title: 'Cambiá entre E7 y Am', chords: ['E7', 'Am'], html: '<p>Escuchá cómo E7 deja tensión y Am la resuelve. El medio y el índice se mudan juntos, una cuerda hacia las finas.</p>' }] }),
    chordLesson('A7', { summary: 'Dos dedos y una cuerda al aire en el medio',
      html: '<p>Es A sin el dedo del centro: la 3ª cuerda queda al aire. Usá el medio en la 4ª y el anular en la 2ª. Rasgueá desde la 5ª.</p>',
      tips: ['Curvá los dos dedos: la 3ª cuerda suena entre ellos.', 'Evitá la 6ª cuerda al rasguear.'],
      extra: [{ type: 'pair', title: 'Cambiá entre A7 y D', chords: ['A7', 'D'], html: '<p>A7 pide ir a D. Acordate de rasguear D solo desde la 4ª cuerda.</p>' }] }),
    chordLesson('Dm', { summary: 'La versión melancólica de D',
      html: '<p>Como D, pero la 1ª cuerda se pisa en el traste 1, con el índice. El medio va en la 3ª y el anular en la 2ª. Rasgueá desde la 4ª.</p>',
      tips: ['Que el anular no apague la 1ª cuerda.', 'Rasgueá corto: solo cuatro cuerdas.'],
      extra: [
        { type: 'pair', title: 'Cambiá entre Dm y A7', chords: ['Dm', 'A7'], html: '<p>Cambian todos los dedos. Practicá primero sin rasguear: armá uno, soltá, armá el otro.</p>' },
        choice('Escuchá. ¿Cuál sonó?', ['Dm, menor', 'D, mayor'], 'Era Re menor, el más melancólico.', { chord: 'Dm' }) ] }),
    chordLesson('C', { summary: 'Una escalera de tres dedos',
      html: '<p>Los dedos bajan en escalera: anular en la 5ª, medio en la 4ª, índice en la 2ª. Rasgueá desde la 5ª.</p>',
      tips: ['La 3ª y la 1ª suenan al aire: apoyá solo las puntas de los dedos.', 'Si el anular no llega, adelantá un poco la muñeca.'],
      extra: [{ type: 'pair', title: 'Cambiá entre C y Am', chords: ['C', 'Am'], html: '<p>El índice y el medio se quedan quietos. Solo se mueve el anular, de la 5ª cuerda a la 3ª.</p>' }] }),
    chordLesson('G', { summary: 'De punta a punta, las seis cuerdas',
      html: '<p>El índice va en la 5ª, el medio en la 6ª y el anular en la 1ª. Las tres del medio suenan al aire. Rasgueá las seis.</p>',
      tips: ['Apoyá primero el medio y el índice, y después estirá el anular.', 'Si la 4ª suena apagada, curvá más el índice.'],
      extra: [
        { type: 'pair', title: 'Cambiá entre C y G', chords: ['C', 'G'], html: '<p>Este cambio aparece en muchísimas canciones. Así, un compás de cada uno, acompañás el comienzo del Himno a la alegría mientras alguien toca la melodía.</p>' },
        choice('¿Qué acorde usa las seis cuerdas?', ['G', 'C', 'Dm'], 'G no tiene ninguna ×. C se rasguea desde la 5ª y Dm desde la 4ª.') ] }),
  ] },
  { title: 'Un poco más de desafío', lessons: [
    chordLesson('D7', { summary: 'El triángulo de D, dado vuelta',
      html: '<p>El índice va en la 2ª cuerda, traste 1. El medio y el anular, en el traste 2, a cada lado. Rasgueá desde la 4ª.</p>',
      tips: ['Curvá el índice para que no toque la 1ª ni la 3ª.', 'Rasgueá corto: solo cuatro cuerdas.'],
      extra: [{ type: 'pair', title: 'Cambiá entre D7 y G', chords: ['D7', 'G'], html: '<p>D7 pide ir a G. El anular se queda en la 1ª cuerda: deslizalo del traste 2 al 3 sin levantarlo.</p>' }] }),
    chordLesson('B7', { summary: 'El primero con los cuatro dedos',
      html: '<p>Entra el meñique, en la 1ª cuerda. El medio, el anular y el meñique van en el traste 2, y el índice en el 1. La 2ª suena al aire. Rasgueá desde la 5ª.</p>',
      tips: ['Armá primero el medio y el índice, y después sumá los otros dos.', 'El meñique tiene menos fuerza: acercalo bien a la barrita.'],
      extra: [{ type: 'pair', title: 'Cambiá entre B7 y E', chords: ['B7', 'E'], html: '<p>El medio está en el mismo lugar en los dos acordes. Dejalo apoyado y mové el resto alrededor.</p>' }] }),
    chordLesson('F', { summary: 'Tu primera cejilla, en chiquito',
      html: '<p>El índice se acuesta y pisa dos cuerdas a la vez, la 1ª y la 2ª. Eso es una <strong>cejilla</strong>. El medio va en la 3ª y el anular en la 4ª. Rasgueá desde la 4ª.</p><p>Cuesta al principio: es normal que tarde unas semanas. Mientras tanto, podés dejar la 1ª al aire. Es otro acorde, Fmaj7, pero suele servir de reemplazo.</p>',
      tips: ['Girá un poco el índice hacia el costado: ahí es más firme.', 'Tocá solas la 1ª y la 2ª hasta que suenen las dos.'],
      extra: [
        { type: 'pair', title: 'Cambiá entre F y C', chords: ['F', 'C'], html: '<p>El índice ya está sobre la 2ª cuerda: para ir a C, levantá la parte que pisa la 1ª. El medio y el anular pasan una cuerda hacia las gruesas.</p>' },
        choice('¿Qué es una cejilla?', ['Un dedo que pisa varias cuerdas', 'Tocar las cuerdas de a una', 'Una cuerda que no se toca'], 'El índice se acuesta y pisa varias cuerdas a la vez.') ] }),
  ] },
  { title: 'La cejilla completa', lessons: [
    chordLesson('F#m', { summary: 'El índice pisa las seis cuerdas',
      html: '<p>Es el dibujo de Em corrido dos trastes, con el índice haciendo de cejuela. El <strong>#</strong> se lee “sostenido”: la nota un traste más arriba.</p><p>Acostá el índice en el traste 2, y después sumá el anular y el meñique en el 4. Rasgueá las seis.</p>',
      tips: ['El índice va pegado a la barrita y un poco de costado.', 'Hacé fuerza con el peso del brazo hacia atrás, no apretando el pulgar.', 'Si te duele la mano, pará y seguí otro día.'],
      extra: [{ type: 'pair', title: 'Cambiá entre F#m y E', chords: ['F#m', 'E'], html: '<p>Soltá la mano en E: ese descanso es parte de la práctica.</p>' }] }),
    chordLesson('Bm', { summary: 'El dibujo de Am, con cejilla',
      html: '<p>Es Am corrido dos trastes. El índice pisa de la 5ª a la 1ª en el traste 2. Rasgueá desde la 5ª.</p>',
      tips: ['Armá primero medio, anular y meñique, como en Am, y al final apoyá el índice.', 'Escuchá la 1ª cuerda: es la que más se escapa de la cejilla.'],
      extra: [{ type: 'pair', title: 'Cambiá entre Bm y A', chords: ['Bm', 'A'], html: '<p>Un acorde con cejilla y uno sin. Buscá que el cambio sea parejo, aunque sea lento.</p>' }] }),
    { id: 'mover', title: 'Un dibujo, doce acordes', summary: 'Correr la cejilla por todo el mástil', steps: [
      text('La cejilla se muda entera', '<p>El dibujo de F#m no cambia si lo corrés: cambia el nombre. Lo decide la nota que pisa el índice en la 6ª cuerda:</p><p><strong>Traste 1 Fa, 3 Sol, 5 La, 7 Si, 8 Do, 10 Re</strong></p><p>Con el dibujo de Bm manda la 5ª cuerda:</p><p><strong>Traste 2 Si, 3 Do, 5 Re, 7 Mi, 8 Fa, 10 Sol</strong></p>'),
      { type: 'pair', title: 'Un traste más arriba', chords: ['F#m', 'Gm'], html: '<p>Es la misma mano, corrida un traste. Aflojá la presión para deslizar, sin despegar los dedos.</p>' },
      choice('Con el dibujo de F#m, ¿en qué traste está Am?', ['En el 5', 'En el 3', 'En el 7'], 'En el traste 5 de la 6ª cuerda está La.'),
      text('Tenés toda la biblioteca', '<p>En <strong>Acordes</strong> hay cientos más, ordenados por dificultad: cada uno con su diagrama y su sonido. El micrófono te dice si te salió y lo tilda en tu lista.</p><p>No hace falta saberlos todos. Buscá los que te pida cada canción.</p>'),
    ] },
  ] },
];
const LESSONS = LEVELS.flatMap(l => l.lessons);

// Orden de las lecciones dentro del link de progreso. Las nuevas se agregan al final:
// cambiar el orden rompe los links que la gente ya guardó.
const PROGRESS_ORDER = ['partes', 'cuerdas', 'afinar', 'dedos', 'diagramas', 'tablatura', 'acorde-Em', 'acorde-Am', 'acorde-E', 'acorde-D', 'acorde-A', 'romance',
  'acorde-E7', 'acorde-A7', 'acorde-Dm', 'acorde-C', 'acorde-G', 'acorde-D7', 'acorde-B7', 'acorde-F', 'acorde-Fsm', 'acorde-Bm', 'mover'];
