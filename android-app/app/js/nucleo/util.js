// PETXANTE — utilidades sin dependencias del navegador.

export function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function redondear(v, dec = 0) {
  const f = Math.pow(10, dec);
  return Math.round(v * f) / f;
}

// Generador pseudoaleatorio determinista (mulberry32). Semilla entera.
export function crearRng(semilla = 1) {
  let a = (semilla >>> 0) || 1;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hash simple de cadena a entero (FNV-1a de 32 bits).
export function hashTexto(texto) {
  let h = 2166136261;
  const s = String(texto);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function elegir(rng, lista) {
  if (!lista || lista.length === 0) return null;
  return lista[Math.floor(rng() * lista.length) % lista.length];
}

export function elegirPonderado(rng, entradas) {
  // entradas: [{ valor, peso }]
  const total = entradas.reduce((s, e) => s + Math.max(0, e.peso), 0);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const e of entradas) {
    r -= Math.max(0, e.peso);
    if (r <= 0) return e.valor;
  }
  return entradas[entradas.length - 1].valor;
}

export function barajar(rng, lista) {
  const copia = lista.slice();
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function ahoraIso() {
  return new Date().toISOString();
}

// Fecha local en formato YYYY-MM-DD (ciclo diario del mundo).
export function fechaLocalIso(fecha = new Date()) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function idAleatorio(prefijo = 'id') {
  return `${prefijo}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function escaparHtml(texto) {
  return String(texto == null ? '' : texto)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Distancia entre dos coordenadas en metros (haversine).
export function distanciaMetros(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Desplaza unas coordenadas `metrosEste` y `metrosNorte`.
export function desplazarCoordenadas(lat, lng, metrosEste, metrosNorte) {
  const dLat = metrosNorte / 111320;
  const dLng = metrosEste / (111320 * Math.cos((lat * Math.PI) / 180));
  return { lat: lat + dLat, lng: lng + dLng };
}

export function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
