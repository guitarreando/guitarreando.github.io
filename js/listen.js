// Oído para melodías: convierte el sonido en notas y las compara con la canción.

// Cuánto suena cada semitono, de Do grave a Mi agudo, sumando sus primeros armónicos.
const LOWEST = 48, HIGHEST = 77;
function spectrum(samples, sampleRate) {
  const n = samples.length, list = [];
  const force = freq => {
    const k = 2 * Math.cos(2 * Math.PI * freq / sampleRate);
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) { const c = samples[i] * (.5 - .5 * Math.cos(2 * Math.PI * i / n)) + k * a - b; b = a; a = c; }
    return Math.sqrt(Math.max(0, a * a + b * b - k * a * b));
  };
  for (let m = LOWEST; m <= HIGHEST; m++) {
    const f = 440 * 2 ** ((m - 69) / 12);
    list.push([1, 2, 3].map(h => force(f * h)));
  }
  return list;
}
// La nota que más creció con el golpe. Sirve cuando otras cuerdas siguen sonando y tapan la altura.
function newest(before, after) {
  let best = null, top = 0;
  after.forEach((now, i) => {
    const grown = now.reduce((sum, v, h) => sum + Math.sqrt(Math.max(0, v - before[i][h])), 0);
    if (grown > top) { top = grown; best = LOWEST + i; }
  });
  return best;
}

// Recibe ventanas de sonido y avisa cada nota nueva: onNote({ midi, alt, t }). alt es la segunda opinión.
// Una nota empieza con un golpe de volumen, o cuando la altura cambia y se queda.
function noteTracker(sampleRate, onNote) {
  const levels = [];
  let attack = null, current = null, previous = null, lastAttack = -1e9, moved = [];
  const midiOf = hz => 69 + 12 * Math.log2(hz / 440);
  const emit = (midi, t, alt = null) => { current = midi; moved = []; onNote({ midi, alt, t }); };
  return (samples, t) => {
    const recent = samples.length - Math.round(sampleRate * .023);
    let sum = 0;
    for (let i = recent; i < samples.length; i++) sum += samples[i] * samples[i];
    const level = Math.sqrt(sum / (samples.length - recent));
    while (levels.length && t - levels[0].t > 130) levels.shift();
    const low = levels.length ? Math.min(...levels.map(l => l.level)) : level;
    levels.push({ t, level });
    if (level > .0015 && level > low * 1.3 && t - lastAttack > 130) {
      attack = { t, last: null, before: previous };
      lastAttack = t;
      moved = [];
    }
    if (!attack) previous = samples.slice();
    if (attack && t - attack.t < 80) return; // la ventana todavía tiene la nota anterior
    if (attack && !attack.alt) attack.alt = newest(spectrum(attack.before || new Float32Array(samples.length), sampleRate), spectrum(samples, sampleRate));
    const hz = detectPitch(samples.map(v => v * 5), sampleRate);
    if (!hz) {
      if (attack && t - attack.t > 200) { const { alt, t: at } = attack; attack = null; if (level > .003) emit(alt, at, alt); }
      moved = [];
      return;
    }
    const midi = midiOf(hz);
    if (attack) {
      if (attack.last !== null && Math.abs(attack.last - midi) < .4) { const { alt, t: at } = attack; attack = null; return emit(midi, at, alt); }
      attack.last = midi;
      if (t - attack.t > 400) attack = null;
      return;
    }
    // Sin golpe: ligado o deslizado. Tiene que sostenerse para no confundirse con un salto suelto.
    if (current === null || Math.abs(midi - current) < .7) { moved = []; return; }
    if (moved.length && Math.abs(moved[0].midi - midi) > .4) moved = [];
    moved.push({ midi, t });
    if (t - moved[0].t >= 110) emit(midi, moved[0].t);
  };
}

// La octava no cuenta: el micrófono a veces la confunde y para aprender da igual.
const sameNote = (heard, wanted) => { const d = Math.abs(heard - wanted) % 12; return Math.min(d, 12 - d) <= .6; };

// Une lo que sonó con la canción, sin exigir un ritmo. Devuelve qué nota escuchada corresponde a cada nota escrita.
// Saltear notas escritas cuesta un poco: así una nota suelta no se engancha con algo lejano.
function follow(heard, wanted) {
  const SKIP = .35, EXTRA = .1;
  const n = wanted.length;
  let row = Array.from({ length: n + 1 }, (_, j) => -SKIP * j);
  const from = [];
  heard.forEach(h => {
    const next = [row[0] - EXTRA], how = ['extra'];
    for (let j = 1; j <= n; j++) {
      const options = [[row[j] - EXTRA, 'extra'], [next[j - 1] - SKIP, 'skip']];
      if (sameNote(h.midi, wanted[j - 1]) || (h.alt !== null && sameNote(h.alt, wanted[j - 1]))) options.push([row[j - 1] + 1, 'hit']);
      const best = options.reduce((a, b) => b[0] > a[0] ? b : a);
      next.push(best[0]);
      how.push(best[1]);
    }
    row = next;
    from.push(how);
  });
  const match = Array(n).fill(null);
  let j = row.reduce((a, v, i) => v > row[a] ? i : a, 0), i = heard.length;
  const reached = j;
  while (i > 0 && j > 0) {
    const how = from[i - 1][j];
    if (how === 'hit') match[--j] = heard[--i];
    else if (how === 'skip') j--;
    else i--;
  }
  return { match, reached };
}

// Puntaje de 0 a 100: 80 por las notas y 20 por el pulso. El pulso se compara con el propio, no con un metrónomo.
function grade(match, beats) {
  const hits = match.filter(Boolean).length;
  const paces = [];
  for (let i = 1; i < match.length; i++) if (match[i] && match[i - 1]) paces.push((match[i].t - match[i - 1].t) / beats[i - 1]);
  const middle = [...paces].sort((a, b) => a - b)[Math.floor(paces.length / 2)];
  const steady = paces.length < 3 ? 0 : paces.filter(p => p > middle * .65 && p < middle * 1.45).length / paces.length;
  const share = hits / match.length;
  // Con menos de un tercio de las notas no se distingue la canción de un ruido o de otra melodía.
  return { hits, steady, points: share < .35 ? 0 : Math.round(share * (80 + 20 * steady)) };
}
const picksFor = points => points >= 85 ? 3 : points >= 55 ? 2 : points > 0 ? 1 : 0;
