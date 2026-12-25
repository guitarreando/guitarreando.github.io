// Cuerda pulsada sintetizada (Karplus-Strong): no hacen falta archivos de audio.
const Sound = (() => {
  let ctx, out, stale = false;
  const cache = new Map();
  const live = new Set();

  // En iPhone, "playback" hace que suene aunque esté en modo silencio, como un reproductor de música.
  // Con el micrófono abierto hace falta "play-and-record".
  function session(type) {
    try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* navegador sin soporte */ }
  }

  // En iPhone el audio puede quedar mudo, aunque diga que anda, después de usar el micrófono o de una pausa.
  // renew() lo marca y el próximo toque lo arma de nuevo: tiene que ser en un toque para que el celular lo permita.
  function renew() { stale = true; }
  function rebuild() {
    stale = false;
    if (!ctx) return;
    const old = ctx;
    ctx = null;
    cache.clear();
    setTimeout(() => old.close().catch(() => {}), 1000);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) renew(); });

  function init() {
    if (!ctx) {
      session('playback');
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createDynamicsCompressor();
      out.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  // Los celulares habilitan el sonido al levantar el dedo, no al apoyarlo.
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
    document.addEventListener(type, () => {
      if (stale) rebuild();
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
  function note(midi, delay = 0, volume = 0.6, glide = 0) {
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

  return { note, chord, stop, session, renew };
})();
