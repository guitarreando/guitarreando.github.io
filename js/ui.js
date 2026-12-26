// Piezas que comparten la portada y la app.
let timers = [];

const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'style' || k.includes('-') || k === 'role') node.setAttribute(k, v);
    else node[k] = v;
  }
  node.append(...kids);
  return node;
}

/* La púa que acompaña. mood: ok, happy, oops, done */
function pua(mood = 'ok', className = '') {
  const eyes = '<circle class="ink" cx="35" cy="36" r="5.5"/><circle class="ink" cx="65" cy="36" r="5.5"/>';
  const face = {
    ok: eyes + '<path class="pen" d="M39 51Q50 61 61 51"/>',
    happy: '<path class="pen" d="M28 38Q35 28 42 38M58 38Q65 28 72 38"/><path class="ink" d="M36 48H64Q62 67 50 67T36 48Z"/>',
    oops: eyes + '<circle class="pen" cx="50" cy="57" r="5"/>',
    done: '<path class="pen" style="stroke-width:9" d="M33 42L46 55L68 30"/>',
    plain: '',
  }[mood];
  const box = document.createElement('div');
  box.innerHTML = `<svg class="pua ${className}" viewBox="0 0 100 100" aria-hidden="true"><path class="body" d="M50 98C44 98 36 88 28 74C16 54 6 34 6 18C6 8 28 4 50 4C72 4 94 8 94 18C94 34 84 54 72 74C64 88 56 98 50 98Z"/>${face}</svg>`;
  return box.firstChild;
}
function vibrate(node) {
  node.classList.remove('vib');
  void node.getBoundingClientRect();
  node.classList.add('vib');
}
// Hace sonar el acorde y mueve en el diagrama cada cuerda que suena.
function strum(key, box, gap = 0.035) {
  Sound.stop();
  Sound.chord(key, gap);
  const lines = box.querySelectorAll('.str');
  let i = 0;
  CHORDS[key].frets.forEach((f, s) => { if (f >= 0) later(() => vibrate(lines[s]), gap * 1000 * i++); });
}

/* Diagramas. Muestran cuatro trastes. Si el acorde no entra en los primeros, arrancan más arriba y lo dice el número del costado. */
const firstFret = frets => Math.max(...frets) > 4 ? Math.min(...frets.filter(f => f > 0)) : 1;
function diagram(key, onTap, base = 1) {
  const c = typeof key === 'string' ? CHORDS[key] : key; // un acorde, o una nota suelta { name, frets, fingers }
  if (c) base = firstFret(c.frets);
  const x = i => 30 + i * 36;
  let s = '<rect class="wood" x="18" y="40" width="204" height="234" rx="6"/>';
  for (let f = 1; f <= 4; f++) s += `<line class="fret" x1="18" x2="222" y1="${40 + f * 58}" y2="${40 + f * 58}"/>`;
  s += base === 1 ? '<line class="nut" x1="20" x2="220" y1="40" y2="40"/>' : `<line class="fret" x1="18" x2="222" y1="40" y2="40"/><text class="small" x="8" y="74">${base}</text>`;
  let bars = '';
  if (c) for (const n of [1, 2, 3, 4]) {
    const at = c.fingers.map((g, i) => g === n ? i : -1).filter(i => i >= 0);
    if (at.length > 1) bars += `<line class="barre" x1="${x(at[0])}" x2="${x(at[at.length - 1])}" y1="${11 + (c.frets[at[0]] - base + 1) * 58}" y2="${11 + (c.frets[at[0]] - base + 1) * 58}"/>`;
  }
  let dots = '';
  for (let i = 0; i < 6; i++) {
    s += `<line class="str" stroke-width="${4.2 - i * 0.5}" x1="${x(i)}" x2="${x(i)}" y1="40" y2="272"/>`;
    s += `<text class="small" x="${x(i)}" y="294">${6 - i}ª</text>`;
    if (!c || c.frets[i] === null) continue;
    if (c.frets[i] < 0) s += `<text x="${x(i)}" y="26">×</text>`;
    else if (!c.frets[i]) s += `<circle class="open" data-s="${i}" cx="${x(i)}" cy="20" r="6"/>`;
    else {
      const y = 11 + (c.frets[i] - base + 1) * 58;
      dots += `<circle class="finger" data-s="${i}" cx="${x(i)}" cy="${y}" r="17"/><text class="finger-n" x="${x(i)}" y="${y + 7}">${c.fingers[i]}</text>`;
    }
  }
  s += bars + dots;
  const label = c ? `${typeof key === 'string' ? key : c.name}: ` + c.frets.map((f, i) => f === null ? '' : `${6 - i}ª ${f < 0 ? 'no se toca' : f ? `traste ${f} dedo ${c.fingers[i]}` : 'al aire'}`).filter(Boolean).join(', ') : 'Mástil vacío';
  const box = el('div', { className: 'diagram', html: `<svg viewBox="0 0 240 300" role="img" aria-label="${label}">${s}</svg>` });
  if (onTap) {
    const taps = el('div', { className: 'taps' });
    for (let f = base; f < base + 4; f++) for (let n = 6; n >= 1; n--) {
      const b = el('button', { type: 'button', 'aria-label': `Cuerda ${n}, traste ${f}`, onclick: () => { vibrate(box.querySelectorAll('.str')[6 - n]); onTap(n, f, b); } });
      taps.append(b);
    }
    box.append(taps);
  }
  return box;
}

/* App instalable: funciona sin internet después de la primera visita */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
let installEvent = null;
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// Botón donde el navegador deja instalar; en iPhone y iPad, la explicación, porque ahí se hace a mano.
function installBox() {
  const box = el('div', { className: 'install' });
  paintInstall(box);
  return box;
}
function paintInstall(box) {
  if (installed()) return box.replaceChildren();
  if (installEvent) {
    return box.replaceChildren(el('button', { type: 'button', className: 'btn alt', onclick: async () => {
      const event = installEvent;
      installEvent = null;
      await event.prompt();
      paintAllInstall();
    } }, 'Instalar la app'));
  }
  box.replaceChildren(isApple ? el('p', {}, 'Para tenerla como app: tocá Compartir y después “Agregar a inicio”.') : '');
}
const paintAllInstall = () => document.querySelectorAll('.install').forEach(paintInstall);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; paintAllInstall(); });
addEventListener('appinstalled', () => { installEvent = null; paintAllInstall(); });

/* Versión nueva. La app instalada suele quedar en pausa con la página vieja: al volver, se fija si cambió. */
let lastCheck = 0;
// 1.10.0 es más nueva que 1.9.0: se compara número por número, no como texto.
function isNewer(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
}
async function checkVersion() {
  if (document.hidden || !location.protocol.startsWith('http') || document.querySelector('.update') || Date.now() - lastCheck < 30000) return;
  lastCheck = Date.now();
  try {
    const response = await fetch('js/version.js', { cache: 'no-cache' });
    const found = response.ok && (await response.text()).match(/VERSION = '(\d+\.\d+\.\d+)'/);
    if (!found || !isNewer(found[1], VERSION) || document.querySelector('.update')) return;
    document.body.prepend(el('div', { className: 'update', role: 'status' }, el('span', {}, 'Hay una versión nueva.'),
      el('button', { type: 'button', onclick: () => location.reload() }, 'Actualizar')));
  } catch { /* sin internet: se fija la próxima vez */ }
}
document.addEventListener('visibilitychange', checkVersion);
for (const type of ['pageshow', 'focus', 'online']) addEventListener(type, checkVersion);

/* Pantalla despierta mientras practicás: con las manos en la guitarra no hay cómo tocarla. Se suelta a los 5 minutos sin uso. */
let awake = null, sleepTimer;
async function keepAwake() {
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => { if (awake) awake.release(); }, 5 * 60000);
  if (awake || document.hidden || !navigator.wakeLock) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (awake) return lock.release();
    awake = lock;
    lock.addEventListener('release', () => { awake = null; });
  } catch { /* batería baja o sin permiso: se bloquea como siempre */ }
}
if (document.body.classList.contains('app')) document.addEventListener('click', keepAwake);

document.querySelector('.bottom p').append(el('small', {}, ' (', el('a', { href: (document.body.classList.contains('app') ? '' : 'app.html') + '#/sonido' }, `versión ${VERSION}`), ')'));
