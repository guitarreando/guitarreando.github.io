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
    id: 'acorde-' + key, title: `${key}, ${c.name}`, summary, chord: key,
    steps: [
      { type: 'chord', title: `Así se arma ${key}`, chord: key, html },
      { type: 'chord', title: 'Revisá cuerda por cuerda', chord: key, slow: true, html: `<p>Armá el acorde en tu guitarra y tocá las cuerdas de a una. Compará con el sonido de acá.</p><ul>${tips.map(t => `<li>${t}</li>`).join('')}</ul>` },
      { type: 'build', title: `Armá ${key} de memoria`, chord: key },
      ...extra,
    ],
  };
}

// Romance anónimo, primera parte. Por compás: melodía en la 1ª cuerda, bajo, y trastes de la 2ª y la 3ª.
const EM = { bass: [6, 0], second: 0, third: 0 };
const AM5 = { bass: [5, 0], second: 5, third: 5 };
const B7 = { bass: [6, 7], second: 7, third: 8 };
const B7LOW = { bass: [5, 2], second: 0, third: 2 };
const ROMANCE = [
  [[7, 7, 7], EM], [[7, 5, 3], EM], [[3, 2, 0], EM], [[0, 3, 7], EM],
  [[12, 12, 12], EM], [[12, 10, 8], EM], [[8, 7, 5], AM5], [[5, 7, 8], AM5],
  [[7, 8, 7], B7], [[11, 8, 7], B7], [[7, 5, 3], EM], [[3, 2, 0], EM],
  [[2, 2, 2], B7LOW], [[2, 3, 2], B7LOW], [[0, 0, 0], EM], [[0], EM],
];
const romanceMelody = {
  notes: ROMANCE.flatMap(([melody]) => melody.map(f => [1, f])),
  beats: ROMANCE.flatMap(([melody]) => melody.map(() => 3 / melody.length)),
  bar: 3, ms: 750, real: 640,
};
// Cada tiempo se reparte en tres: melodía (con el bajo en el primero), 2ª y 3ª cuerda.
function romanceArpeggio(from, to) {
  const notes = [], beats = [];
  ROMANCE.slice(from - 1, to).forEach(([melody, c]) => {
    if (melody.length === 1) { notes.push([[1, melody[0]], [2, c.second], [3, c.third], c.bass]); beats.push(3); return; }
    melody.forEach((f, i) => {
      notes.push(i ? [1, f] : [[1, f], c.bass], [2, c.second], [3, c.third]);
      beats.push(1 / 3, 1 / 3, 1 / 3);
    });
  });
  return { notes, beats, bar: 9, ms: 900, real: 640, soft: true };
}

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
    { id: 'romance', title: 'Romance anónimo', summary: 'Un clásico de la guitarra, de la melodía al arpegio', steps: [
      { type: 'tab', title: 'Primero, solo la melodía', ...romanceMelody, html: '<p>Esta es la primera parte, y su melodía va entera en la 1ª cuerda. Podés tocarla con un solo dedo, deslizándolo de un traste a otro.</p><p>Son tres tiempos por compás. Las líneas verticales separan los compases.</p>' },
      { type: 'tab', title: 'Sumá el arpegio', ...romanceArpeggio(1, 6), html: '<p>Tocar en arpegio es hacer sonar las cuerdas de a una. En cada tiempo van tres notas parejas con la mano derecha:</p><ul><li>Anular en la 1ª, medio en la 2ª, índice en la 3ª.</li><li>El pulgar toca la 6ª al aire en el primer tiempo de cada compás.</li></ul><p>En estos seis compases la mano izquierda solo pisa la 1ª cuerda. Practicalos hasta que salgan parejos.</p>' },
      { type: 'tab', title: 'La primera parte completa', ...romanceArpeggio(1, 16), html: '<p>Del compás 7 al 10 hace falta <strong>cejilla</strong>: el índice acostado pisa varias cuerdas a la vez, en el traste 5 y después en el 7. Todavía no la vimos y lleva tiempo.</p><p>Mientras tanto, en esos compases tocá solo la melodía.</p>' },
      choice('En este arpegio, ¿en qué orden tocás las cuerdas?', ['1ª, 2ª, 3ª', '3ª, 2ª, 1ª', '6ª, 5ª, 4ª'], 'Melodía en la 1ª, después 2ª y 3ª. El bajo suena junto con la primera nota del compás.'),
    ] },
  ] },
];
const LESSONS = LEVELS.flatMap(l => l.lessons);

// Orden de las lecciones dentro del link de progreso. Las nuevas se agregan al final:
// cambiar el orden rompe los links que la gente ya guardó.
const PROGRESS_ORDER = ['partes', 'cuerdas', 'afinar', 'dedos', 'diagramas', 'tablatura', 'acorde-Em', 'acorde-Am', 'acorde-E', 'acorde-D', 'acorde-A', 'romance'];
