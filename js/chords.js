// Biblioteca de acordes. Los abiertos están escritos uno por uno; el resto sale de dibujos que se corren por el mástil.
// Dibujo: [cuerda de la fundamental, trastes contados desde la fundamental, dedos], de la 6ª a la 1ª. x = no se toca.
const ROOTS = [['C', 'Do'], ['C#', 'Do sostenido'], ['D', 'Re'], ['Eb', 'Mi bemol'], ['E', 'Mi'], ['F', 'Fa'], ['F#', 'Fa sostenido'], ['G', 'Sol'], ['Ab', 'La bemol'], ['A', 'La'], ['Bb', 'Si bemol'], ['B', 'Si']];

// notes: distancia en semitonos de cada nota a la fundamental.
// open: acordes con cuerdas al aire, como 'trastes / dedos'.
const TYPES = [
  { id: '', name: 'mayor', notes: [0, 4, 7], open: {}, shapes: [[6, '0 2 2 1 0 0', '1 3 4 2 1 1'], [5, 'x 0 2 2 2 0', 'x 1 2 3 4 1']] },
  { id: 'm', name: 'menor', notes: [0, 3, 7], open: {}, shapes: [[6, '0 2 2 0 0 0', '1 3 4 1 1 1'], [5, 'x 0 2 2 1 0', 'x 1 3 4 2 1']] },
  { id: '7', name: 'séptima', notes: [0, 4, 7, 10], open: { C: 'x 3 2 3 1 0 / x 3 2 4 1 0', G: '3 2 0 0 0 1 / 3 2 0 0 0 1' },
    shapes: [[6, '0 2 0 1 0 0', '1 3 1 2 1 1'], [5, 'x 0 2 0 2 0', 'x 1 3 1 4 1']] },
  { id: '5', name: 'quinta', notes: [0, 7], open: { E: '0 2 2 x x x / 0 1 2 x x x', A: 'x 0 2 2 x x / x 0 1 2 x x', D: 'x x 0 2 3 x / x x 0 1 2 x' },
    shapes: [[6, '0 2 2 x x x', '1 3 4 x x x'], [5, 'x 0 2 2 x x', 'x 1 3 4 x x']] },
  { id: 'maj7', name: 'séptima mayor', notes: [0, 4, 7, 11],
    open: { C: 'x 3 2 0 0 0 / x 3 2 0 0 0', D: 'x x 0 2 2 2 / x x 0 1 2 3', E: '0 2 1 1 0 0 / 0 3 1 2 0 0', F: 'x x 3 2 1 0 / x x 3 2 1 0', G: '3 2 0 0 0 2 / 3 1 0 0 0 2', A: 'x 0 2 1 2 0 / x 0 2 1 3 0' },
    shapes: [[6, '0 x 1 1 0 x', '1 x 3 4 2 x'], [5, 'x 0 2 1 2 0', 'x 1 3 2 4 1']] },
  { id: 'm7', name: 'menor séptima', notes: [0, 3, 7, 10], open: { D: 'x x 0 2 1 1 / x x 0 2 1 1', E: '0 2 0 0 0 0 / 0 2 0 0 0 0', A: 'x 0 2 0 1 0 / x 0 2 0 1 0' },
    shapes: [[6, '0 2 0 0 0 0', '1 3 1 1 1 1'], [5, 'x 0 2 0 1 0', 'x 1 3 1 2 1']] },
  { id: 'sus2', name: 'suspendido 2', notes: [0, 2, 7], open: { D: 'x x 0 2 3 0 / x x 0 1 3 0', A: 'x 0 2 2 0 0 / x 0 1 2 0 0' },
    shapes: [[5, 'x 0 2 2 0 0', 'x 1 3 4 1 1'], [4, 'x x 0 2 3 0', 'x x 1 3 4 1']] },
  { id: 'sus4', name: 'suspendido 4', notes: [0, 5, 7],
    open: { C: 'x 3 3 0 1 1 / x 3 4 0 1 1', D: 'x x 0 2 3 3 / x x 0 1 3 4', E: '0 2 2 2 0 0 / 0 2 3 4 0 0', G: '3 x 0 0 1 3 / 3 x 0 0 1 4', A: 'x 0 2 2 3 0 / x 0 1 2 3 0' },
    shapes: [[6, '0 2 2 2 0 0', '1 2 3 4 1 1'], [5, 'x 0 2 2 3 0', 'x 1 2 3 4 1']] },
  { id: '7sus4', name: 'séptima suspendido 4', notes: [0, 5, 7, 10],
    open: { D: 'x x 0 2 1 3 / x x 0 2 1 4', E: '0 2 0 2 0 0 / 0 2 0 3 0 0', G: '3 3 0 0 1 1 / 3 4 0 0 1 1', A: 'x 0 2 0 3 0 / x 0 2 0 3 0' },
    shapes: [[6, '0 2 0 2 0 0', '1 3 1 4 1 1'], [5, 'x 0 2 0 3 0', 'x 1 3 1 4 1']] },
  { id: '6', name: 'sexta', notes: [0, 4, 7, 9],
    open: { C: 'x 3 2 2 1 0 / x 4 2 3 1 0', D: 'x x 0 2 0 2 / x x 0 1 0 2', E: '0 2 2 1 2 0 / 0 2 3 1 4 0', F: '1 x 0 2 1 x / 1 x 0 3 2 x', G: '3 2 0 0 0 0 / 2 1 0 0 0 0', A: 'x 0 2 2 2 2 / x 0 1 1 1 1' },
    shapes: [[6, '0 x -1 1 0 x', '2 x 1 4 3 x'], [5, 'x 0 2 2 2 2', 'x 1 3 3 3 3']] },
  { id: 'm6', name: 'menor sexta', notes: [0, 3, 7, 9], open: { D: 'x x 0 2 0 1 / x x 0 2 0 1', E: '0 2 2 0 2 0 / 0 1 2 0 3 0', A: 'x 0 2 2 1 2 / x 0 2 3 1 4' },
    shapes: [[6, '0 x -1 0 0 x', '2 x 1 3 4 x'], [4, 'x x 0 2 0 1', 'x x 1 3 1 2']] },
  { id: 'add9', name: 'con novena agregada', notes: [0, 2, 4, 7],
    open: { C: 'x 3 2 0 3 0 / x 2 1 0 3 0', E: '0 2 4 1 0 0 / 0 2 4 1 0 0', F: 'x x 3 2 1 3 / x x 3 2 1 4', G: '3 0 0 2 0 3 / 2 0 0 1 0 3', A: 'x 0 2 4 2 0 / x 0 1 4 2 0', Bb: 'x 1 0 3 1 1 / x 1 0 4 2 3' },
    shapes: [[5, 'x 0 -1 -3 0 -3', 'x 3 2 1 4 1'], [5, 'x 0 -1 2 0 0', 'x 2 1 4 3 3']] },
  { id: '9', name: 'novena', notes: [0, 2, 4, 7, 10], open: { E: '0 2 0 1 0 2 / 0 2 0 1 0 3', G: '3 2 0 2 0 1 / 4 2 0 3 0 1', A: 'x 0 2 4 2 3 / x 0 1 3 1 2' },
    shapes: [[5, 'x 0 -1 0 0 0', 'x 2 1 3 3 3'], [6, '0 2 0 1 0 2', '1 3 1 2 1 4']] },
  { id: 'maj9', name: 'novena mayor', notes: [0, 2, 4, 7, 11], open: { C: 'x 3 0 0 0 0 / x 3 0 0 0 0', E: '0 2 1 1 0 2 / 0 3 1 2 0 4', A: 'x 0 2 4 2 4 / x 0 1 3 1 4' },
    shapes: [[5, 'x 0 -1 1 0 x', 'x 2 1 4 3 x']] },
  { id: 'm9', name: 'menor novena', notes: [0, 2, 3, 7, 10], open: { E: '0 2 0 0 0 2 / 0 1 0 0 0 2' },
    shapes: [[5, 'x 0 -2 0 0 0', 'x 2 1 3 3 3'], [6, '0 2 0 0 0 2', '1 3 1 1 1 4']] },
  { id: '6/9', name: 'sexta novena', notes: [0, 2, 4, 7, 9], open: { A: 'x 0 2 4 2 2 / x 0 1 3 1 1' },
    shapes: [[5, 'x 0 -1 -1 0 0', 'x 2 1 1 3 4'], [6, '0 -1 -1 -1 0 0', '2 1 1 1 3 4']] },
  { id: '13', name: 'trecena', notes: [0, 4, 7, 9, 10], open: { E: '0 2 0 1 2 0 / 0 2 0 1 3 0', A: 'x 0 2 0 2 2 / x 0 1 0 2 3' },
    shapes: [[6, '0 x 0 1 2 x', '1 x 2 3 4 x'], [5, 'x 0 2 0 2 2', 'x 1 3 1 4 4']] },
  { id: 'dim', name: 'disminuido', notes: [0, 3, 6], open: { D: 'x x 0 1 3 1 / x x 0 1 3 2', A: 'x 0 1 2 1 x / x 0 1 3 2 x' },
    shapes: [[5, 'x 0 1 2 1 x', 'x 1 2 4 3 x'], [4, 'x x 0 1 3 1', 'x x 1 2 4 3']] },
  { id: 'dim7', name: 'disminuido séptima', notes: [0, 3, 6, 9], open: { D: 'x x 0 1 0 1 / x x 0 1 0 2', A: 'x 0 1 2 1 2 / x 0 1 3 2 4' },
    shapes: [[5, 'x 0 1 -1 1 x', 'x 2 3 1 4 x'], [4, 'x x 0 1 0 1', 'x x 1 3 2 4']] },
  { id: 'm7b5', name: 'semidisminuido', notes: [0, 3, 6, 10], open: { D: 'x x 0 1 1 1 / x x 0 1 2 3', A: 'x 0 1 0 1 x / x 0 1 0 2 x' },
    shapes: [[5, 'x 0 1 0 1 x', 'x 1 3 2 4 x'], [4, 'x x 0 1 1 1', 'x x 1 2 3 4']] },
  { id: 'aug', name: 'aumentado', notes: [0, 4, 8],
    open: { C: 'x 3 2 1 1 0 / x 3 2 1 1 0', D: 'x x 0 3 3 2 / x x 0 2 3 1', E: '0 3 2 1 1 0 / 0 3 2 1 1 0', G: '3 2 1 0 0 3 / 3 2 1 0 0 4', A: 'x 0 3 2 2 1 / x 0 4 2 3 1' },
    shapes: [[6, '0 x 2 1 1 x', '1 x 4 2 3 x'], [5, 'x 0 3 2 2 x', 'x 1 4 2 3 x'], [4, 'x x 0 3 3 2', 'x x 1 3 4 2']] },
  { id: 'm(maj7)', name: 'menor con séptima mayor', notes: [0, 3, 7, 11], open: { D: 'x x 0 2 2 1 / x x 0 2 3 1', E: '0 2 1 0 0 0 / 0 2 1 0 0 0', A: 'x 0 2 1 1 0 / x 0 3 1 2 0' },
    shapes: [[6, '0 2 1 0 0 0', '1 3 2 1 1 1'], [5, 'x 0 2 1 1 0', 'x 1 4 2 3 1']] },
  { id: '7b9', name: 'séptima con novena menor', notes: [0, 1, 4, 7, 10], open: { E: '0 2 0 1 0 1 / 0 3 0 1 0 2', A: 'x 0 2 3 2 3 / x 0 1 3 2 4' },
    shapes: [[5, 'x 0 -1 0 -1 x', 'x 2 1 3 1 x'], [6, '0 2 0 1 0 1', '1 4 1 2 1 3']] },
  { id: '7#9', name: 'séptima con novena aumentada', notes: [0, 3, 4, 7, 10], open: { E: '0 2 0 1 0 3 / 0 2 0 1 0 4' },
    shapes: [[5, 'x 0 -1 0 1 x', 'x 2 1 3 4 x'], [6, '0 2 0 1 3 3', '1 3 1 2 4 4']] },
];

const pressed = frets => frets.filter(f => f > 0);
function voicing(type, root, pitch) {
  if (type.open[root]) {
    const [frets, fingers] = type.open[root].split(' / ').map(t => t.split(' '));
    return { frets: frets.map(f => f === 'x' ? -1 : +f), fingers: fingers.map(f => +f || 0) };
  }
  // De las posiciones posibles, la más cercana a la cejuela, sin contar las que quedarían con cuerdas al aire.
  return type.shapes.flatMap(([string, frets, fingers]) => {
    const base = ((pitch - STRINGS[6 - string].midi) % 12 + 12) % 12;
    return [base, base + 12].map(b => ({
      frets: frets.split(' ').map(f => f === 'x' ? -1 : b + +f),
      fingers: fingers.split(' ').map(f => +f || 0),
      ok: frets.split(' ').every(f => f === 'x' || b + +f > 0),
    })).filter(v => v.ok);
  }).sort((a, b) => Math.min(...pressed(a.frets)) - Math.min(...pressed(b.frets)) || Math.max(...a.frets) - Math.max(...b.frets))[0];
}

// Cuántas cuerdas abarca la cejilla del índice (0 si no hay).
function barreWidth({ frets, fingers }) {
  const at = fingers.map((f, i) => f === 1 && frets[i] > 0 ? i : -1).filter(i => i >= 0);
  return at.length > 1 ? at[at.length - 1] - at[0] + 1 : 0;
}
const DIFFICULTY = [
  ['Fáciles', 'Hasta tres dedos, cerca de la cejuela y sin cejilla.'],
  ['Intermedios', 'Cuatro dedos, cejillas cortas o posiciones más arriba en el mástil.'],
  ['Difíciles', 'Cejilla larga, dedos muy abiertos o trastes altos.'],
];
function difficulty(c) {
  const used = pressed(c.frets), low = Math.min(...used), high = Math.max(...used);
  const width = barreWidth(c), repeated = new Set(c.fingers.filter(Boolean)).size < used.length;
  if (width >= 5 || high - low >= 3 || low >= 8) return 2;
  return used.length <= 3 && high <= 3 && !repeated ? 0 : 1;
}

// El orden también es el de los acordes en el link de progreso: los tipos nuevos se agregan al final de TYPES.
// Suma a CHORDS los que no están en las lecciones y arma la lista completa.
const LIBRARY = TYPES.flatMap(type => ROOTS.map(([root, name], i) => {
  const key = root + type.id;
  if (!CHORDS[key]) {
    const { frets, fingers } = voicing(type, root, i);
    CHORDS[key] = { name: `${name} ${type.name}`, frets, fingers };
  }
  return { key, root, type, level: difficulty(CHORDS[key]) };
}));
