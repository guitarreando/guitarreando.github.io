// Cuerda pulsada sintetizada (Karplus-Strong): no hacen falta archivos de audio.
const Sound = (() => {
  let ctx, out, rate = 0, stale = false;
  const cache = new Map();
  const live = new Set();

  // En iPhone, "playback" hace que suene aunque esté en modo silencio, como un reproductor de música.
  // Con el micrófono abierto hace falta "play-and-record".
  let mode = 'auto';
  function session(type) {
    mode = type;
    try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* navegador sin soporte */ }
  }
  const micOpen = () => mode === 'play-and-record';

  // Últimos sucesos, para la pantalla de diagnóstico. No sale del dispositivo.
  const diary = [];
  function log(what) {
    diary.push(`${new Date().toTimeString().slice(0, 8)} ${what}${ctx ? ` [${ctx.state} ${ctx.currentTime.toFixed(1)}]` : ''}`);
    if (diary.length > 40) diary.shift();
  }

  // Al bloquearse o salir de la app, iOS cierra la salida de sonido pero el audio sigue diciendo que anda.
  // La reabre una pausa que haya terminado de verdad seguida de un resume(), y tiene que ser en un toque.
  // Un resume() antes de que termine la pausa la deja muda.
  // Mismo problema y solución: https://github.com/pixijs/sound/pull/423
  let repairing = 0, lastTouch = 0, mark = null;
  function renew() { stale = true; }
  function repair() {
    const mine = ctx, id = ++repairing;
    stale = false;
    mark = null;
    log('reparar');
    const done = () => { if (repairing === id) repairing = 0; };
    // iOS puede dejar la pausa sin terminar: pasado un segundo se permite otro intento.
    setTimeout(done, 1000);
    const paused = mine.state === 'interrupted' ? Promise.resolve() : mine.suspend();
    paused.then(() => (mine === ctx && !document.hidden ? mine.resume() : undefined))
      .catch(e => log('falló ' + e.name))
      .then(() => { done(); log('reparado'); });
    // Si el reloj sigue quieto, se descarta: el próximo toque arma uno nuevo, con el viejo ya cerrado.
    setTimeout(() => {
      if (mine !== ctx || document.hidden) return;
      const before = mine.currentTime;
      setTimeout(() => {
        if (mine !== ctx || document.hidden || mine.currentTime > before) return;
        log('sigue quieto, se descarta');
        ctx = null;
        repairing = 0;
        mine.close().catch(() => {});
      }, 400);
    }, 1200);
  }
  // El reloj del audio tiene que avanzar igual que el real. Si se atrasó, estuvo frenado.
  function stuck(now) {
    const late = mark && ctx ? (now - mark.real) / 1000 - (ctx.currentTime - mark.audio) : 0;
    mark = ctx && ctx.state === 'running' ? { real: now, audio: ctx.currentTime } : null;
    return late > 2;
  }
  document.addEventListener('visibilitychange', () => {
    log(document.hidden ? 'sale' : 'vuelve');
    if (!document.hidden || !isApple || !ctx) return;
    stop();
    renew();
    ctx.suspend().catch(() => {});
  });

  function init() {
    if (!ctx) {
      if (!micOpen()) session('playback');
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (rate !== ctx.sampleRate) { cache.clear(); rate = ctx.sampleRate; }
      out = ctx.createDynamicsCompressor();
      out.connect(ctx.destination);
      stale = false;
      log('nuevo');
    }
    if (ctx.state !== 'running' && !repairing) ctx.resume().catch(() => {});
  }

  // Los celulares habilitan el sonido al levantar el dedo, no al apoyarlo.
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
    document.addEventListener(type, e => {
      if (type === 'pointerup' && e.pointerType !== 'mouse') return; // con el dedo vale touchend
      const now = Date.now();
      const idle = isApple && now - lastTouch > 15000 && !live.size;
      lastTouch = now;
      const late = stuck(now);
      if (repairing) return;
      if (ctx && !micOpen() && (stale || idle || late)) return repair();
      if (!ctx || ctx.state !== 'running') init();
    }, { capture: true, passive: true });
  }

  function sample(midi) {
    if (cache.has(midi)) return cache.get(midi);
    const sr = ctx.sampleRate;
    const freq = 440 * 2 ** ((midi - 69) / 12);
    const n = Math.floor(sr / freq - 0.5);
    const buffer = ctx.createBuffer(1, Math.floor(sr * 3.5), sr);
    const d = buffer.getChannelData(0);
    let prev = 0, mean = 0;
    for (let i = 0; i < n; i++) {
      prev = 0.5 * prev + 0.5 * (Math.random() * 2 - 1);
      d[i] = prev;
      mean += prev / n;
    }
    for (let i = 0; i < n; i++) d[i] -= mean;
    for (let i = n; i < d.length; i++) d[i] = 0.998 * 0.5 * (d[i - n] + (d[i - n - 1] || 0));
    // Mismo volumen para todas las notas: sin esto las graves casi no se oyen en un parlante chico.
    let peak = 0;
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    for (let i = 0; i < d.length; i++) d[i] *= 0.8 / peak;
    const fade = Math.floor(sr * 0.4);
    for (let i = 0; i < fade; i++) d[d.length - 1 - i] *= i / fade;
    // El lazo dura n + 0.5 muestras; la velocidad corrige la diferencia para afinar exacto.
    const s = { buffer, rate: freq * (n + 0.5) / sr };
    cache.set(midi, s);
    return s;
  }

  // glide: segundos que tarda en subir hasta la nota, como al tensar una cuerda floja.
  // length: segundos hasta que se apaga; sin eso, queda sonando.
  function note(midi, delay = 0, volume = 0.6, glide = 0, length = 0) {
    if (document.hidden && isApple) return; // se juntarían todas al volver
    init();
    const { buffer, rate } = sample(midi);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    if (glide) {
      const at = ctx.currentTime + delay;
      src.playbackRate.setValueAtTime(rate * 0.55, at);
      src.playbackRate.exponentialRampToValueAtTime(rate, at + glide);
    }
    gain.gain.value = volume;
    src.connect(gain).connect(out);
    src.start(ctx.currentTime + delay);
    if (length) {
      const end = ctx.currentTime + delay + length;
      gain.gain.setValueAtTime(volume, Math.max(ctx.currentTime, end - 0.05));
      gain.gain.linearRampToValueAtTime(0, end);
      src.stop(end + 0.02);
    }
    live.add(src);
    src.onended = () => live.delete(src);
  }

  function chord(key, gap = 0.035) {
    let i = 0;
    CHORDS[key].frets.forEach((f, s) => {
      if (f >= 0) note(STRINGS[s].midi + f, gap * i++, 0.4);
    });
  }

  function stop() {
    live.forEach(s => s.stop());
    live.clear();
  }

  // Texto para la pantalla de diagnóstico.
  function report() {
    return [`Versión ${VERSION}`, navigator.userAgent, `App instalada: ${installed() ? 'sí' : 'no'}`,
      `Modo: ${navigator.audioSession ? navigator.audioSession.type : 'sin soporte'}`, ...diary].join('\n');
  }

  return { note, chord, stop, session, renew, report };
})();
