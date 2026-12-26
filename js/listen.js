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
// Si crecieron todas parecido es un ruido, no una nota: devuelve null.
function newest(before, after) {
  const grown = after.map((now, i) => now.reduce((sum, v, h) => sum + Math.sqrt(Math.max(0, v - before[i][h])), 0));
  const top = Math.max(...grown), middle = [...grown].sort((a, b) => a - b)[grown.length >> 1];
  return top > middle * 1.8 ? LOWEST + grown.indexOf(top) : null;
}

// Recibe ventanas de sonido y avisa cada nota nueva: onNote({ midi, alt, t }). alt es la segunda opinión.
// Una cuerda que queda sonando sube y baja de volumen sola. Lo que distingue a un golpe nuevo es el brillo:
// los agudos aparecen de repente y se apagan enseguida.
// sameGap(): milisegundos que tienen que pasar para aceptar otra vez la misma nota.
function noteTracker(sampleRate, onNote, sameGap = () => 200) {
  const past = [];
  let attack = null, current = null, previous = null, lastAttack = -1e9, lastNote = -1e9, moved = [];
  const midiOf = hz => 69 + 12 * Math.log2(hz / 440);
  const loud = []; // volumen de las últimas notas
  const emit = (midi, t, alt = null) => {
    current = midi;
    lastNote = t;
    moved = [];
    loud.push(past[past.length - 1].level);
    if (loud.length > 9) loud.shift();
    onNote({ midi, alt, t });
  };
  return (samples, t) => {
    const from = samples.length - Math.round(sampleRate * .023);
    let sum = 0, edges = 0;
    for (let i = from; i < samples.length; i++) {
      sum += samples[i] * samples[i];
      const e = samples[i] - 2 * samples[i - 1] + samples[i - 2];
      edges += e * e;
    }
    const level = Math.sqrt(sum / (samples.length - from)), bright = Math.sqrt(edges / (samples.length - from));
    while (past.length && t - past[0].t > 150) past.shift();
    const low = past.length ? Math.min(...past.map(p => p.level)) : level;
    const dull = past.length ? Math.min(...past.map(p => p.bright)) : bright;
    past.push({ t, level, bright });
    if (level > .0015 && (level > low * 1.3 || bright > dull * 2) && t - lastAttack > 130) {
      attack = { t, low, spark: bright / (dull + 1e-9), rise: level / (low + 1e-9), before: previous, heard: [], alt: undefined };
      lastAttack = t;
      moved = [];
    }
    if (!attack) previous = samples.slice();
    if (attack && t - attack.t < 80) {
      attack.spark = Math.max(attack.spark, bright / (dull + 1e-9));
      attack.rise = Math.max(attack.rise, level / (low + 1e-9));
      return; // la ventana todavía tiene la nota anterior
    }
    const hz = detectPitch(samples.map(v => v * 5), sampleRate);
    const midi = hz ? midiOf(hz) : null;
    if (attack) {
      if (attack.alt === undefined) attack.alt = newest(spectrum(attack.before || new Float32Array(samples.length), sampleRate), spectrum(samples, sampleRate));
      if (midi !== null) attack.heard.push(midi);
      const [a, b] = attack.heard.slice(-2);
      const steady = b !== undefined && Math.abs(a - b) < .35;
      if (!steady && t - attack.t < 230) return;
      const { alt, t: at, spark, rise, low: base } = attack;
      attack = null;
      // Un golpe en la mesa sube y vuelve; una nota queda. El ruido de fondo tapa el brillo: ahí alcanza con un salto grande.
      const kept = level / (base + 1e-9);
      const strong = (spark > 1.7 && rise > 1.5 && kept > 1.15) || (rise > 2.2 && kept > 1.35);
      // Algo mucho más flojo que tus notas es otra cosa: una charla, la tele.
      if (loud.length > 2 && level < .22 * [...loud].sort((x, y) => x - y)[loud.length >> 1]) return;
      if (steady) {
        const same = current !== null && Math.abs(b - current) < .6;
        if (!same) return emit(b, at, strong ? alt : null);
        // Suena la misma altura: o es la misma nota que sigue, o la repetiste, o tapa a otra más nueva.
        if (alt !== null && Math.abs(alt - current) > .6 && strong) return emit(b, at, alt);
        // Es la confusión más común con una nota larga, así que se le exige más.
        const again = (spark > 2.1 && rise > 1.8 && kept > 1.35) || (spark > 1.15 && rise > 2.4 && kept > 1.5);
        if (again && at - lastNote >= sameGap()) emit(b, at, alt);
        return;
      }
      if (alt !== null && strong && level > .003) emit(alt, at, alt);
      return;
    }
    // Sin golpe: ligado o deslizado. Tiene que sostenerse para no confundirse con un salto suelto.
    if (midi === null || current === null || Math.abs(midi - current) < .7) { moved = []; return; }
    if (moved.length && Math.abs(moved[0].midi - midi) > .4) moved = [];
    moved.push({ midi, t });
    if (t - moved[0].t >= 140) emit(midi, moved[0].t);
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

// Cuánto esperar para aceptar la misma nota otra vez: casi la mitad de lo que dura la última que tocaste.
function sameGap(heard, wanted, beats, ms) {
  if (!heard.length) return 0;
  const { match, reached } = follow(heard, wanted);
  if (!reached) return 200;
  const paces = [];
  for (let i = 1; i < reached; i++) if (match[i] && match[i - 1]) paces.push((match[i].t - match[i - 1].t) / beats[i - 1]);
  const pace = paces.length > 2 ? paces.sort((a, b) => a - b)[paces.length >> 1] : ms * .75;
  return Math.max(140, .5 * beats[reached - 1] * Math.min(pace, ms * 1.5));
}

// Puntaje de 0 a 100: 80 por las notas y 20 por el pulso. El pulso se compara con el propio, no con un metrónomo.
function grade(match, beats) {
  const hits = match.filter(Boolean).length;
  const paces = [];
  for (let i = 1; i < match.length; i++) if (match[i] && match[i - 1]) paces.push((match[i].t - match[i - 1].t) / beats[i - 1]);
  const middle = [...paces].sort((a, b) => a - b)[Math.floor(paces.length / 2)];
  const steady = paces.length < 3 ? 0 : paces.filter(p => p > middle * .65 && p < middle * 1.45).length / paces.length;
  const share = hits / match.length;
  // Con menos de cuatro de cada diez notas no se distingue la canción de un ruido o de otra melodía.
  return { hits, steady, points: share < .4 ? 0 : Math.round(share * (80 + 20 * steady)) };
}
const picksFor = points => points >= 85 ? 3 : points >= 55 ? 2 : points > 0 ? 1 : 0;

// Oído para acordes, cuerda por cuerda. Las cuerdas anteriores siguen sonando, así que no sirve medir una sola altura:
// se mira qué creció con cada golpe, solo entre las notas cercanas a la esperada.
// wanted() devuelve el midi que se espera; onPluck(midi | null) avisa qué sonó, o null si no hubo una nota clara.
function pluckTracker(sampleRate, wanted, onPluck) {
  const past = [];
  let attack = null, previous = null, last = -1e9;
  const REACH = 7;
  // Fuerza de cada armónico. La ventana se acorta en los agudos: así una cuerda apenas desafinada cuenta igual.
  const force = (samples, freq) => {
    const n = Math.min(samples.length, Math.round(44 * sampleRate / freq)), from = samples.length - n;
    const k = 2 * Math.cos(2 * Math.PI * freq / sampleRate);
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) { const c = samples[from + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / n)) + k * a - b; b = a; a = c; }
    return Math.sqrt(Math.max(0, a * a + b * b - k * a * b)) / n;
  };
  // jump: cuánto subió el volumen con el golpe. Una cuerda apagada golpea igual de fuerte, pero su nota no dura.
  const decide = (before, after, jump) => {
    const target = wanted(), scores = [], kept = [];
    for (let m = target - REACH; m <= target + REACH; m++) {
      const f = 440 * 2 ** ((m - 69) / 12);
      let sum = 0, power = 0;
      for (let h = 1; h <= 6; h++) {
        const grown = Math.max(0, force(after, f * h) - force(before, f * h));
        sum += Math.sqrt(grown);
        power += 8 * grown * grown;
      }
      scores.push(sum);
      kept.push(Math.sqrt(power));
    }
    const top = Math.max(...scores), middle = [...scores].sort((a, b) => a - b)[REACH];
    const at = scores.indexOf(top);
    const share = kept[at] / jump; // si es enorme, no hubo golpe: es otra cuerda que sigue sonando
    if (top < middle * 1.5 || share < .15 || share > 2.5) return null;
    return target - REACH + at;
  };
  return (samples, t) => {
    const from = samples.length - Math.round(sampleRate * .023);
    let sum = 0, edges = 0;
    for (let i = from; i < samples.length; i++) {
      sum += samples[i] * samples[i];
      const e = samples[i] - 2 * samples[i - 1] + samples[i - 2];
      edges += e * e;
    }
    const level = Math.sqrt(sum / (samples.length - from)), bright = Math.sqrt(edges / (samples.length - from));
    while (past.length && t - past[0].t > 150) past.shift();
    const low = past.length ? Math.min(...past.map(p => p.level)) : level;
    const dull = past.length ? Math.min(...past.map(p => p.bright)) : bright;
    past.push({ t, level, bright });
    if (attack) {
      attack.peak = Math.max(attack.peak, level);
      // Espera a que la ventana entera sea posterior al golpe
      if (t - attack.t < samples.length / sampleRate * 1000 + 20) return;
      const { before, peak, low: base } = attack;
      attack = null;
      if (level > .0015) onPluck(decide(before, samples, Math.sqrt(Math.max(1e-9, peak * peak - base * base))));
    } else if (previous && level > .0025 && (level > low * 1.4 || bright > dull * 2.2) && t - last > 250) {
      attack = { t, before: previous, low, peak: level };
      last = t;
    }
    previous = samples.slice();
  };
}
