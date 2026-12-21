// PETXANTE — encuentros del ciclo diario (mundo, sin DOM).
// Generación determinista por fecha local: cada día aparecen NUM_ENCUENTROS
// criaturas repartidas por los hábitats reales del término de Vilamarxant
// (agua, montaña, roca, pradera y secano). La misma fecha produce exactamente
// los mismos encuentros; otra fecha produce otros.
// Puntos especiales: Ignis (fijo) y el nido dinámico del jugador, que se
// establece en su ubicación (partida.nido) y se expone con puntoNido().

import { NUM_ENCUENTROS, VILAMARXANT, DISTANCIA_INTERACCION_M } from '../nucleo/constantes.js';
import { crearRng, hashTexto, desplazarCoordenadas, elegirPonderado, distanciaMetros, fechaLocalIso } from '../nucleo/util.js';
import { obtenerEspecie, factorFrecuencia } from '../datos/especies.js';
import {
  PESOS_HABITAT,
  ESPECIES_POR_HABITAT,
  enVilamarxant,
  zonasDeHabitat,
} from '../datos/vilamarxant.js';

export { NUM_ENCUENTROS };

// Separación mínima entre criaturas del mismo día (evita racimos).
export const SEPARACION_MINIMA_M = 60;
export const INTENTOS_POR_ENCUENTRO = 14;

// Puntos especiales fijos. Ignis se sitúa a 180 m este y 140 m norte del
// centro de referencia. El nido de Nimbu ya no es fijo: lo coloca el jugador.
export const PUNTOS_ESPECIALES = (() => {
  const centro = VILAMARXANT;
  const ignis = desplazarCoordenadas(centro.lat, centro.lng, 180, 140);
  return [
    {
      id: 'jefe_ignis',
      tipo: 'jefe',
      especieId: 'ignis',
      nombre: 'Ignis',
      nivel: 85,
      esJefe: true,
      descripcion: 'Jefe de fuego, nivel 85 fijo, con mecánicas por fases.',
      lat: ignis.lat,
      lng: ignis.lng,
    },
  ];
})();

// Punto de juego del nido dinámico del jugador a partir de `nido`
// ({ lat, lng, fechaIso }) o null si aún no lo ha establecido.
export function puntoNido(nido) {
  if (!nido || typeof nido !== 'object') return null;
  const lat = Number(nido.lat);
  const lng = Number(nido.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    id: 'nido_nimbu',
    tipo: 'nido',
    nombre: 'Nido de Nimbu',
    descripcion: 'Refugio seguro: Nimbu se recupera aquí.',
    lat,
    lng,
    fechaIso: typeof nido.fechaIso === 'string' ? nido.fechaIso : null,
  };
}

// Puntos especiales del mundo: el nido del jugador (si existe) e Ignis.
// Las copias devueltas no exponen los objetos internos.
export function obtenerPuntosEspeciales(nido = null) {
  const puntos = PUNTOS_ESPECIALES.map((p) => ({ ...p }));
  const nidoPunto = puntoNido(nido);
  if (nidoPunto) puntos.unshift(nidoPunto);
  return puntos;
}

// Servicios del juego en Vilamarxant (coordenadas reales del municipio).
// La tienda es el antiguo Consum Sant Antoni y el centro médico el Centro de
// Salud de c/ Font Nova. Son puntos de juego: no salen de la cartografía.
export const SERVICIOS_MAPA = [
  {
    id: 'tienda_vilamarxant',
    tipo: 'tienda',
    nombre: 'Tienda de Vilamarxant',
    descripcion: 'Consumibles y pociones para Nimbu.',
    lat: 39.572459,
    lng: -0.624241,
  },
  {
    id: 'centro_medico',
    tipo: 'medico',
    nombre: 'Centro Médico',
    descripcion: 'Cura a Nimbu por completo a cambio de oro.',
    lat: 39.5671,
    lng: -0.62345,
  },
];

export function obtenerServicios() {
  return SERVICIOS_MAPA.map((p) => ({ ...p }));
}

// Reparte `cantidad` criaturas entre hábitats según PESOS_HABITAT usando el
// método de restos mayores (reparto determinista, sin azar).
export function repartoPorHabitat(cantidad = NUM_ENCUENTROS) {
  const total = Math.max(0, Math.floor(Number(cantidad) || 0));
  const entradas = Object.entries(PESOS_HABITAT).map(([habitat, peso], orden) => {
    const exacto = total * Math.max(0, Number(peso) || 0);
    const base = Math.floor(exacto);
    return { habitat, orden, base, resto: exacto - base };
  });
  let asignadas = entradas.reduce((s, e) => s + e.base, 0);
  const porResto = entradas.slice().sort((a, b) => b.resto - a.resto || a.orden - b.orden);
  let i = 0;
  while (asignadas < total && porResto.length) {
    porResto[i % porResto.length].base += 1;
    asignadas += 1;
    i += 1;
  }
  const reparto = {};
  for (const e of entradas) if (e.base > 0) reparto[e.habitat] = e.base;
  return reparto;
}

// Periodo de aparición: día 07:00–21:59 y noche 22:00–06:59 (hora local).
export function normalizarPeriodo(periodo) {
  return periodo === 'noche' ? 'noche' : 'dia';
}

export function periodoActual(horaLocal = new Date()) {
  let hora;
  if (horaLocal instanceof Date) hora = horaLocal.getHours();
  else if (typeof horaLocal === 'number' && Number.isFinite(horaLocal)) hora = Math.floor(horaLocal) % 24;
  else hora = new Date().getHours();
  if (hora < 0) hora += 24;
  return hora >= 7 && hora < 22 ? 'dia' : 'noche';
}

// Zonas de un hábitat compatibles con la especie: intersección con sus zonas
// de residencia (zonasRespawn). Si no hay coincidencia, se usan todas.
function zonasCandidatas(habitat, especie) {
  const zonas = zonasDeHabitat(habitat);
  const respawn = especie && Array.isArray(especie.zonasRespawn) ? especie.zonasRespawn : null;
  if (!respawn || !respawn.length) return zonas;
  const filtradas = zonas.filter((z) => respawn.includes(z.id));
  return filtradas.length ? filtradas : zonas;
}

// Elige una zona de un hábitat (ponderada por área, radio²) compatible con la
// especie indicada (si se pasa).
function elegirZona(rng, habitat, especie = null) {
  const zonas = zonasCandidatas(habitat, especie);
  if (!zonas.length) return null;
  return elegirPonderado(
    rng,
    zonas.map((z) => ({ valor: z, peso: z.radioM * z.radioM }))
  );
}

// Elige la especie de un hábitat antes que la zona. El peso de cada especie
// se multiplica por su factor de frecuencia día/noche.
export function elegirEspecieDeHabitat(rng, habitat, periodo = 'dia') {
  const opciones = ESPECIES_POR_HABITAT[habitat];
  if (!opciones || !opciones.length) return null;
  const per = normalizarPeriodo(periodo);
  return elegirPonderado(
    rng,
    opciones.map(([especieId, peso]) => ({
      valor: especieId,
      peso: peso * factorFrecuencia(obtenerEspecie(especieId), per),
    }))
  );
}

// Busca un punto dentro del disco de una zona compatible con la especie,
// dentro de Vilamarxant y a una distancia mínima del resto.
// Devuelve { lat, lng, zona } o null.
function buscarPunto(rng, habitat, ocupados, especie = null) {
  const zonas = zonasCandidatas(habitat, especie);
  if (!zonas.length) return null;
  for (let intento = 0; intento < INTENTOS_POR_ENCUENTRO; intento++) {
    const zona = elegirZona(rng, habitat, especie);
    if (!zona) continue;
    const angulo = rng() * Math.PI * 2;
    const radio = zona.radioM * Math.sqrt(rng());
    const punto = desplazarCoordenadas(zona.lat, zona.lng, Math.cos(angulo) * radio, Math.sin(angulo) * radio);
    if (!enVilamarxant(punto.lat, punto.lng)) continue;
    const cerca = ocupados.some((o) => distanciaMetros(o.lat, o.lng, punto.lat, punto.lng) < SEPARACION_MINIMA_M);
    if (!cerca) return { lat: punto.lat, lng: punto.lng, zona };
  }
  return null;
}

// Encuentros del día repartidos por Vilamarxant. Determinista: solo depende
// de la fecha (ciclo de 24 h) y del nivel del jugador (-1..+2). `ubicacion`
// se valida por compatibilidad, pero ya no condiciona la posición: las
// criaturas aparecen por todo el término, no alrededor del jugador.
// opciones: { nivelJugador, periodo: 'dia' | 'noche' }
// La semilla de día no cambia; la de noche añade el sufijo _noche.
export function generarEncuentrosDelDia(fechaIso, ubicacion, opciones = {}) {
  const fecha = typeof fechaIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fechaIso) ? fechaIso : null;
  if (!fecha) throw new Error(`Fecha inválida: ${fechaIso}`);
  const lat = Number(ubicacion && ubicacion.lat);
  const lng = Number(ubicacion && ubicacion.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error('Ubicación inválida para generar encuentros');

  const periodo = normalizarPeriodo(opciones.periodo);
  const semilla = hashTexto(`petxante_encuentros_v2_${fecha}${periodo === 'noche' ? '_noche' : ''}`);
  const rng = crearRng(semilla);
  const nivelReferencia = Math.max(1, Math.min(100, Math.floor(Number(opciones.nivelJugador) || 1)));
  const reparto = repartoPorHabitat(NUM_ENCUENTROS);

  const encuentros = [];
  const ocupados = [];
  let indice = 0;
  for (const [habitat, cantidad] of Object.entries(reparto)) {
    for (let k = 0; k < cantidad; k++) {
      indice += 1;
      // Primero la especie (con su frecuencia día/noche) y después la zona,
      // limitada a las zonas de residencia de la especie si las tiene.
      const especieId = elegirEspecieDeHabitat(rng, habitat, periodo) || 'vorak';
      const especie = obtenerEspecie(especieId);
      let punto = buscarPunto(rng, habitat, ocupados, especie);
      if (!punto) {
        // Reserva: centro de una zona del hábitat (todas están dentro del término).
        const zona = elegirZona(rng, habitat, especie) || zonasDeHabitat(habitat)[0];
        punto = { lat: zona.lat, lng: zona.lng, zona };
      }
      const variacion = Math.floor(rng() * 4) - 1; // -1..+2
      const nivel = Math.max(1, Math.min(100, nivelReferencia + variacion));
      const encuentro = {
        id: `${fecha}_${String(indice).padStart(2, '0')}_${especieId}`,
        especieId,
        nombre: especie ? especie.nombre : especieId,
        lat: punto.lat,
        lng: punto.lng,
        nivel,
        habitat,
        zonaId: punto.zona.id,
        zonaNombre: punto.zona.nombre,
        esJefe: false,
        visto: false,
        derrotado: false,
        periodo,
      };
      encuentros.push(encuentro);
      ocupados.push({ lat: punto.lat, lng: punto.lng });
    }
  }

  return { fecha, periodo, semilla, generadoEn: new Date().toISOString(), reparto, encuentros };
}

// Una caché es válida si pertenece al esquema día/noche actual (`periodo`
// definido) y todas sus criaturas existen en el catálogo de especies. Las
// cachés de versiones anteriores (brizal, ondrino, cervalto…) se regeneran al
// cargar en lugar de quedarse en el mapa con nombres retirados y 🐾.
function cacheEncuentrosValida(mundo) {
  if (!mundo || !Array.isArray(mundo.encuentros) || !mundo.encuentros.length) return false;
  if (mundo.periodo !== 'dia' && mundo.periodo !== 'noche') return false;
  return mundo.encuentros.every((e) => e && obtenerEspecie(e.especieId));
}

// Mantiene la caché de encuentros del mundo: regenera si cambió el día, el
// periodo (día/noche), la caché está vacía o contiene especies retiradas;
// conserva visto/derrotado del mismo día. Si solo cambia el periodo, conserva
// las marcas por id.
export function actualizarEncuentrosDelMundo(mundo, fechaIso, ubicacion, opciones = {}) {
  const periodo = normalizarPeriodo(opciones.periodo);
  const mismaFecha = !!(mundo && mundo.fecha === fechaIso && cacheEncuentrosValida(mundo));
  const periodoPrevio = mundo && mundo.periodo === 'noche' ? 'noche' : 'dia';
  const mismoPeriodo = mundo && mundo.periodo !== undefined ? periodoPrevio === periodo : periodo === 'dia';
  if (mismaFecha && mismoPeriodo) return { mundo, regenerado: false };
  const generacion = generarEncuentrosDelDia(fechaIso, ubicacion, { ...opciones, periodo });
  if (mismaFecha && !mismoPeriodo) {
    const previos = new Map(mundo.encuentros.filter(Boolean).map((e) => [e.id, e]));
    for (const e of generacion.encuentros) {
      const prev = previos.get(e.id);
      if (prev) {
        e.visto = prev.visto === true;
        e.derrotado = prev.derrotado === true;
      }
    }
  }
  const mundoNuevo = {
    ...(mundo || {}),
    fecha: generacion.fecha,
    periodo: generacion.periodo,
    encuentros: generacion.encuentros,
    // Centro de referencia del mundo (Vilamarxant), no la posición del jugador.
    centro: { lat: VILAMARXANT.lat, lng: VILAMARXANT.lng, precisionM: null, fuente: 'manual', fechaIso: null },
  };
  return {
    mundo: mundoNuevo,
    regenerado: true,
    semilla: generacion.semilla,
    reparto: generacion.reparto,
    periodo: generacion.periodo,
  };
}

// Fuerza la regeneración de los encuentros del día (botón «Buscar de nuevo»).
// Conserva los derrotados/vistos si se pide, emparejando por especie y zona.
export function regenerarEncuentrosDelDia(mundo, fechaIso, ubicacion, opciones = {}) {
  const anterior = mundo && Array.isArray(mundo.encuentros) ? mundo.encuentros : [];
  const conservar = opciones.conservar !== false;
  const previos = conservar ? anterior.filter((e) => e && (e.visto || e.derrotado)).map((e) => ({ ...e })) : [];
  const mundoLimpio = { ...(mundo || {}), fecha: '', encuentros: [] };
  const generacion = generarEncuentrosDelDia(fechaIso, ubicacion, opciones);
  const periodo = generacion.periodo;
  const usados = new Set();
  for (const e of generacion.encuentros) {
    if (!previos.length) break;
    const idx = previos.findIndex((p, i) => !usados.has(i) && p.especieId === e.especieId && p.zonaId === e.zonaId);
    if (idx >= 0) {
      usados.add(idx);
      e.visto = previos[idx].visto === true;
      e.derrotado = previos[idx].derrotado === true;
      e.id = previos[idx].id || e.id;
    }
  }
  const mundoNuevo = {
    ...mundoLimpio,
    fecha: generacion.fecha,
    periodo,
    encuentros: generacion.encuentros,
    centro: { lat: VILAMARXANT.lat, lng: VILAMARXANT.lng, precisionM: null, fuente: 'manual', fechaIso: null },
  };
  return {
    mundo: mundoNuevo,
    regenerado: true,
    semilla: generacion.semilla,
    reparto: generacion.reparto,
    periodo,
  };
}

// Marca visto/derrotado sobre la caché del mundo. Devuelve el encuentro o null.
export function marcarEncuentro(mundo, id, campo, valor) {
  if (!mundo || !Array.isArray(mundo.encuentros)) return null;
  if (campo !== 'visto' && campo !== 'derrotado') return null;
  const e = mundo.encuentros.find((x) => x && x.id === id);
  if (!e) return null;
  e[campo] = valor === true;
  return e;
}

// ---------- Criaturas de prueba ----------
// Grupo fijo de criaturas de nivel bajo (Nv 1–2) para probar el combate en el
// navegador sin salir a caminar. Se colocan alrededor de la posición actual
// del jugador y siempre dentro del radio de interacción (20 m).

export const CRIATURAS_PRUEBA = [
  { especieId: 'vorak', nivel: 1 },
  { especieId: 'rocadrilo', nivel: 1 },
  { especieId: 'mopi', nivel: 2 },
  { especieId: 'nerumi', nivel: 2 },
];

// Distancias (m) y ángulos (grados) fijos: ni se solapan ni se alejan del jugador.
const POSICIONES_PRUEBA = [
  { distanciaM: 4, anguloGrados: 0 },
  { distanciaM: 7, anguloGrados: 90 },
  { distanciaM: 10, anguloGrados: 180 },
  { distanciaM: 13, anguloGrados: 270 },
];

// Genera las criaturas de prueba alrededor de { lat, lng }. Ids estables por día
// (repetir la llamada el mismo día reemplaza las anteriores, no las duplica).
export function generarEncuentrosDePrueba({ lat, lng, fecha } = {}) {
  const latBase = Number(lat);
  const lngBase = Number(lng);
  if (!Number.isFinite(latBase) || !Number.isFinite(lngBase)) {
    throw new Error('Ubicación inválida para generar criaturas de prueba');
  }
  const dia = typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : fechaLocalIso();
  return CRIATURAS_PRUEBA.map((criatura, indice) => {
    const pos = POSICIONES_PRUEBA[indice % POSICIONES_PRUEBA.length];
    const rad = (pos.anguloGrados * Math.PI) / 180;
    const punto = desplazarCoordenadas(
      latBase,
      lngBase,
      Math.cos(rad) * pos.distanciaM,
      Math.sin(rad) * pos.distanciaM
    );
    const especie = obtenerEspecie(criatura.especieId);
    return {
      id: `prueba_${dia}_${String(indice + 1).padStart(2, '0')}_${criatura.especieId}`,
      especieId: criatura.especieId,
      nombre: especie ? especie.nombre : criatura.especieId,
      lat: punto.lat,
      lng: punto.lng,
      nivel: criatura.nivel,
      habitat: especie ? especie.habitat : null,
      zonaId: 'zona_prueba',
      zonaNombre: 'Zona de pruebas',
      esJefe: false,
      visto: false,
      derrotado: false,
      prueba: true,
    };
  });
}

// Devuelve la lista sin las criaturas de prueba (conserva las del día).
export function quitarEncuentrosDePrueba(encuentros) {
  if (!Array.isArray(encuentros)) return [];
  return encuentros.filter((e) => !(e && e.prueba === true));
}

// ¿Está el jugador a distancia de interactuar con un punto? Por defecto 20 m:
// tienda, centro médico, nido, jefe y criaturas exigen acercarse caminando.
export function estaCercaDe(lat1, lng1, lat2, lng2, margenM = DISTANCIA_INTERACCION_M) {
  return distanciaMetros(lat1, lng1, lat2, lng2) <= margenM;
}

// Jefe disponible para enfrentar en una fecha: los jefes siempre están.
export function encuentrosEnfrentables(mundo) {
  if (!mundo || !Array.isArray(mundo.encuentros)) return [];
  return mundo.encuentros.filter((e) => e && !e.derrotado);
}
