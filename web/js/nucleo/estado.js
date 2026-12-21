// PETXANTE — estado de partida (núcleo).
// Estructura única de la partida y saneado al cargar/guardar.
// Nota de arquitectura: para construir y sanar la partida usa las funciones
// normalizadoras del motor (obediencia, memoria, inventario, atributos, ritmo,
// físico GPS), de modo que la forma guardada siempre coincide con lo que el
// motor espera. nucleo no define reglas de juego propias.

import { VERSION, NIVEL_MAXIMO, VILAMARXANT } from './constantes.js';
import { clamp, ahoraIso, fechaLocalIso } from './util.js';
import { obedienciaInicial, normalizarObediencia } from '../motor/obediencia.js';
import { crearMemoriaBrumel, normalizarMemoria } from '../motor/ia_brumel.js';
import {
  crearInventario,
  sanearInventario,
} from '../motor/inventario.js';
import {
  calcularAtributosEfectivos,
  normalizarPuntosAsignados,
  puntosAsignadosVacios,
} from '../motor/atributos.js';
import { crearRitmoInicial, normalizarRitmo } from '../motor/ritmo.js';
import { crearActividadInicial, normalizarActividad } from '../motor/entrenamiento.js';
import {
  habilidadesBase,
  normalizarHabilidades,
  normalizarRegistro,
} from '../motor/habilidades.js';
import { ESPECIES } from '../datos/especies.js';

// Versión del esquema de guardado. Solo cambia cuando el formato de partida
// evoluciona; cada cambio añade una migración en guardado.js.
//   v1 → v2: Brumel pasa a ser Nimbu (compañero inicial con sprite propio) y se
//            añaden su ritmo vital (memoria horaria) y su actividad física.
//   v2 → v3: el compañero guarda su especie (Nimbu o Nimbu radiante), sus
//            habilidades (máximo 5), las aprendidas/rechazadas y las
//            evoluciones completadas.
//   v3 → v4: fuera puntosHabilidad, entrenamiento y equipo. Nimbu guarda
//            puntosLibres y puntosAsignados para las seis estadísticas.
export const ESQUEMA_PARTIDA = 4;

// El compañero solo puede ser una especie marcada como `companero` en
// js/datos/especies.js (Nimbu, Nimbu radiante…). Cualquier otro valor cae a Nimbu.
export function especieCompaneroValida(id) {
  return id && ESPECIES[id] && ESPECIES[id].companero === true ? id : 'nimbu';
}

export const FUENTES_UBICACION = ['gps', 'manual', 'fallback'];

// Ubicación válida o null. precisionM solo para GPS; fallback no la tiene.
export function normalizarUbicacion(ubicacion) {
  if (!ubicacion || typeof ubicacion !== 'object') return null;
  const lat = Number(ubicacion.lat);
  const lng = Number(ubicacion.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const precision = Number(ubicacion.precisionM);
  let fuente = FUENTES_UBICACION.includes(ubicacion.fuente) ? ubicacion.fuente : 'manual';
  if (!ubicacion.fuente) fuente = 'manual';
  return {
    lat: clamp(lat, -90, 90),
    lng: clamp(lng, -180, 180),
    precisionM: Number.isFinite(precision) && precision > 0 ? Math.round(precision) : null,
    fuente,
    fechaIso: typeof ubicacion.fechaIso === 'string' ? ubicacion.fechaIso : null,
  };
}

// Nido del jugador: refugio donde Nimbu descansa y recupera toda la salud.
// Es dinámico (lo establece el jugador en su ubicación actual) y null hasta
// entonces. Las partidas guardadas sin `nido` se sanean a null y el jugador
// elige dónde ponerlo al empezar.
export function normalizarNido(nido) {
  if (!nido || typeof nido !== 'object') return null;
  const lat = Number(nido.lat);
  const lng = Number(nido.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    lat: clamp(lat, -90, 90),
    lng: clamp(lng, -180, 180),
    fechaIso: typeof nido.fechaIso === 'string' ? nido.fechaIso : null,
  };
}

// Construye el nido en una ubicación válida con la fecha en que se establece
// o se muda ("YYYY-MM-DD" local). Devuelve null si la ubicación no vale.
export function crearNido(ubicacion, fechaIso = fechaLocalIso()) {
  const ubic = normalizarUbicacion(ubicacion);
  if (!ubic) return null;
  return {
    lat: ubic.lat,
    lng: ubic.lng,
    fechaIso: typeof fechaIso === 'string' ? fechaIso : null,
  };
}

// Ubicación de reserva mientras no hay GPS: centro de Vilamarxant.
export function ubicacionPorDefecto() {
  return {
    lat: VILAMARXANT.lat,
    lng: VILAMARXANT.lng,
    precisionM: null,
    fuente: 'fallback',
    fechaIso: ahoraIso(),
  };
}

// Nimbu recién adoptado: nivel 1, sin puntos gastados, obediencia, memoria y
// ritmo iniciales, con sus habilidades base y sin evoluciones ni ofertas.
function crearNimbuInicial() {
  const puntosAsignados = puntosAsignadosVacios();
  const atributos = calcularAtributosEfectivos({ especie: 'nimbu', nivel: 1, puntosAsignados });
  return {
    especie: 'nimbu',
    nombre: 'Nimbu',
    nivel: 1,
    xp: 0,
    puntosLibres: 0,
    puntosAsignados,
    habilidades: habilidadesBase('nimbu'),
    habilidadesAprendidas: [],
    habilidadesRechazadas: [],
    evoluciones: [],
    obediencia: obedienciaInicial(),
    memoria: crearMemoriaBrumel(),
    ritmo: crearRitmoInicial(), // memoria horaria: despertar, entrenar, dormir
    actividad: crearActividadInicial(), // metros y XP de entrenamiento físico
    salud: atributos.saludMax,
  };
}

// Partida nueva completa.
export function crearPartidaInicial(opciones = {}) {
  const ahora = ahoraIso();
  const ubicacion = normalizarUbicacion(opciones.ubicacion) || ubicacionPorDefecto();
  return {
    esquema: ESQUEMA_PARTIDA,
    version: VERSION,
    creado: ahora,
    actualizado: ahora,
    jugador: {
      nombre: 'Peregrino',
      ubicacion,
    },
    // Nido dinámico: null hasta que el jugador lo establece en su ubicación.
    nido: null,
    nimbu: crearNimbuInicial(),
    inventario: crearInventario(),
    mundo: {
      fecha: fechaLocalIso(),
      // Periodo de aparición ('dia' | 'noche'): cambia las especies frecuentes
      // y la semilla de generación (_noche).
      periodo: 'dia',
      // Cache de encuentros del ciclo diario; los genera js/mundo/encuentros.js
      // repartidos por los hábitats de todo Vilamarxant.
      encuentros: [],
      centro: null,
    },
    jefesDerrotados: {}, // { [jefeId]: { primera: ISO, victorias: n } }
    ajustes: {
      mostrarCoordenadas: true,
      autoGuardar: true,
    },
  };
}

// Atributos efectivos actuales de Nimbu guardado (nivel y puntos libres).
// Acepta `multiplicadorRitmo` opcional para reflejar su hora fuerte/débil.
export function atributosNimbu(partida, multiplicadorRitmo = 1) {
  const n = (partida && partida.nimbu) || {};
  return calcularAtributosEfectivos({
    especie: especieCompaneroValida(n.especie),
    nivel: n.nivel || 1,
    puntosAsignados: normalizarPuntosAsignados(n.puntosAsignados),
    multiplicadorRitmo,
  });
}

// Alias heredado (se mantiene para no romper importaciones antiguas).
export const atributosBrumel = atributosNimbu;

function sanearEncuentros(lista) {
  if (!Array.isArray(lista)) return [];
  const salida = [];
  for (const e of lista) {
    if (!e || typeof e !== 'object') continue;
    const lat = Number(e.lat);
    const lng = Number(e.lng);
    const nivel = Math.floor(Number(e.nivel));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (!Number.isFinite(nivel) || nivel < 1 || nivel > NIVEL_MAXIMO) continue;
    // Solo se conservan encuentros de especies que existen en el catálogo
    // actual. Las cachés de versiones anteriores (brizal, ondrino, cervalto…)
    // se descartan para que ensureDia las regenere con las especies vigentes
    // en vez de quedar en el mapa con el nombre viejo y el emoji 🐾.
    const especieId = String(e.especieId || '').slice(0, 32) || null;
    const especie = especieId && Object.prototype.hasOwnProperty.call(ESPECIES, especieId) ? ESPECIES[especieId] : null;
    if (!especie) continue;
    salida.push({
      id: String(e.id || '').slice(0, 40) || null,
      especieId,
      nombre: especie.nombre.slice(0, 32),
      lat,
      lng,
      nivel,
      habitat: String(e.habitat || '').slice(0, 24) || null,
      zonaId: String(e.zonaId || '').slice(0, 40) || null,
      zonaNombre: String(e.zonaNombre || '').slice(0, 60) || null,
      esJefe: e.esJefe === true,
      visto: e.visto === true,
      derrotado: e.derrotado === true,
      prueba: e.prueba === true,
      periodo: e.periodo === 'noche' ? 'noche' : 'dia',
    });
  }
  return salida.slice(0, 48);
}

// Reconstruye una partida desde datos arbitrarios (carga, importación,
// migración): valores por defecto, rangos válidos y estructuras saneadas.
// Nunca lanza: ante datos rotos devuelve una partida utilizable.
export function sanearPartida(datos) {
  const salida = crearPartidaInicial();
  if (!datos || typeof datos !== 'object') return salida;

  salida.creado = typeof datos.creado === 'string' ? datos.creado : salida.creado;
  salida.actualizado = typeof datos.actualizado === 'string' ? datos.actualizado : salida.actualizado;

  const j = datos.jugador || {};
  if (typeof j.nombre === 'string' && j.nombre.trim()) salida.jugador.nombre = j.nombre.trim().slice(0, 24);
  const ubic = normalizarUbicacion(j.ubicacion);
  if (ubic) salida.jugador.ubicacion = ubic;
  // Nido dinámico (ausente o inválido → null).
  salida.nido = normalizarNido(datos.nido);

  // Compatibilidad: las partidas v1 guardaban al compañero en `brumel`.
  const n = datos.nimbu || datos.brumel || {};
  const nivel = clamp(Math.floor(Number(n.nivel) || 1), 1, NIVEL_MAXIMO);
  const puntosAsignados = normalizarPuntosAsignados(n.puntosAsignados);
  // Compatibilidad v3 sin migrar: los puntos de habilidad y el entrenamiento
  // antiguos se convierten 1:1 en puntos libres (misma regla que la migración).
  const puntosLegado =
    Math.max(0, Math.floor(Number(n.puntosHabilidad) || 0)) +
    Math.max(0, Math.floor(Number(n.entrenamiento) || 0));
  const especie = especieCompaneroValida(n.especie);
  const atributos = calcularAtributosEfectivos({ especie, nivel, puntosAsignados });
  const salud = Number(n.salud);
  const nombreDefecto = (ESPECIES[especie] && ESPECIES[especie].nombre) || 'Nimbu';
  const nombre = typeof n.nombre === 'string' && n.nombre.trim() ? n.nombre.trim().slice(0, 24) : nombreDefecto;
  salida.nimbu = {
    especie,
    nombre: nombre === 'Brumel' ? 'Nimbu' : nombre,
    nivel,
    xp: clamp(Math.floor(Number(n.xp) || 0), 0, 1e9),
    puntosLibres: Math.max(0, Math.floor(Number(n.puntosLibres) || 0)) + puntosLegado,
    puntosAsignados,
    habilidades: normalizarHabilidades(especie, n.habilidades),
    habilidadesAprendidas: normalizarRegistro(n.habilidadesAprendidas),
    habilidadesRechazadas: normalizarRegistro(n.habilidadesRechazadas),
    evoluciones: Array.isArray(n.evoluciones)
      ? [...new Set(n.evoluciones.filter((id) => typeof id === 'string' && id).map((id) => id.slice(0, 40)))].slice(0, 20)
      : [],
    obediencia: normalizarObediencia(n.obediencia),
    memoria: normalizarMemoria(n.memoria),
    ritmo: normalizarRitmo(n.ritmo),
    actividad: normalizarActividad(n.actividad),
    salud: Number.isFinite(salud) ? clamp(Math.round(salud), 1, atributos.saludMax) : atributos.saludMax,
  };

  salida.inventario = sanearInventario(datos.inventario);

  const m = datos.mundo || {};
  salida.mundo = {
    fecha: typeof m.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha) ? m.fecha : fechaLocalIso(),
    periodo: m.periodo === 'noche' ? 'noche' : 'dia',
    encuentros: sanearEncuentros(m.encuentros),
    centro: normalizarUbicacion(m.centro),
  };

  const jefes = {};
  for (const [id, v] of Object.entries(datos.jefesDerrotados || {})) {
    if (!v || typeof v !== 'object') continue;
    jefes[String(id).slice(0, 32)] = {
      primera: typeof v.primera === 'string' ? v.primera : ahoraIso(),
      victorias: Math.max(1, Math.floor(Number(v.victorias) || 1)),
    };
  }
  salida.jefesDerrotados = jefes;

  const a = datos.ajustes || {};
  salida.ajustes = {
    mostrarCoordenadas: a.mostrarCoordenadas !== false,
    autoGuardar: a.autoGuardar !== false,
  };

  return salida;
}
