// Detección de altura por el método YIN. Devuelve Hz, o null si no hay una nota clara.
function detectPitch(input, sampleRate) {
  // Pasabajos de dos polos cerca de 900 Hz: saca ruido y deja lo que define la nota.
  const x = new Float32Array(input.length);
  const k = 1 - Math.exp(-2 * Math.PI * 900 / sampleRate);
  let p1 = 0, p2 = 0, energy = 0;
  for (let i = 0; i < x.length; i++) {
    p1 += k * (input[i] - p1);
    p2 += k * (p1 - p2);
    x[i] = p2;
    energy += p2 * p2;
  }
  if (Math.sqrt(energy / x.length) < 0.002) return null;

  const minLag = Math.floor(sampleRate / 450);
  const maxLag = Math.ceil(sampleRate / 60);
  const size = Math.min(3200, x.length - maxLag - 2);
  const diff = new Float32Array(maxLag + 2);
  const norm = new Float32Array(maxLag + 2).fill(1);
  let sum = 0;
  const difference = lag => {
    let d = 0;
    for (let i = 0; i < size; i++) { const e = x[i] - x[i + lag]; d += e * e; }
    return d;
  };
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    const d = difference(lag);
    diff[lag] = d;
    sum += d;
    norm[lag] = sum ? d * lag / sum : 1;
  }
  let best = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (norm[lag] < 0.15) {
      while (lag < maxLag && norm[lag + 1] < norm[lag]) lag++;
      best = lag;
      break;
    }
  }
  if (best < 0) return null;
  // Mínimo exacto entre muestras, con una parábola.
  const refine = (center, reach) => {
    let at = Math.round(center), low = Infinity;
    for (let lag = Math.round(center - reach); lag <= center + reach; lag++) {
      const d = difference(lag);
      if (d < low) { low = d; at = lag; }
    }
    const a = difference(at - 1), b = low, c = difference(at + 1);
    const curve = a - 2 * b + c;
    return at + (curve > 0 ? Math.max(-1, Math.min(1, (a - c) / (2 * curve))) : 0);
  };
  // Medir 2, 4, 8... ciclos juntos reparte el error entre todos.
  let period = refine(best, 2);
  for (let n = 2; n * period * 1.03 + size + 2 < x.length; n *= 2) period = refine(n * period, Math.max(2, n * period * 0.012)) / n;
  return sampleRate / period;
}

const centsFrom = (hz, midi) => 1200 * Math.log2(hz / (440 * 2 ** ((midi - 69) / 12)));

// Abre el micrófono. each(ms, fn) entrega fn(muestras, milisegundos) cada tanto; close() lo apaga.
async function openMic(size) {
  Sound.session('play-and-record');
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (e) {
    Sound.session('playback');
    Sound.renew();
    throw e;
  }
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = size;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const data = new Float32Array(size);
  let timer;
  return {
    stream,
    rate: ctx.sampleRate,
    each(ms, fn) {
      timer = setInterval(() => { analyser.getFloatTimeDomainData(data); fn(data, ctx.currentTime * 1000); }, ms);
    },
    close() {
      clearInterval(timer);
      stream.getTracks().forEach(t => t.stop());
      ctx.close();
      Sound.session('playback');
      Sound.renew();
    },
  };
}
const micProblem = e => e.name === 'NotAllowedError' ? 'No hay permiso para usar el micrófono. Habilitalo en el navegador y probá de nuevo.'
  : e.name === 'NotFoundError' ? 'No encontré ningún micrófono conectado.'
  : 'No pude abrir el micrófono. Fijate si lo está usando otra aplicación.';

// Llama onPitch(hz | null) unas 14 veces por segundo. Devuelve la función para cerrar el micrófono.
async function listenPitch(onPitch) {
  const mic = await openMic(8192);
  mic.each(70, data => onPitch(detectPitch(data, mic.rate)));
  return mic.close;
}
