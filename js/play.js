// Sección Canciones: aprenderlas por partes, tocarlas y sumar puntos.
const SONGS_KEY = 'guitarreando-canciones';
let best = {}; // mejor puntaje de cada canción, de 0 a 100
try {
  const saved = JSON.parse(localStorage.getItem(SONGS_KEY)) || {};
  SONG_ORDER.forEach(id => { if (Number.isInteger(saved[id]) && saved[id] > 0 && saved[id] <= 100) best[id] = saved[id]; });
} catch { /* sin almacenamiento, los puntos duran esta visita */ }
function saveSongs() {
  try { localStorage.setItem(SONGS_KEY, JSON.stringify(best)); } catch { /* idem */ }
}
// Suelta la última grabación. La llama quiet() al cambiar de pantalla.
let dropClip = () => {};
const totalPoints = () => Object.values(best).reduce((a, b) => a + b, 0);

function picks(points) {
  const n = picksFor(points);
  return el('span', { className: 'picks', role: 'img', 'aria-label': `${n} de 3 púas` }, ...[1, 2, 3].map(i => pua(i <= n ? 'happy' : 'plain', i <= n ? 'l2' : 'empty')));
}

async function shareText(text, url, status) {
  if (navigator.share) return navigator.share({ text, url }).catch(() => {});
  try { await navigator.clipboard.writeText(`${text} ${url}`); status.textContent = 'Mensaje copiado. Pegalo donde quieras.'; }
  catch { status.textContent = `${text} ${url}`; }
}

// En iPhone y iPad la descarga falla en la app instalada: ahí se usa el menú de compartir, que deja guardar en Archivos.
async function keepClip(blob, url, name) {
  const file = new File([blob], name, { type: blob.type });
  if (isApple && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const link = el('a', { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
}

function songsPage() {
  const total = totalPoints();
  const status = el('p', { role: 'status', className: 'soft' });
  show(el('div', { className: 'stack' }, el('h1', {}, 'Canciones'),
    el('p', {}, 'Aprendelas por partes. Cuando te animes, tocalas: la app te escucha, te da púas y te deja oírte.'),
    done.has('tablatura') || total ? '' : el('p', { className: 'soft' }, 'Se leen en tablatura. Si todavía no la viste, seguí primero las lecciones hasta la 6.'),
    total ? el('p', { className: 'total' }, el('strong', {}, String(total)), ` de ${SONGS.length * 100} puntos`) : '',
    el('ol', { className: 'songs' }, ...SONGS.map((s, i) => el('li', {}, el('a', { href: '#/cancion/' + s.id, className: 'song l' + (i + 1) },
      pua(best[s.id] ? 'happy' : 'ok'),
      el('span', { className: 'words' }, el('span', { className: 'name' }, s.title), el('small', {}, s.by), el('small', {}, `${s.level}. ${s.about}`)),
      best[s.id] ? el('span', { className: 'score' }, picks(best[s.id]), el('small', {}, `${best[s.id]} puntos`)) : '')))),
    total ? button('Desafiar a un amigo', () => shareText(`Tengo ${total} puntos tocando canciones en Guitarreando. ¿Me ganás?`, SITE + '#/canciones', status)) : '', status));
}

const plainBars = bars => {
  const starts = [];
  let at = 0;
  bars.forEach(b => { starts.push(at); at += b.length; });
  const notes = bars.flat();
  return { notes: notes.map(([s, f]) => [s, f]), beats: notes.map(n => n[2]), starts };
};

function songPage(song, at = 0) {
  quiet();
  const last = song.parts.length;
  const names = [...song.parts.map(p => p[0]), 'Tocala'];
  const title = el('h1', { tabIndex: -1 }, song.title);
  const box = el('div', { className: 'stack' });
  const tabs = el('div', { className: 'parts' }, ...names.map((n, i) => el('button', { type: 'button', 'aria-pressed': String(i === at), onclick: () => songPage(song, i) }, n)));
  show(el('div', { className: 'stack l' + (SONGS.indexOf(song) + 1) }, el('p', { className: 'soft' }, el('a', { href: '#/canciones' }, 'Canciones'), `, ${song.by}`), title, tabs, box));
  if (at === last) playPanel(song, box);
  else {
    const [, from, to, html] = song.parts[at];
    STEPS.tab({ html, ms: song.ms, real: song.real, ...plainBars(song.bars.slice(from - 1, to)) }, box, { ready() {} });
    box.append(button(at === last - 1 ? 'Ya la sé, quiero tocarla' : 'Siguiente parte', () => songPage(song, at + 1), false));
  }
  title.focus({ preventScroll: true });
}

function playPanel(song, box) {
  const { notes, beats, starts } = plainBars(song.bars);
  const wanted = notes.map(([s, f]) => midiAt(s, f));
  const tab = tabTable(notes.map(n => [n]), starts, beats);
  const cells = notes.map((_, i) => tab.querySelector(`td[data-i="${i}"] span`));
  const big = el('p', { className: 'tuner-note', 'aria-hidden': 'true' }, '♪');
  const status = el('p', { className: 'tuner-status', role: 'status' }, 'Afiná la guitarra, ponete cerca del micrófono y tocá Empezar.');
  const panel = el('div', { className: 'tuner' }, big, status);
  const result = el('div', { className: 'stack' });
  let heard = [], busy = false, silence, clip = null;

  // El audio vive solo en memoria: se suelta al grabar de nuevo o al salir.
  const forget = () => { if (clip) URL.revokeObjectURL(clip); clip = null; };
  dropClip = forget;
  const paint = (match, reached) => {
    cells.forEach((c, i) => { c.className = match[i] ? 'hit' : i < reached ? 'missed' : i === reached ? 'next' : ''; });
    const c = cells[Math.min(reached, cells.length - 1)].parentNode;
    tab.scrollLeft = c.offsetLeft - tab.clientWidth / 2;
  };

  const finish = async (mic, recorder, chunks) => {
    if (!busy) return;
    busy = false;
    clearTimeout(silence);
    if (recorder && recorder.state !== 'inactive') {
      await new Promise(ok => { recorder.onstop = ok; recorder.stop(); setTimeout(ok, 1500); });
    }
    closeMic = null;
    mic.close();
    if (!box.isConnected) return;
    const { match } = follow(heard, wanted);
    const { hits, steady, points } = grade(match, beats);
    start.textContent = 'Tocarla otra vez';
    start.hidden = false;
    end.hidden = true;
    big.textContent = '♪';
    if (!points) {
      paint(match, 0);
      status.textContent = heard.length ? 'No reconocí la canción. Fijate que la guitarra esté afinada y probá de nuevo.' : 'No escuché ninguna nota. Acercá la guitarra al micrófono y probá de nuevo.';
      return;
    }
    paint(match, notes.length);
    tab.scrollLeft = 0;
    const before = best[song.id] || 0;
    if (points > before) { best[song.id] = points; saveSongs(); }
    status.textContent = `Acertaste ${hits} de ${notes.length} notas.`;
    const pulse = steady >= .8 ? 'Llevaste un pulso parejo.' : steady >= .5 ? 'El pulso se movió un poco: probá contar mientras tocás.' : 'Ahora buscá un pulso más parejo. Más lento también vale.';
    const note = el('p', { role: 'status', className: 'soft' });
    const heading = el('h2', { tabIndex: -1 }, `${points} puntos`);
    result.replaceChildren(picks(points), heading,
      el('p', {}, `${!before ? 'Primera vez que la tocás.' : points > before ? `Le ganaste a tu mejor marca, que era ${before}.` : `Tu mejor marca sigue siendo ${before}.`} ${pulse}`));
    if (chunks.length) {
      const blob = new Blob(chunks, { type: recorder.mimeType });
      clip = URL.createObjectURL(blob);
      const ext = /mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
      result.append(el('audio', { controls: true, src: clip, 'aria-label': 'Tu grabación' }),
        button('Guardar mi grabación', () => keepClip(blob, clip, `guitarreando-${song.id}.${ext}`)),
        el('p', { className: 'soft' }, 'La grabación está solo en tu dispositivo. Si no la guardás, se borra al salir.'));
    }
    result.append(button('Desafiar a un amigo', () => shareText(`Hice ${points} puntos tocando ${song.title} en Guitarreando. ¿Me ganás?`, `${SITE}#/cancion/${song.id}`, note)), note);
    heading.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest' });
    if (points > before && picksFor(points) > 1) confetti();
  };

  const begin = async () => {
    if (!navigator.mediaDevices) { status.textContent = 'Este navegador no deja usar el micrófono desde acá. Probá con Chrome, o con la página publicada en https.'; return; }
    quiet();
    result.replaceChildren();
    start.disabled = true;
    status.textContent = 'Aceptá el permiso del micrófono.';
    let mic;
    try { mic = await openMic(4096); }
    catch (e) { status.textContent = micProblem(e); start.disabled = false; return; }
    if (!box.isConnected) return mic.close();
    start.disabled = false;
    start.hidden = true;
    busy = true;
    heard = [];
    const chunks = [];
    let recorder = null;
    try {
      recorder = new MediaRecorder(mic.stream);
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    } catch { /* sin grabación, el puntaje funciona igual */ }
    closeMic = () => { busy = false; closeMic = null; clearTimeout(silence); if (recorder && recorder.state !== 'inactive') recorder.stop(); mic.close(); };
    const stop = () => finish(mic, recorder, chunks);
    end.onclick = stop;
    paint(Array(notes.length).fill(null), 0);
    panel.scrollIntoView({ block: 'start' });

    const wait = ms => { clearTimeout(silence); silence = later(stop, ms); };
    const go = () => {
      Sound.stop();
      end.hidden = false;
      big.textContent = '♪';
      status.textContent = 'Dale, a tu ritmo. Si te equivocás, seguí.';
      if (recorder) recorder.start();
      wait(20000);
      const track = noteTracker(mic.rate, n => {
        heard.push(n);
        const { match, reached } = follow(heard, wanted);
        paint(match, reached);
        big.textContent = SCALE_NAMES[((Math.round(n.midi) % 12) + 12) % 12];
        wait(reached === notes.length ? 1800 : 8000);
      }, () => sameGap(heard, wanted, beats, song.ms));
      mic.each(35, track);
    };
    const countIn = n => {
      if (n > 4) return go();
      big.textContent = String(n);
      status.textContent = 'Preparate…';
      Sound.stop();
      Sound.note(76, 0, .3);
      later(() => countIn(n + 1), song.ms);
    };
    countIn(1);
  };

  const start = button('Empezar', begin, false);
  const end = button('Terminé', () => {});
  end.hidden = true;
  box.append(el('p', {}, 'Cuento hasta cuatro y tocás la canción entera. La app te sigue: no hace falta ir rápido.'),
    panel, el('div', { className: 'row' }, start, end), result, tab,
    el('p', { className: 'soft' }, 'El puntaje mira sobre todo las notas, y un poco el pulso. Siempre queda guardada tu mejor marca. El sonido no sale de tu dispositivo.'));
}
const SCALE_NAMES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
