const app = document.getElementById('app');
// Nombre anterior de la app. No cambiarlo: borraría el progreso guardado.
const KEY = 'primeros-acordes';
let done = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (Array.isArray(saved)) done = new Set(saved);
} catch { /* sin almacenamiento, el progreso dura esta visita */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify([...done])); } catch { /* idem */ }
}

// Acordes tildados en la lista. La primera vez arranca con los de las lecciones ya hechas.
const KNOWN_KEY = 'guitarreando-acordes';
const lessonChords = ids => LESSONS.filter(l => l.chord && ids.includes(l.id)).map(l => l.chord);
let known = new Set(lessonChords([...done]));
try {
  const saved = JSON.parse(localStorage.getItem(KNOWN_KEY));
  if (Array.isArray(saved)) known = new Set(saved.filter(k => LIBRARY.some(c => c.key === k)));
} catch { /* idem */ }
function saveKnown() {
  try { localStorage.setItem(KNOWN_KEY, JSON.stringify([...known])); } catch { /* idem */ }
}

// Cada vista registra sus timers para cortarlos al salir.
let closeMic = null;
function quiet() {
  timers.forEach(clearTimeout);
  timers = [];
  Sound.stop();
  if (closeMic) closeMic();
  dropClip();
  document.querySelector('.confetti')?.remove();
}

const body = html => el('div', { className: 'text', html: html || '' });
const button = (label, onclick, alt = true) => el('button', { type: 'button', className: 'btn' + (alt ? ' alt' : ''), onclick }, label);
const isOpen = i => i === 0 || done.has(LESSONS[i].id) || done.has(LESSONS[i - 1].id);
const midiAt = (string, fret) => STRINGS.find(s => s.n === string).midi + fret;

const levelOf = l => 'l' + (LEVELS.findIndex(v => v.lessons.includes(l)) + 1);

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const box = el('div', { className: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < 18; i++) {
    const p = pua('plain', 'l' + (i % 4 + 1));
    p.setAttribute('style', `--x:${rnd(0, 96)}%;--s:${rnd(16, 34)}px;--t:${rnd(1.5, 2.8)}s;--d:${rnd(0, .5)}s;--dx:${rnd(-70, 70)}px;--r:${rnd(-540, 540)}deg`);
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3500);
}

/* Afinador */
function tunerPanel() {
  let target = null; // null = detecta la cuerda sola
  let recent = [], lastHeard = 0, session = 0;
  const note = el('p', { className: 'tuner-note' }, '–');
  const needle = el('i', {}, pua('ok', 'no'), pua('happy', 'yes'));
  const gauge = el('div', { className: 'gauge', 'aria-hidden': 'true' }, needle);
  const status = el('p', { className: 'tuner-status', role: 'status' }, 'Encendé el micrófono y tocá una cuerda.');
  const say = t => { if (status.textContent !== t) status.textContent = t; };
  const panel = el('div', { className: 'tuner' }, note, gauge, el('div', { className: 'gauge-ends', 'aria-hidden': 'true' }, el('span', {}, 'Grave'), el('span', {}, 'Aguda')), status);
  const clear = () => { recent = []; note.textContent = target ? `${target.n}ª, ${target.note} (${target.letter})` : '–'; panel.classList.remove('live', 'tuned'); };

  const pick = (s, b) => {
    target = s;
    picks.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    clear();
    if (closeMic) say(s ? `Tocá la ${s.n}ª cuerda.` : 'Tocá una cuerda.');
  };
  const pickButton = (label, s) => {
    const b = el('button', { type: 'button', 'aria-pressed': String(!s), onclick: () => pick(s, b) }, label);
    return b;
  };
  const picks = el('div', { className: 'parts' }, pickButton('Detectar sola', null), ...STRINGS.map(s => pickButton(`${s.n}ª ${s.note}`, s)));

  const onPitch = hz => {
    const now = performance.now();
    if (!hz) {
      if (lastHeard && now - lastHeard > 2500) { lastHeard = 0; clear(); say('Tocá una cuerda.'); }
      return;
    }
    // Una nota nueva descarta las lecturas viejas; la mediana filtra saltos sueltos.
    if (now - lastHeard > 400 || (recent.length && Math.abs(1200 * Math.log2(hz / recent[recent.length - 1])) > 80)) recent = [];
    lastHeard = now;
    recent.push(hz);
    if (recent.length > 7) recent.shift();
    if (recent.length < 3) return;
    const mid = [...recent].sort((a, b) => a - b)[Math.floor(recent.length / 2)];
    const s = target || STRINGS.reduce((a, b) => Math.abs(centsFrom(mid, b.midi)) < Math.abs(centsFrom(mid, a.midi)) ? b : a);
    const off = centsFrom(mid, s.midi);
    note.textContent = `${s.n}ª, ${s.note} (${s.letter})`;
    needle.style.left = 50 + Math.max(-50, Math.min(50, off)) * 0.96 + '%';
    panel.classList.add('live');
    const tuned = Math.abs(off) <= 5;
    panel.classList.toggle('tuned', tuned);
    if (tuned) say('Afinada.');
    else if (Math.abs(off) > 450) say(`Suena muy lejos de la ${s.n}ª. Fijate si estás tocando esa cuerda.`);
    else say(`${off < 0 ? 'Está grave: tensá' : 'Está aguda: aflojá'}${Math.abs(off) < 15 ? ' apenas' : ''}.`);
  };

  const toggle = button('Encender micrófono', async () => {
    if (closeMic) return closeMic();
    if (!navigator.mediaDevices) return say('Este navegador no deja usar el micrófono desde acá. Probá con Chrome, o con la página publicada en https.');
    const mine = ++session;
    toggle.disabled = true;
    say('Aceptá el permiso del micrófono.');
    try {
      const close = await listenPitch(onPitch);
      // Si saliste de la pantalla mientras aparecía el permiso, no dejamos el micrófono abierto.
      if (!panel.isConnected || mine !== session) return close();
      closeMic = () => { close(); closeMic = null; clear(); toggle.textContent = 'Encender micrófono'; say('Micrófono apagado.'); };
      toggle.textContent = 'Apagar micrófono';
      say(target ? `Tocá la ${target.n}ª cuerda.` : 'Tocá una cuerda.');
    } catch (e) {
      say(micProblem(e));
    } finally { toggle.disabled = false; }
  }, false);

  return el('div', { className: 'stack' }, panel, toggle,
    el('p', { className: 'soft' }, 'Si una cuerda está muy desafinada, elegila acá para que no la confunda con otra:'), picks,
    el('p', { className: 'soft' }, 'El sonido se analiza en tu dispositivo. No se graba ni se envía.'));
}
function tunerPage() {
  show(el('div', { className: 'stack' }, el('h1', {}, 'Afinador'), el('p', {}, 'Tocá de a una cuerda, al aire, y dejala sonar.'), tunerPanel()));
}

// Las notas largas ocupan más ancho, así el ritmo se ve.
// Tablatura. Cada columna es una lista de notas simultáneas [cuerda, traste]; starts, las columnas donde empieza un compás.
function tabTable(columns, starts, beats = []) {
  const rows = [1, 2, 3, 4, 5, 6].map(n => `<tr><th scope="row">${n}ª</th>${columns.map((col, i) => { const hit = col.find(([s]) => s === n); return `<td data-i="${i}"${i && starts.includes(i) ? ' class="bar-start"' : ''}${beats[i] > 1 ? ` style="min-width:${Math.round(36 * beats[i])}px"` : ''}>${hit ? `<span>${hit[1]}</span>` : ''}</td>`; }).join('')}</tr>`).join('');
  return el('div', { className: 'tab', tabIndex: 0, role: 'region', 'aria-label': 'Tablatura', html: `<table>${rows}</table>` });
}

/* Tipos de paso: reciben (paso, contenedor, api). api.ready() habilita Seguir. */
const STEPS = {
  text(step, box, api) { box.append(body(step.html)); api.ready(); },

  parts(step, box, api) {
    const info = el('p', { role: 'status' }, 'Elegí una parte para ver para qué sirve.');
    const frets = [150, 185, 217, 247, 275, 301, 325].map(x => `<line x1="${x}" x2="${x}" y1="101" y2="129" stroke="var(--metal)" stroke-width="2"/>`).join('');
    const pegs = [52, 72, 92].map(x => `<circle cx="${x}" cy="88" r="6"/><circle cx="${x}" cy="142" r="6"/>`).join('');
    const lines = [105, 109, 113, 117, 121, 125].map(y => `<line x1="60" x2="505" y1="${y}" y2="${y}" stroke="var(--string)" stroke-width="1"/>`).join('');
    const spots = PARTS.map((p, i) => `<g data-i="${i}"><circle class="spot" cx="${p.x}" cy="${p.y}" r="15"/><text x="${p.x}" y="${p.y + 6}">${i + 1}</text></g>`).join('');
    const art = el('div', { className: 'guitar', html: `<svg viewBox="30 30 570 170" role="img" aria-label="Guitarra con sus partes numeradas">
      <path d="M340 115C335 60 370 45 405 50C435 54 445 62 465 55C500 35 590 35 590 115C590 195 500 195 465 175C445 168 435 176 405 180C370 185 335 170 340 115Z" fill="var(--spruce)" stroke="var(--rosewood)" stroke-width="6"/>
      <circle cx="410" cy="115" r="36" fill="none" stroke="var(--p3)" stroke-width="4"/><circle cx="410" cy="115" r="29" fill="#2b0c1b"/><rect x="498" y="82" width="14" height="66" rx="3" fill="var(--rosewood)"/>
      <path d="M110 99L42 90V140L110 131Z" fill="var(--rosewood)"/><g fill="var(--p2)">${pegs}</g>
      <rect x="110" y="101" width="272" height="28" fill="var(--rosewood)"/>${frets}<rect x="107" y="99" width="6" height="32" fill="#f5ecd8"/>${lines}${spots}</svg>` });
    const seen = new Set();
    const list = el('div', { className: 'parts' }, ...PARTS.map((p, i) => el('button', { type: 'button', 'aria-pressed': 'false', onclick: e => {
      list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget));
      art.querySelectorAll('g[data-i]').forEach(g => g.classList.toggle('on', +g.dataset.i === i));
      info.textContent = p.text;
      e.currentTarget.classList.add('seen');
      art.querySelector(`g[data-i="${i}"]`).classList.add('seen');
      seen.add(i);
      if (seen.size === PARTS.length) api.ready(); else api.hint(`Te faltan ${PARTS.length - seen.size} por ver.`);
    } }, `${i + 1}. ${p.name}`)));
    box.append(art, list, info);
    api.hint('Tocá las seis partes para seguir.');
  },

  strings(step, box, api) {
    let active = null, timer;
    const pluck = (b, midi) => {
      Sound.note(midi);
      b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
      if (step.loop) timer = later(() => pluck(b, midi), 2400);
      else later(() => b.classList.remove('on'), 700);
    };
    const wrap = el('div', { className: 'strings' }, ...STRINGS.map((s, i) => {
      const b = el('button', { type: 'button', 'aria-label': `Cuerda ${s.n}, ${s.note}`, onclick: () => {
        if (step.loop) {
          clearTimeout(timer);
          Sound.stop();
          if (active) active.classList.remove('on');
          if (active === b) { active = null; return; }
          active = b;
        }
        pluck(b, s.midi);
      } }, el('b', {}, s.n + 'ª'), el('i', { style: `--w:${8 - i}px` }), el('span', {}, `${s.note} (${s.letter})`));
      return b;
    }));
    box.append(body(step.html), wrap);
    api.ready();
  },

  tuner(step, box, api) { box.append(body(step.html), tunerPanel()); api.ready(); },

  chord(step, box, api) {
    const board = diagram(step.chord);
    const slow = () => strum(step.chord, board, 0.55);
    const fast = () => strum(step.chord, board);
    box.append(body(step.html), board, el('div', { className: 'row' },
      button(step.slow ? 'Escuchar cuerda por cuerda' : 'Escuchar rasgueo', step.slow ? slow : fast),
      button(step.slow ? 'Escuchar rasgueo' : 'Cuerda por cuerda', step.slow ? fast : slow)));
    api.ready();
  },

  find(step, box, api) {
    let i = 0;
    const ask = el('p', { role: 'status' });
    const show = () => { ask.innerHTML = `Tocá la <strong>${step.targets[i][0]}ª cuerda, traste ${step.targets[i][1]}</strong> (${i + 1} de ${step.targets.length})`; };
    box.append(ask, diagram(null, (n, f, b) => {
      Sound.note(midiAt(n, f));
      if (i >= step.targets.length) return;
      const ok = n === step.targets[i][0] && f === step.targets[i][1];
      b.classList.add(ok ? 'hit' : 'miss');
      later(() => b.classList.remove('hit', 'miss'), 600);
      if (!ok) return api.say(`Esa es la ${n}ª cuerda, traste ${f}. Probá de nuevo.`, false);
      i++;
      if (i < step.targets.length) { api.say('Bien.', true); show(); }
      else { ask.textContent = 'Encontraste las cinco.'; api.say('Ya sabés ubicarte en el mástil.', true); api.ready(); }
    }));
    show();
  },

  build(step, box, api) {
    const want = new Set(CHORDS[step.chord].frets.map((f, i) => f > 0 ? `${6 - i}-${f}` : '').filter(Boolean));
    const got = new Set();
    const total = want.size;
    const count = el('p', { role: 'status' }, `Marcá los ${total} lugares donde se pisa.`);
    let board;
    const help = el('button', { type: 'button', className: 'link', onclick: () => help.replaceWith(diagram(step.chord)) }, 'No me acuerdo, mostrame el diagrama');
    box.append(count, board = diagram(null, (n, f, b) => {
      const id = `${n}-${f}`;
      Sound.note(midiAt(n, f));
      if (got.size === total || got.has(id)) return;
      if (!want.has(id)) {
        b.classList.add('miss');
        later(() => b.classList.remove('miss'), 600);
        return api.say(`Ahí no va: ${n}ª cuerda, traste ${f}.`, false);
      }
      got.add(id);
      b.classList.add('hit');
      count.textContent = `${got.size} de ${total} lugares.`;
      api.say('', true);
      if (got.size === total) { later(() => strum(step.chord, board), 500); api.say(`Eso es ${step.chord}.`, true); api.ready(); }
    }, firstFret(CHORDS[step.chord].frets)), help);
  },

  listen(step, box, api) {
    box.append(body('<p>Dejá el acorde armado y tocá las cuerdas de a una. El micrófono te dice cuáles salieron bien. Si ahora no podés, seguí y volvé después desde Acordes.</p>'), chordCheck(step.chord));
    api.ready();
  },

  pair(step, box, api) {
    const cards = step.chords.map(k => el('div', {}, `${k}, ${CHORDS[k].name}`, diagram(k)));
    let playing = false;
    const stop = () => { quiet(); playing = false; play.textContent = 'Escuchar el cambio'; cards.forEach(c => c.classList.remove('on')); };
    const beat = i => {
      if (i === 16) return stop();
      const which = Math.floor(i / 4) % 2;
      cards.forEach((c, j) => c.classList.toggle('on', j === which));
      strum(step.chords[which], cards[which]);
      later(() => beat(i + 1), 1000);
    };
    const play = button('Escuchar el cambio', () => {
      if (playing) return stop();
      playing = true;
      play.textContent = 'Parar';
      beat(0);
    });
    box.append(body(step.html), el('div', { className: 'pair' }, ...cards), play);
    api.ready();
  },

  tab(step, box, api) {
    // Cada columna es una nota [cuerda, traste] o una lista de notas simultáneas.
    const columns = step.notes.map(c => Array.isArray(c[0]) ? c : [c]);
    const tab = tabTable(columns, step.starts || [], step.beats);
    let playing = false;
    const mark = i => tab.querySelectorAll('td').forEach(td => td.classList.toggle('on', +td.dataset.i === i));
    const stop = () => { quiet(); playing = false; play.textContent = 'Escuchar a ritmo real'; slow.hidden = slowest.hidden = false; mark(-1); };
    const next = (i, ms) => {
      if (i === step.notes.length) return stop();
      mark(i);
      const cell = tab.querySelector('td.on');
      tab.scrollLeft = cell.offsetLeft - tab.clientWidth / 2;
      columns[i].forEach(([s, f]) => Sound.note(midiAt(s, f), 0, 0.6, 0, ms * step.beats[i] / 1000));
      later(() => next(i + 1, ms), ms * step.beats[i]);
    };
    const start = ms => { playing = true; play.textContent = 'Parar'; slow.hidden = slowest.hidden = true; next(0, ms); };
    const beat = step.ms || 600;
    const play = button('Escuchar a ritmo real', () => playing ? stop() : start(step.real || beat));
    const slow = button('Más lento', () => start(beat * 1.2));
    const slowest = button('Muy lento', () => start(beat * 1.8));
    box.append(body(step.html), tab, el('div', { className: 'row' }, play, slow, slowest));
    api.ready();
  },

  scale(step, box, api) {
    const info = el('p', { role: 'status', className: 'scale-info' }, step.positions ? 'Empezá por Do.' : 'Empezá por la de abajo.');
    const place = el('div', { className: 'scale-place' });
    let playing = false;
    const show = i => {
      const n = SCALE[i], at = 6 - n.string;
      bars.forEach((b, k) => b.classList.toggle('on', k === i));
      const where = n.fret ? `${n.string}ª cuerda, traste ${n.fret}, dedo ${n.finger}.` : `${n.string}ª cuerda al aire.`;
      info.textContent = `${n.note} (${n.letter}). ${step.positions ? where : n.open || 'Aparece al pisar una cuerda.'}`;
      if (step.positions) {
        const only = v => STRINGS.map((_, k) => k === at ? v : null);
        const board = diagram({ name: n.note, frets: only(n.fret), fingers: only(n.finger) });
        place.replaceChildren(board);
        vibrate(board.querySelectorAll('.str')[at]);
      }
      Sound.stop();
      Sound.note(midiAt(n.string, n.fret));
    };
    const stop = () => { quiet(); playing = false; play.textContent = 'Escuchar la escala'; };
    const next = i => {
      if (i === SCALE.length) return stop();
      show(i);
      later(() => next(i + 1), step.positions ? 1000 : 600);
    };
    const bars = SCALE.map((n, i) => el('button', { type: 'button', style: `--h:${i}`, onclick: () => { if (playing) stop(); show(i); } }, el('b', {}, n.note), el('span', {}, n.letter)));
    const play = button('Escuchar la escala', () => {
      if (playing) return stop();
      playing = true;
      play.textContent = 'Parar';
      next(0);
    });
    if (step.positions) place.append(diagram(null));
    box.append(body(step.html), el('div', { className: step.positions ? 'scale low' : 'scale' }, ...bars), info, ...(step.positions ? [place] : []), play);
    api.ready();
  },

  choice(step, box, api) {
    if (step.sound) box.append(button('Escuchar', () => {
      Sound.stop();
      if (step.sound.chord) Sound.chord(step.sound.chord); else Sound.note(step.sound.midi);
    }));
    const opts = step.options.map((label, i) => ({ label, ok: i === 0 }));
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    const list = el('div', { className: 'options' }, ...opts.map(o => {
      const b = el('button', { type: 'button', className: 'opt', onclick: () => {
        b.classList.add(o.ok ? 'good' : 'bad');
        if (!o.ok) { b.disabled = true; return api.say('No es esa. Probá otra.', false); }
        list.querySelectorAll('button').forEach(x => { x.disabled = true; });
        api.say(step.why, true);
        api.ready(true);
      } }, o.label);
      return b;
    }));
    box.append(list);
  },
};

/* Vistas */
function show(...nodes) {
  app.replaceChildren(...nodes);
  window.scrollTo(0, 0);
}

// Mástil de fondo: arrastrando de costado se rasguean las cuerdas al aire.
function neck() {
  const lines = STRINGS.map((s, i) => el('i', { style: `--w:${6 - i * 0.8}px` }));
  const box = el('div', { className: 'neck', 'aria-hidden': 'true' }, ...lines);
  let last = null;
  const pluck = i => { Sound.note(STRINGS[i].midi, 0, 0.4); vibrate(lines[i]); };
  const middles = () => lines.map(l => { const q = l.getBoundingClientRect(); return q.left + q.width / 2; });
  box.addEventListener('pointerdown', e => {
    last = e.clientX;
    const m = middles();
    const near = m.reduce((a, x, i) => Math.abs(x - last) < Math.abs(m[a] - last) ? i : a, 0);
    if (Math.abs(m[near] - last) < 11) pluck(near);
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener('pointermove', e => {
    if (last === null) return;
    const now = e.clientX;
    middles().forEach((x, i) => { if ((x > last && x <= now) || (x < last && x >= now)) pluck(i); });
    last = now;
  });
  for (const type of ['pointerup', 'pointercancel']) box.addEventListener(type, () => { last = null; });
  return box;
}

function home() {
  const next = LESSONS.findIndex(l => !done.has(l.id));
  const intro = el('div', { className: 'hello' });
  if (next === -1) intro.append(el('h1', {}, `Llegaste al traste ${LESSONS.length}`), el('p', {}, `Ya tocás ${LESSONS.filter(l => l.chord).length} acordes y una canción. Ahora sumá púas tocando más canciones.`), el('a', { className: 'btn', href: '#/canciones' }, 'Ver canciones'));
  else intro.append(
    el('h1', {}, done.size ? 'Seguí donde dejaste' : 'Aprendé guitarra desde cero'),
    el('p', {}, done.size ? `Vas por el traste ${next + 1} de ${LESSONS.length}.` : 'Cada lección es un traste. Traé tu guitarra y pasá el dedo por estas cuerdas: suenan.'),
    el('a', { className: 'btn', href: '#/leccion/' + LESSONS[next].id }, `${done.size ? 'Seguir' : 'Empezar'}: ${LESSONS[next].title}`));

  const levels = LEVELS.map((level, v) => el('section', { className: `level l${v + 1}` }, el('h2', {}, level.title), el('ol', { start: LESSONS.indexOf(level.lessons[0]) + 1 }, ...level.lessons.map(l => {
    const i = LESSONS.indexOf(l);
    const state = done.has(l.id) ? 'done' : isOpen(i) ? 'now' : 'locked';
    const inside = [
      el('span', { className: 'mark', 'aria-hidden': 'true' }, state === 'locked' ? el('span', { className: 'pearl' }, String(i + 1)) : pua(state === 'done' ? 'done' : 'ok')),
      el('span', { className: 'words' }, el('span', { className: 'name' }, l.title), el('small', {}, state === 'locked' ? 'Se abre al terminar la anterior' : l.summary + (state === 'done' ? ' (completada)' : ''))),
    ];
    return el('li', {}, state === 'locked' ? el('div', { className: 'lesson locked' }, ...inside) : el('a', { className: 'lesson ' + state, href: '#/leccion/' + l.id }, ...inside));
  }))));
  const nodes = [intro, el('div', { className: 'fretboard' }, neck(), ...levels)];
  const some = done.size || totalPoints() || known.size;
  if (some) nodes.push(el('button', { type: 'button', className: 'link', onclick: () => {
    if (confirm('¿Borrar tus lecciones, puntos y acordes, y empezar de cero?')) { done.clear(); save(); known.clear(); saveKnown(); best = {}; saveSongs(); route(); }
  } }, 'Borrar mi progreso'));
  nodes.push(installBox());
  nodes.splice(some ? -2 : -1, 0, el('p', { className: 'carry' }, el('a', { href: '#/progreso' }, some ? 'Llevar o traer mi progreso' : 'Traer mi progreso de otro dispositivo')));
  show(...nodes);
}

let lastStep = 0;
function lesson(index, at = 0) {
  quiet();
  const l = LESSONS[index];
  const total = l.steps.length;
  const from = Math.abs(at - lastStep) === 1 ? lastStep : at;
  lastStep = at;
  const bar = el('div', { className: 'track ' + levelOf(l), role: 'progressbar', 'aria-label': 'Avance de la lección', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(at), style: `--p:${at / total};--from:${from / total}` },
    ...Array.from({ length: total + 1 }, (_, i) => el('b', { style: `left:${i / total * 100}%` })), pua(at === total ? 'happy' : 'ok'));

  if (at === total) {
    done.add(l.id);
    save();
    if (l.chord) { known.add(l.chord); saveKnown(); }
    const following = LESSONS[index + 1];
    const title = el('h1', { tabIndex: -1 }, l.chord ? `Sumaste ${l.chord} a tus acordes` : 'Lección completa');
    const board = l.chord ? diagram(l.chord) : '';
    show(bar, el('div', { className: 'step stack finish' }, pua('happy', levelOf(l)), title,
      el('p', {}, following ? `Lo que sigue: ${following.title}.` : 'Era la última. Repasá un rato cada día.'),
      board,
      el('div', { className: 'row' },
        el('a', { className: 'btn', href: following ? '#/leccion/' + following.id : '#/acordes' }, following ? 'Siguiente lección' : 'Ver mis acordes'),
        el('a', { className: 'btn alt', href: '#/' }, 'Volver al inicio'))));
    title.focus({ preventScroll: true });
    confetti();
    if (l.chord) strum(l.chord, board); else Sound.chord('E');
    return;
  }

  const step = l.steps[at];
  const title = el('h1', { tabIndex: -1 }, step.title);
  const box = el('div', { className: 'stack' });
  const msg = el('p', { className: 'msg', role: 'status' });
  const next = button(at === total - 1 ? 'Terminar' : 'Seguir', () => lesson(index, at + 1), false);
  next.disabled = true;
  const api = {
    ready(focus) { next.disabled = false; if (msg.dataset.hint) api.hint(''); if (focus) next.focus(); },
    say(t, ok) { msg.replaceChildren(...(t ? [pua(ok ? 'happy' : 'oops', levelOf(l)), el('span', {}, t)] : [])); msg.className = 'msg ' + (ok ? 'good' : 'bad'); delete msg.dataset.hint; },
    hint(t) { msg.textContent = t; msg.className = 'msg soft'; msg.dataset.hint = '1'; },
  };
  STEPS[step.type](step, box, api);
  show(bar, el('div', { className: 'step stack' }, el('p', { className: 'soft' }, `${l.title}, paso ${at + 1} de ${total}`), title, box),
    el('div', { className: 'foot' }, at ? button('Atrás', () => lesson(index, at - 1)) : '', next, msg));
  title.focus({ preventScroll: true });
}

const chordHref = key => '#/acorde/' + encodeURIComponent(key);
const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

// Diagrama con micrófono: se tocan las cuerdas de a una y marca cuál salió bien. Al completarlo, tilda el acorde.
// following() devuelve el botón para seguir con otro, si hay.
function chordCheck(key, following = () => '') {
  const c = CHORDS[key];
  const order = c.frets.map((f, i) => f >= 0 ? i : -1).filter(i => i >= 0);
  const wanted = i => STRINGS[i].midi + c.frets[i];
  const nameOf = midi => SCALE_NAMES[midi % 12];
  const board = diagram(key);
  const place = el('p', { className: 'check-place' });
  const msg = el('p', { className: 'msg', role: 'status' });
  const say = (t, ok) => { msg.replaceChildren(...(t ? [pua(ok ? 'happy' : 'oops', 'l2'), el('span', {}, t)] : [])); msg.className = 'msg ' + (ok ? 'good' : 'bad'); };
  const note = t => { msg.textContent = t; msg.className = 'msg'; };
  let at = 0, idle, busy = false;

  const mark = (i, state) => {
    board.querySelectorAll('.is-now').forEach(n => n.classList.remove('is-now'));
    const dot = board.querySelector(`[data-s="${i}"]`);
    dot.classList.remove('is-ok', 'is-bad');
    dot.classList.add(state);
    if (state !== 'is-ok') board.querySelectorAll('.str')[i].classList.add('is-now');
  };
  const ask = () => { mark(order[at], 'is-now'); place.textContent = `Cuerda ${at + 1} de ${order.length}: tocá la ${6 - order[at]}ª.`; };
  const wrong = heard => {
    const i = order[at], string = `${6 - i}ª`, fret = c.frets[i];
    mark(i, 'is-bad');
    if (heard === null) return say(`La ${string} no sonó clara. ${fret ? 'Pisá más cerca de la barrita' : 'Fijate que ningún dedo la roce'} y tocala otra vez.`, false);
    const other = order.find(k => k !== i && wanted(k) === heard);
    if (other !== undefined) return say(`Parece que tocaste la ${6 - other}ª. Ahora va la ${string}.`, false);
    const fix = !fret ? `La ${string} va al aire: que ningún dedo la pise.`
      : heard === STRINGS[i].midi ? `Está sonando al aire: apretá el dedo ${c.fingers[i]} en el traste ${fret}.`
      : `El dedo ${c.fingers[i]} va en la ${string}, traste ${fret}.`;
    say(`Sonó ${nameOf(heard)} y tiene que sonar ${nameOf(wanted(i))}. ${fix}`, false);
  };
  const rest = () => { busy = false; clearTimeout(idle); listen.hidden = false; };
  const stop = () => { if (closeMic) closeMic(); place.textContent = ''; note(''); toggle.textContent = 'Verificar con el micrófono'; clean(); };
  const clean = () => board.querySelectorAll('.is-ok, .is-bad, .is-now').forEach(n => n.classList.remove('is-ok', 'is-bad', 'is-now'));
  const wait = () => { clearTimeout(idle); idle = later(() => { stop(); note('Apagué el micrófono porque no escuché nada por un rato.'); }, 60000); };

  const heardOne = heard => {
    if (!busy) return;
    wait();
    const i = order[at];
    if (heard !== wanted(i)) return wrong(heard);
    mark(i, 'is-ok');
    vibrate(board.querySelectorAll('.str')[i]);
    at++;
    if (at < order.length) { say(at === 1 ? 'Esa salió bien. Seguí con la próxima.' : 'Bien.', true); return ask(); }
    closeMic();
    place.textContent = `${order.length} de ${order.length} cuerdas.`;
    toggle.textContent = 'Tocarlo otra vez';
    known.add(key);
    saveKnown();
    say(`¡Te salió ${key}! Ya está tildado en tu lista.`, true);
    confetti();
    next.replaceChildren(following());
    toggle.classList.toggle('alt', next.childElementCount > 0);
  };

  const toggle = button('Verificar con el micrófono', async () => {
    if (busy) return stop();
    if (!navigator.mediaDevices) return note('Este navegador no deja usar el micrófono desde acá. Probá con Chrome, o con la página publicada en https.');
    quiet();
    clean();
    next.replaceChildren();
    toggle.classList.remove('alt');
    place.textContent = '';
    toggle.disabled = true;
    note('Aceptá el permiso del micrófono.');
    let mic;
    try { mic = await openMic(8192); }
    catch (e) { note(micProblem(e)); toggle.disabled = false; return; }
    if (!board.isConnected) return mic.close();
    toggle.disabled = false;
    toggle.textContent = 'Parar';
    listen.hidden = true;
    busy = true;
    at = 0;
    closeMic = () => { closeMic = null; rest(); mic.close(); };
    note('Te escucho. Dejá el acorde armado y tocá las cuerdas de a una, sin apuro.');
    ask();
    wait();
    mic.each(35, pluckTracker(mic.rate, () => wanted(order[Math.min(at, order.length - 1)]), heardOne));
  }, false);
  const listen = button('Escuchar cómo suena', () => strum(key, board));
  const next = el('div', { className: 'check-next' });
  return el('div', { className: 'stack check' }, place, board, msg, next, el('div', { className: 'row' }, toggle, listen));
}

/* Lista de acordes */
let rootShown = ''; // la nota elegida; vacío son todas
let openLevels = new Set([0]), lastChord = null;
function chords() {
  const total = el('p', { role: 'status' });
  const lists = el('div', {});
  const tallies = [];
  const tally = () => {
    total.textContent = `Ya sabés ${known.size} de ${LIBRARY.length}. Se tildan solos cuando te salen con el micrófono, o a mano.`;
    tallies.forEach(([node, list]) => { node.textContent = `${list.filter(c => known.has(c.key)).length} de ${list.length}`; });
  };
  const row = ({ key }) => {
    const box = el('input', { type: 'checkbox', checked: known.has(key), 'aria-label': `Ya sé ${key}, ${CHORDS[key].name}`, onchange: () => {
      if (box.checked) known.add(key); else known.delete(key);
      saveKnown();
      tally();
    } });
    return el('li', { 'data-key': key }, el('label', {}, box), el('a', { href: chordHref(key) }, el('b', {}, key), el('span', {}, CHORDS[key].name), el('i', { html: MIC })));
  };
  const paint = () => {
    tallies.length = 0;
    lists.replaceChildren(...DIFFICULTY.map(([name, about], level) => {
      const found = LIBRARY.filter(c => c.level === level && (!rootShown || c.root === rootShown));
      if (!found.length) return '';
      const many = el('span', {});
      tallies.push([many, found]);
      const box = el('details', { className: 'level-box' }, el('summary', {}, el('h2', {}, name), many), el('p', { className: 'soft' }, about), el('ul', { className: 'rows' }, ...found.map(row)));
      box.open = Boolean(rootShown) || openLevels.has(level);
      box.addEventListener('toggle', () => { if (!rootShown) openLevels[box.open ? 'add' : 'delete'](level); });
      return box;
    }));
    tally();
  };
  const filter = el('select', { id: 'root', onchange: () => { rootShown = filter.value; paint(); } }, el('option', { value: '' }, 'Todas las notas'), ...ROOTS.map(([root, name]) => el('option', { value: root }, `${root}, ${name}`)));
  filter.value = rootShown;
  paint();
  show(el('div', { className: 'stack' }, el('h1', {}, 'Acordes'), total, el('div', { className: 'filter' }, el('label', { htmlFor: 'root' }, 'Mostrar'), filter), lists));
  // Al volver de un acorde, la lista queda donde estaba
  const back = lastChord && [...lists.querySelectorAll('li')].find(li => li.dataset.key === lastChord);
  lastChord = null;
  if (back) { back.closest('details').open = true; back.scrollIntoView({ block: 'center' }); }
}

function chordPage({ key, level }) {
  lastChord = key;
  const c = CHORDS[key];
  const start = c.frets.findIndex(f => f >= 0), low = firstFret(c.frets);
  const mutes = c.frets.map((f, i) => i > start && f < 0 ? `la ${6 - i}ª` : '').filter(Boolean);
  const about = [`Armalo y tocá las cuerdas de a una, desde la ${6 - start}ª. Te escucho y te digo cómo vas.`,
    low > 1 ? `El diagrama empieza en el traste ${low}.` : '',
    barreWidth(c) ? 'El índice hace cejilla: pisa varias cuerdas a la vez.' : '',
    mutes.length ? `No tienen que sonar: ${mutes.join(' ni ')}. Apagalas rozándolas con un dedo.` : ''].filter(Boolean).join(' ');
  const title = el('h1', { tabIndex: -1 }, `${key}, ${c.name}`);
  const following = () => {
    const at = LIBRARY.findIndex(o => o.key === key);
    const later = [...LIBRARY.slice(at + 1), ...LIBRARY.slice(0, at)].filter(o => !known.has(o.key));
    const found = [level, ...[0, 1, 2].filter(n => n !== level)].map(n => later.find(o => o.level === n)).find(Boolean);
    return found ? el('a', { className: 'btn', href: chordHref(found.key) }, `Siguiente: ${found.key}, ${CHORDS[found.key].name}`) : '';
  };
  show(el('div', { className: 'stack' }, el('p', { className: 'soft' }, el('a', { href: '#/acordes' }, 'Acordes'), `, ${DIFFICULTY[level][0].toLowerCase()}`), title, el('p', {}, about),
    chordCheck(key, following), el('p', { className: 'soft' }, 'Afiná antes de empezar. El sonido no sale de tu dispositivo.')));
  title.focus({ preventScroll: true });
}

/* Progreso en un link: 1-<lecciones>, 2-<lecciones>-<puntos> o 3-<lecciones>-<puntos>-<acordes>. Las lecciones son un número hexadecimal,
   un bit cada una; los puntos, dos cifras hexadecimales por canción; los acordes, una cifra cada cuatro, en el orden de LIBRARY. No pasa por ningún servidor. */
const SITE = 'https://guitarreando.github.io/app.html';
function progressLink() {
  const bits = PROGRESS_ORDER.reduce((n, id, i) => done.has(id) ? n + 2 ** i : n, 0);
  const base = location.protocol === 'https:' ? location.origin + location.pathname : SITE;
  const points = SONG_ORDER.map(id => (best[id] || 0).toString(16).padStart(2, '0')).join('');
  if (known.size) {
    let digits = '';
    for (let i = 0; i < LIBRARY.length; i += 4) digits += LIBRARY.slice(i, i + 4).reduce((n, c, k) => known.has(c.key) ? n + 2 ** k : n, 0).toString(16);
    return `${base}#/progreso/3-${bits.toString(16)}-${points}-${digits.replace(/0+$/, '')}`;
  }
  return `${base}#/progreso/${totalPoints() ? `2-${bits.toString(16)}-${points}` : `1-${bits.toString(16)}`}`;
}
// Devuelve { ids, songs, chords } con lo que trae el link, o null si no es válido.
function readProgress(code) {
  const m = code.match(/^(?:1-([0-9a-f]{1,8})|2-([0-9a-f]{1,8})-((?:[0-9a-f]{2}){1,40})|3-([0-9a-f]{1,8})-((?:[0-9a-f]{2}){1,40})-([0-9a-f]{1,200}))$/);
  if (!m) return null;
  const bits = parseInt(m[1] || m[2] || m[4], 16), scores = m[3] || m[5];
  const ids = PROGRESS_ORDER.filter((_, i) => Math.floor(bits / 2 ** i) % 2);
  // Los links viejos no traen acordes: valen los de sus lecciones
  const chords = m[6] ? LIBRARY.filter((_, i) => parseInt(m[6][i >> 2] || '0', 16) >> (i % 4) & 1).map(c => c.key) : lessonChords(ids);
  const songs = {};
  for (const [i, pair] of (scores ? scores.match(/../g) : []).entries()) {
    const points = parseInt(pair, 16);
    if (points > 100) return null;
    if (points && SONG_ORDER[i]) songs[SONG_ORDER[i]] = points;
  }
  return ids.length || Object.keys(songs).length || chords.length ? { ids, songs, chords } : null;
}
const count = (lessons, songs, chords) => {
  const parts = [lessons && (lessons === 1 ? '1 lección' : `${lessons} lecciones`), chords && (chords === 1 ? '1 acorde' : `${chords} acordes`), songs && (songs === 1 ? 'el puntaje de 1 canción' : `el puntaje de ${songs} canciones`)].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}` : parts[0];
};

// Campo para pegar el link. Hace falta en la app instalada: ahí los links se abren en el navegador, no en la app.
function pasteBox() {
  const field = el('input', { type: 'text', id: 'paste-link', className: 'link-field', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, placeholder: 'https://guitarreando.github.io/…' });
  const error = el('p', { role: 'alert' });
  return el('form', { className: 'stack paste', noValidate: true, onsubmit: e => {
    e.preventDefault();
    const text = field.value.trim();
    // Sirve el link entero, aunque venga dentro de un mensaje, o el código solo
    const found = text.match(/progreso\/([123]-[0-9a-f-]+)(?![0-9a-z])/i) || text.match(/^([123]-[0-9a-f-]+)$/i);
    const code = found && found[1].toLowerCase();
    if (code && readProgress(code)) { location.hash = `#/progreso/${code}`; return; }
    error.textContent = text ? 'Ese link no funciona. Copialo entero desde el otro dispositivo.' : 'Primero pegá el link.';
    field.focus();
  } }, el('label', { htmlFor: 'paste-link' }, 'Pegá acá el link que copiaste en el otro dispositivo:'), field, error,
  el('div', { className: 'row' }, el('button', { type: 'submit', className: 'btn alt' }, 'Traer progreso')));
}

function sendProgress() {
  if (!done.size && !totalPoints() && !known.size) {
    return show(el('div', { className: 'stack' }, el('h1', {}, 'Traé tu progreso'), el('p', {}, 'En el otro dispositivo, entrá a “Llevar o traer mi progreso” y copiá el link.'), pasteBox()));
  }
  const link = progressLink();
  const status = el('p', { role: 'status', className: 'soft' });
  const field = el('input', { type: 'text', readOnly: true, value: link, className: 'link-field', 'aria-label': 'Tu link de progreso', onfocus: e => e.target.select() });
  const copy = button('Copiar link', async () => {
    try { await navigator.clipboard.writeText(link); status.textContent = 'Link copiado.'; }
    catch { field.focus(); field.select(); status.textContent = 'No pude copiarlo. Está seleccionado: copialo a mano.'; }
  }, false);
  const actions = el('div', { className: 'row' }, copy);
  if (navigator.share) actions.append(button('Compartir', () => navigator.share({ title: 'Mi progreso en Guitarreando', url: link }).catch(() => {})));
  const qr = el('div', { className: 'qr' });
  show(el('div', { className: 'stack' }, el('h1', {}, 'Llevá tu progreso a otro dispositivo'),
    el('p', {}, `Escaneá este código con el otro dispositivo, o mandate el link. Lleva ${count(done.size, Object.keys(best).length, known.size)}.`),
    qr, field, actions, status,
    el('p', { className: 'soft' }, 'También sirve de respaldo. Guarda lo que hiciste hasta hoy: si avanzás más, hacé uno nuevo. Solo lleva qué lecciones terminaste, tus acordes y tus puntos, ningún dato tuyo.'),
    el('h2', {}, 'Traer progreso a este dispositivo'), pasteBox()));
  const draw = () => {
    const code = qrcode(0, 'M');
    code.addData(link);
    code.make();
    const n = code.getModuleCount();
    let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    qr.innerHTML = `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="Código QR con tu link de progreso" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
  };
  if (window.qrcode) return draw();
  document.head.append(el('script', { src: 'js/qrcode.js', onload: draw, onerror: () => qr.remove() }));
}

function receiveProgress(code) {
  const got = readProgress(code);
  const go = label => el('a', { className: 'btn', href: '#/' }, label);
  if (!got) return show(el('div', { className: 'stack' }, el('h1', {}, 'Este link no funciona'), el('p', {}, 'Puede estar cortado. Copialo entero desde el otro dispositivo, o escaneá el código QR. Tu progreso en este dispositivo no cambió.'), go('Ir a las lecciones')));
  const extra = got.ids.filter(id => !done.has(id));
  const better = Object.keys(got.songs).filter(id => got.songs[id] > (best[id] || 0));
  const fresh = got.chords.filter(k => !known.has(k));
  if (!extra.length && !better.length && !fresh.length) return show(el('div', { className: 'stack' }, el('h1', {}, 'Ya tenés todo este progreso'), el('p', {}, 'Este dispositivo tiene lo mismo, o más.'), go('Ir a las lecciones')));
  show(el('div', { className: 'stack' }, el('h1', {}, 'Traer tu progreso'),
    el('p', {}, `Este link suma ${count(extra.length, better.length, fresh.length)} a este dispositivo.${done.size || totalPoints() || known.size ? ' No se pierde nada de lo que ya hiciste acá.' : ''}`),
    el('div', { className: 'row' }, button('Sumar a este dispositivo', () => {
      extra.forEach(id => done.add(id));
      save();
      fresh.forEach(k => known.add(k));
      saveKnown();
      better.forEach(id => { best[id] = got.songs[id]; });
      saveSongs();
      location.replace('#/');
    }, false), el('a', { className: 'btn alt', href: '#/' }, 'Ahora no'))));
}

// Diagnóstico del sonido. Se llega tocando el número de versión.
function soundPage() {
  const text = el('pre', { className: 'diary' });
  const status = el('p', { role: 'status', className: 'soft' });
  const update = () => { text.textContent = Sound.report(); };
  const test = button('Probar sonido', () => { Sound.note(64); update(); later(update, 1800); }, false);
  const copy = button('Copiar diagnóstico', async () => {
    update();
    try { await navigator.clipboard.writeText(text.textContent); status.textContent = 'Copiado.'; }
    catch { status.textContent = 'No pude copiarlo. Sacale una captura.'; }
  });
  show(el('div', { className: 'stack' }, el('h1', {}, '¿No suena?'),
    el('p', {}, 'Tocá “Probar sonido”. Si no escuchás nada, tocalo otra vez a los dos segundos. Si sigue igual, cerrá la app del todo y volvé a abrirla.'),
    el('div', { className: 'row' }, test, copy), status, text,
    el('p', { className: 'soft' }, 'Esto queda en tu dispositivo. Solo sale si lo copiás y lo mandás.')));
  update();
}

function route() {
  quiet();
  const [, page, id] = location.hash.split('/');
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (a.dataset.nav === (['acordes', 'afinador', 'canciones'].includes(page) ? page : { cancion: 'canciones', acorde: 'acordes' }[page] || 'home')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (page === 'acordes') return chords();
  const chord = page === 'acorde' && LIBRARY.find(c => encodeURIComponent(c.key) === id);
  if (chord) return chordPage(chord);
  if (page === 'afinador') return tunerPage();
  if (page === 'sonido') return soundPage();
  if (page === 'canciones') return songsPage();
  const song = page === 'cancion' && SONGS.find(s => s.id === id);
  if (song) return songPage(song);
  if (page === 'progreso') return id ? receiveProgress(id) : sendProgress();
  const i = LESSONS.findIndex(l => l.id === id);
  if (page === 'leccion' && i >= 0 && isOpen(i)) return lesson(i);
  home();
}
document.querySelector('.brand').prepend(pua());
window.addEventListener('hashchange', route);
route();
