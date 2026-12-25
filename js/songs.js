// Canciones de dominio público. Cada nota es [cuerda, traste, tiempos].
const melody = (...bars) => bars;
const ODE_A = [[[1, 0, 1], [1, 0, 1], [1, 1, 1], [1, 3, 1]], [[1, 3, 1], [1, 1, 1], [1, 0, 1], [2, 3, 1]], [[2, 1, 1], [2, 1, 1], [2, 3, 1], [1, 0, 1]]];
const ODE_END = [[2, 3, 1.5], [2, 1, .5], [2, 1, 2]];
const NIGHT_A = [[[3, 0, 1.5], [3, 2, .5], [3, 0, 1]], [[4, 2, 3]]];
const NIGHT_B = [[[3, 2, 2], [3, 2, 1]], [[2, 1, 1.5], [2, 0, .5], [3, 2, 1]], ...NIGHT_A];

// Las dos notitas de “cum-ple” no son parejas: la primera dura el doble.
const LONG = 2 / 3, SHORT = 1 / 3;

// ms: duración de un tiempo para practicar. real: la de la canción como se toca siempre.
// bars: un compás por elemento. Si el primero es más corto, la canción arranca antes del tiempo fuerte.
// parts: [título, primer compás, último compás, indicaciones].
const SONGS = [
  {
    id: 'alegria', title: 'Himno a la alegría', by: 'Ludwig van Beethoven', level: 'La más fácil', ms: 650, real: 500,
    about: 'Casi todas las notas van seguidas, así que la mano se mueve poco.',
    bars: melody(
      ...ODE_A, [[1, 0, 1.5], [2, 3, .5], [2, 3, 2]],
      ...ODE_A, ODE_END,
      [[2, 3, 1], [2, 3, 1], [1, 0, 1], [2, 1, 1]], [[2, 3, 1], [1, 0, .5], [1, 1, .5], [1, 0, 1], [2, 1, 1]],
      [[2, 3, 1], [1, 0, .5], [1, 1, .5], [1, 0, 1], [2, 3, 1]], [[2, 1, 1], [2, 3, 1], [3, 0, 2]],
      ...ODE_A, ODE_END),
    parts: [
      ['El tema', 1, 8, '<p>Son dos frases casi iguales: solo cambia el final. El dedo coincide con el traste: índice en el 1, anular en el 3.</p>'],
      ['El medio', 9, 12, '<p>Acá hay dos notas rápidas seguidas, 0 y 1 en la 1ª cuerda. La última nota es la 3ª cuerda al aire.</p>'],
      ['El final', 13, 16, '<p>Vuelve la segunda frase del tema. Si te sale la primera parte, esta ya la sabés.</p>'],
    ],
  },
  {
    id: 'cumple', title: 'Feliz cumpleaños', by: 'Mildred y Patty Hill', level: 'Fácil', ms: 700, real: 545,
    about: 'Cuatro frases cortas. La vas a usar toda la vida.',
    bars: melody(
      [[3, 0, LONG], [3, 0, SHORT]], [[3, 2, 1], [3, 0, 1], [2, 1, 1]], [[2, 0, 2], [3, 0, LONG], [3, 0, SHORT]],
      [[3, 2, 1], [3, 0, 1], [2, 3, 1]], [[2, 1, 2], [3, 0, LONG], [3, 0, SHORT]],
      [[1, 3, 1], [1, 0, 1], [2, 1, 1]], [[2, 0, 1], [3, 2, 1], [1, 1, LONG], [1, 1, SHORT]],
      [[1, 0, 1], [2, 1, 1], [2, 3, 1]], [[2, 1, 3]]),
    parts: [
      ['Las dos primeras frases', 1, 5, '<p>Las dos empiezan igual, con la 3ª cuerda al aire. En la segunda, la nota más alta sube un poco más.</p>'],
      ['Las dos últimas', 6, 9, '<p>Arranca en la nota más aguda de la canción: 1ª cuerda, traste 3, con el anular.</p>'],
    ],
  },
  {
    id: 'noche', title: 'Noche de paz', by: 'Franz Xaver Gruber', level: 'Intermedia', ms: 750, real: 650,
    about: 'Es lenta, pero salta entre cinco cuerdas.',
    bars: melody(
      ...NIGHT_A, ...NIGHT_A,
      [[2, 3, 2], [2, 3, 1]], [[2, 0, 3]], [[2, 1, 2], [2, 1, 1]], [[3, 0, 3]],
      ...NIGHT_B, ...NIGHT_B,
      [[2, 3, 2], [2, 3, 1]], [[1, 1, 1.5], [2, 3, .5], [2, 0, 1]], [[2, 1, 3]], [[1, 0, 3]],
      [[2, 1, 1], [3, 0, 1], [4, 2, 1]], [[3, 0, 1.5], [4, 3, .5], [4, 0, 1]], [[5, 3, 3]]),
    parts: [
      ['El comienzo', 1, 8, '<p>Son tres tiempos por compás. Dejá sonar las notas largas y aprovechá para preparar el dedo siguiente.</p>'],
      ['El medio', 9, 16, '<p>Una frase que se repite dos veces. El final ya lo conocés: es igual al comienzo.</p>'],
      ['El final', 17, 23, '<p>La parte más linda y la más difícil: sube hasta la 1ª cuerda y baja hasta la 5ª. Practicala lento.</p>'],
    ],
  },
  {
    id: 'romance', title: 'Romance anónimo', by: 'Anónimo', level: 'Llega hasta el traste 12', ms: 750, real: 640,
    about: 'Solo la melodía, toda en la 1ª cuerda.',
    bars: ROMANCE.map(([m]) => m.map(f => [1, f, 3 / m.length])),
    parts: [
      ['La primera mitad', 1, 8, '<p>Podés tocarla con un solo dedo, deslizándolo. Mirá el traste al que vas, no el dedo.</p>'],
      ['La segunda mitad', 9, 16, '<p>Arranca en el traste 7 y va bajando hasta la cuerda al aire. El 11 es el único salto largo.</p>'],
    ],
  },
];

// Orden de las canciones dentro del link de progreso. Las nuevas se agregan al final.
const SONG_ORDER = ['alegria', 'cumple', 'noche', 'romance'];
