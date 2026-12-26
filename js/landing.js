const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* Portada: trastes, clavijas y cuerdas con las proporciones de una guitarra real */
const NUT = 250, BRIDGE = 1391;
const fretX = (n, from, scale) => from + scale * (1 - 2 ** (-n / 12));
$('frets').innerHTML = Array.from({ length: 18 }, (_, i) => {
  const x = fretX(i + 1, NUT, BRIDGE - NUT), lean = 10 * (x - NUT) / 796;
  return `<path d="M${x} ${276 - lean}V${344 + lean}"/>`;
}).join('');
// Como en una guitarra real: la 1ª y la 6ª van a las clavijas más cercanas a la cejuela.
const PEGS = [[196, 1], [134, 1], [72, 1], [72, -1], [134, -1], [196, -1]]; // de la 6ª a la 1ª; 1 abajo, -1 arriba
const mirror = (y, side) => 310 + side * y;
$('stems').innerHTML = PEGS.map(([x, side]) => `<path d="M${x} ${mirror(45, side)}V${mirror(110, side)}"/>`).join('');
$('ends').innerHTML = PEGS.map(([x, side], i) => {
  const y = mirror(28 + x * 0.09, side);
  return `<path d="M${NUT} ${337 - i * 10.8}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="6"/>`;
}).join('');
$('pegs').innerHTML = PEGS.map(([x, side], i) => `<g class="peg" style="--i:${[5, 4, 3, 2, 1, 0][i]}"><rect x="${x - 31}" y="${side > 0 ? 312 : 158}" width="62" height="150"/><g class="knob"><ellipse cx="${x}" cy="${mirror(118, side)}" rx="22" ry="24"/><text x="${x}" y="${mirror(118, side) + 8}">${STRINGS[i].n}</text></g></g>`).join('');

/* Las cuerdas empiezan flojas. slack: 1 floja, 0 tensa.
   STRINGS va de la 6ª a la 1ª; acostada así, la 1ª queda arriba, igual que en la tablatura. */
const strings = STRINGS.map((s, i) => ({ ...s, y0: 337 - i * 10.8, y1: 358 - i * 19.2, slack: 1, ready: false, pulled: 0, amp: 0, since: 0 }));
function shape(s, i, bend) {
  let d = '';
  for (let k = 0; k <= 70; k++) {
    const u = k / 70, hold = Math.sin(Math.PI * u);
    const loose = Math.sin(u * (13 + i * 2.3) + i * 1.7) * 30 + Math.sin(u * (27 - i * 2) + i) * 12;
    d += (k ? 'L' : 'M') + (NUT + (BRIDGE - NUT) * u).toFixed(1) + ' ' + (s.y0 + (s.y1 - s.y0) * u + hold * (loose * s.slack + bend)).toFixed(1);
  }
  return d;
}
$('strings').innerHTML = strings.map(() => '<g><path class="under"/><path/></g>').join('');
function paint(s, i, bend = 0) {
  const d = shape(s, i, bend);
  for (const p of $('strings').children[i].children) p.setAttribute('d', d);
}
strings.forEach((s, i) => {
  const [under, wire] = $('strings').children[i].children;
  wire.style.strokeWidth = 4.4 - i * 0.45;
  under.style.strokeWidth = 7.4 - i * 0.45;
  paint(s, i);
});

const PULL = 0.65; // segundos que tarda en tensarse
let moving = false;
function swing(now) {
  let any = false;
  strings.forEach((s, i) => {
    if (s.ready && s.slack) {
      const t = Math.min(1, (now - s.pulled) / 1000 / PULL);
      s.slack = (1 - t) ** 3;
    } else if (!s.amp) return;
    const t = (now - s.since) / 1000;
    let a = s.amp * Math.exp(-3 * t);
    if (a < 0.4) a = s.amp = 0;
    paint(s, i, a * Math.sin(t * 75));
    if (a || s.slack) any = true;
  });
  moving = any;
  if (any) requestAnimationFrame(swing);
}
function move(s) {
  s.since = performance.now();
  s.amp = calm.matches ? 0 : 16;
  if (!moving && !calm.matches) { moving = true; requestAnimationFrame(swing); }
}
function pluck(i, shift = 0) {
  const s = strings[i];
  if (s.ready) Sound.note(s.midi + shift, 0, 0.45);
  else {
    // Floja suena grave y desafinada, cada una a su manera.
    Sound.note(s.midi - 9 - (i % 3) * 0.6, 0, 0.3);
    $('tip').textContent = `Suena floja. Girá la clavija ${s.n} para afinar esa cuerda.`;
  }
  move(s);
}
function tune(i) {
  const s = strings[i], peg = $('pegs').children[i];
  peg.classList.remove('turn');
  void peg.getBoundingClientRect();
  peg.classList.add('turn', 'ready');
  Sound.note(s.midi, 0, 0.45, s.ready ? 0 : PULL);
  if (!s.ready) {
    s.ready = true;
    s.pulled = performance.now();
    if (calm.matches) { s.slack = 0; paint(s, i); }
  }
  move(s);
  const left = strings.filter(x => !x.ready).length;
  $('pegs').classList.remove('hint');
  $('cue-1').textContent = `Sonó ${s.note}.`;
  $('cue-2').textContent = left === 1 ? 'Falta una clavija' : `Faltan ${left} clavijas`;
  $('cue').classList.toggle('gone', !left);
  $('tip').textContent = `${s.n}ª cuerda: ${s.note}. ` + (left > 1 ? `Faltan ${left}.` : left ? 'Falta una.' : 'Ya está afinada: arrastrá sobre las cuerdas para rasguear.');
  if (!left) {
    $('strum').textContent = 'Rasguear la guitarra';
    later(() => $('stage').classList.add('ready'), 900);
  }
}
[...$('pegs').children].forEach((peg, i) => peg.addEventListener('click', () => tune(i)));

const zone = $('strum-zone');
let last = null;
const inGuitar = e => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(zone.getScreenCTM().inverse());
  return { x: Math.max(NUT, Math.min(BRIDGE, p.x)), y: p.y };
};
const stringY = (s, x) => s.y0 + (s.y1 - s.y0) * (x - NUT) / (BRIDGE - NUT);
zone.addEventListener('pointerdown', e => {
  const p = inGuitar(e);
  last = p.y;
  zone.setPointerCapture(e.pointerId);
  const gaps = strings.map(s => Math.abs(stringY(s, p.x) - p.y));
  const near = gaps.indexOf(Math.min(...gaps));
  // Una cuerda floja no está en su lugar: mientras falten, alcanza con tocar cerca.
  if (gaps[near] < 12 || strings.some(s => !s.ready)) pluck(near);
});
zone.addEventListener('pointermove', e => {
  if (last === null) return;
  const p = inGuitar(e), before = last;
  last = p.y;
  const crossed = strings.map((s, i) => i).filter(i => {
    const y = stringY(strings[i], p.x);
    return (y > before && y <= p.y) || (y < before && y >= p.y);
  });
  if (p.y < before) crossed.forEach(i => pluck(i)); else crossed.reverse().forEach(i => pluck(i));
});
for (const type of ['pointerup', 'pointercancel']) zone.addEventListener(type, () => { last = null; });
$('strum').addEventListener('click', () => {
  const loose = strings.map((s, i) => i).filter(i => !strings[i].ready);
  if (loose.length) return loose.forEach((i, k) => later(() => { if (!strings[i].ready) tune(i); }, k * 420));
  Sound.stop();
  CHORDS.Em.frets.forEach((f, i) => later(() => pluck(i, f), i * 45));
});

/* Acordes */
const chordLessons = LESSONS.filter(l => l.chord);
function pick(l, sound) {
  $('picker').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.textContent === l.chord));
  const board = diagram(l.chord);
  $('board').replaceChildren(board);
  $('chord-text').textContent = `${CHORDS[l.chord].name}. ${l.summary}.`;
  if (sound) strum(l.chord, board);
}
$('picker').append(...chordLessons.map(l => el('button', { type: 'button', 'aria-label': `${l.chord}, ${CHORDS[l.chord].name}`, onclick: () => pick(l, true) }, l.chord)));
pick(chordLessons[0], false);

/* El camino */
const neckLine = document.querySelector('.neck-line');
const NL = 1200 / (1 - 2 ** (-(LESSONS.length + .6) / 12));
neckLine.innerHTML = STRINGS.map((_, i) => `<path d="M0 ${28 + i * 14.8}H1200"/>`).join('')
  + Array.from({ length: LESSONS.length }, (_, i) => {
    const x = fretX(i + 1, 0, NL), mid = (x + fretX(i, 0, NL)) / 2, n = i + 1;
    const dot = y => `<path class="dot" d="M${mid - 9} ${y}a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/>`;
    return `<path class="fret" d="M${x} 15V115"/>` + ([3, 5, 7, 9, 15, 17, 19, 21].includes(n) ? dot(65) : n === 12 ? dot(43) + dot(87) : '');
  }).join('');
$('levels').append(...LEVELS.map(v => el('div', {}, el('h3', {}, v.title), el('ol', { start: LESSONS.indexOf(v.lessons[0]) + 1 },
  ...v.lessons.map(l => el('li', {}, el('span', {}, String(LESSONS.indexOf(l) + 1)), l.title))))));

/* Afinador de muestra: dos ondas que se juntan al afinar */
const wave = cycles => 'M' + Array.from({ length: 151 }, (_, i) => `${i * 4} ${(100 - 72 * Math.sin(i / 150 * cycles * 2 * Math.PI)).toFixed(1)}`).join('L');
$('wave-ref').setAttribute('d', wave(4));
const peg = $('peg');
function turn() {
  const off = +peg.value;
  $('wave-you').setAttribute('d', wave(4 + off / 60));
  document.querySelector('.tune-demo').classList.toggle('tuned', off === 0);
  const t = off === 0 ? 'Afinada.' : off < 0 ? 'Está grave: tensá.' : 'Está aguda: aflojá.';
  if ($('peg-text').textContent !== t) $('peg-text').textContent = t;
  peg.setAttribute('aria-valuetext', t);
}
peg.addEventListener('input', turn);
peg.addEventListener('change', () => { Sound.stop(); Sound.note(45 + peg.value / 100); });
turn();

/* Si ya empezó, los botones lo llevan a donde quedó */
document.querySelector('.brand').prepend(pua());
$('end-pick').append(pua('happy'));
$('start-end').after(installBox());
try {
  const saved = JSON.parse(localStorage.getItem('primeros-acordes'));
  if (Array.isArray(saved) && saved.length) {
    const next = LESSONS.find(l => !saved.includes(l.id));
    for (const id of ['start', 'start-end']) {
      $(id).textContent = next ? 'Seguir donde dejaste' : 'Repasar mis acordes';
      $(id).href = next ? 'app.html#/leccion/' + next.id : 'app.html#/acordes';
    }
  }
} catch { /* sin progreso guardado */ }
