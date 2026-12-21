// PETXANTE — persistencia de la partida (núcleo).
// localStorage versionado con migraciones, respaldo rotatorio, exportar/
// importar JSON y recuperación ante datos corruptos.
// El almacenamiento es inyectable ({getItem,setItem,removeItem}) para poder
// probar todo desde Node sin navegador.

import { VERSION, CLAVE_GUARDADO, CLAVE_RESPALDO, NIVEL_MAXIMO } from './constantes.js';
import { ESQUEMA_PARTIDA, crearPartidaInicial, sanearPartida } from './estado.js';
import { ahoraIso } from './util.js';

export { ESQUEMA_PARTIDA, CLAVE_GUARDADO, CLAVE_RESPALDO };

// Devuelve el localStorage del navegador, o null fuera de él (Node, pruebas).
export function almacenPorDefecto() {
  try {
    const a = globalThis.localStorage;
    return a && typeof a.getItem === 'function' ? a : null;
  } catch {
    return null;
  }
}

function leer(almacen, clave) {
  try {
    return almacen.getItem(clave);
  } catch {
    return null;
  }
}

function escribir(almacen, clave, valor) {
  try {
    almacen.setItem(clave, valor);
    return true;
  } catch {
    return false;
  }
}

function borrar(almacen, clave) {
  try {
    almacen.removeItem(clave);
    return true;
  } catch {
    return false;
  }
}

function intentarParse(texto) {
  if (typeof texto !== 'string' || !texto.trim()) return { ok: false };
  try {
    const valor = JSON.parse(texto);
    return valor && typeof valor === 'object' ? { ok: true, valor } : { ok: false };
  } catch {
    return { ok: false };
  }
}

// Migraciones: cada paso eleva el esquema una versión. La 0 cubre datos
// pre-esquema (partidas de esqueleto o importadas a mano): se rellenan los
// huecos con la partida inicial y se sanea después.
const MIGRACIONES = {
  0: (datos) => {
    const base = crearPartidaInicial();
    const fusion = { ...base, ...datos, esquema: 1 };
    // Las partidas pre-esquema podían llamar `brumel` al compañero.
    const companero = datos.nimbu || datos.brumel;
    if (companero && typeof companero === 'object') {
      fusion.nimbu = { ...base.nimbu, ...companero };
      delete fusion.brumel;
    }
    return fusion;
  },
  // v1 → v2: Brumel pasa a Nimbu (compañero con sprite propio) y se añaden
  // ritmo vital y actividad física. La caché de encuentros v1 (4 criaturas
  // alrededor del jugador) se descarta para regenerarla por hábitats.
  1: (datos) => {
    const copia = { ...datos, esquema: 2 };
    if (copia.brumel && typeof copia.brumel === 'object') {
      const viejo = copia.brumel;
      const actual = copia.nimbu;
      if (!actual) copia.nimbu = viejo;
      else if ((Number(viejo.nivel) || 1) > (Number(actual.nivel) || 1) || (Number(viejo.xp) || 0) > (Number(actual.xp) || 0)) {
        copia.nimbu = viejo;
      }
      delete copia.brumel;
    }
    if (copia.nimbu && typeof copia.nimbu === 'object') {
      copia.nimbu = {
        ...copia.nimbu,
        especie: 'nimbu',
        nombre: copia.nimbu.nombre === 'Brumel' ? 'Nimbu' : copia.nimbu.nombre,
      };
    }
    copia.mundo = { ...(copia.mundo || {}), encuentros: [], fecha: '' };
    return copia;
  },
  // v2 → v3: el compañero conserva su especie (Nimbu o Nimbu radiante) y
  // estrena habilidades propias (máx. 5), registro de aprendidas/rechazadas
  // y evoluciones completadas. El saneo rellena lo que falte en partidas v2.
  2: (datos) => {
    const copia = { ...datos, esquema: 3 };
    if (copia.nimbu && typeof copia.nimbu === 'object') {
      const n = copia.nimbu;
      copia.nimbu = {
        ...n,
        especie: n.especie || 'nimbu',
        habilidades: Array.isArray(n.habilidades) ? n.habilidades : [],
        habilidadesAprendidas: Array.isArray(n.habilidadesAprendidas) ? n.habilidadesAprendidas : [],
        habilidadesRechazadas: Array.isArray(n.habilidadesRechazadas) ? n.habilidadesRechazadas : [],
        evoluciones: Array.isArray(n.evoluciones) ? n.evoluciones : [],
      };
    }
    return copia;
  },
  // v3 → v4: desaparecen el equipo y el entrenamiento. Los puntos de
  // habilidad y el entrenamiento antiguos se convierten 1:1 en puntos libres
  // (decisión §5.3 de overhaul.md) para no perder progreso. Del inventario se
  // retiran los seis objetos de equipo de 0.17.0; oro, consumibles,
  // materiales, pociones, nivel y XP quedan intactos.
  3: (datos) => {
    const copia = { ...datos, esquema: 4 };
    const IDS_EQUIPO_017 = [
      'casco_cuero',
      'coraza_peregrino',
      'botas_ligeras',
      'amuleto_bruma',
      'vara_peregrina',
      'anillo_musgo',
    ];
    if (copia.nimbu && typeof copia.nimbu === 'object') {
      const n = copia.nimbu;
      const puntosHabilidad = Math.max(0, Math.floor(Number(n.puntosHabilidad) || 0));
      const entrenamiento = Math.max(0, Math.floor(Number(n.entrenamiento) || 0));
      const puntosLibres = Math.max(0, Math.floor(Number(n.puntosLibres) || 0)) + puntosHabilidad + entrenamiento;
      const { puntosHabilidad: _ph, entrenamiento: _en, equipo: _eq, ...resto } = n;
      copia.nimbu = {
        ...resto,
        puntosLibres,
        puntosAsignados: { vida: 0, fuerza: 0, inteligencia: 0, resistencia: 0, agilidad: 0, energia: 0 },
      };
    }
    if (copia.inventario && typeof copia.inventario === 'object') {
      const inventario = copia.inventario;
      const objetos = { ...((inventario.objetos && typeof inventario.objetos === 'object') ? inventario.objetos : {}) };
      for (const id of IDS_EQUIPO_017) delete objetos[id];
      copia.inventario = { ...inventario, objetos };
    }
    return copia;
  },
};

// Eleva datos al esquema actual. { ok, datos, migradoDesde } o { ok:false, motivo }.
export function migrar(datos) {
  if (!datos || typeof datos !== 'object') return { ok: false, motivo: 'sin_datos' };
  const original = Math.max(0, Math.floor(Number(datos.esquema) || 0));
  let actual = { ...datos };
  let desde = original;
  while (desde < ESQUEMA_PARTIDA) {
    const paso = MIGRACIONES[desde];
    if (!paso) return { ok: false, motivo: `sin_migracion_${desde}` };
    actual = paso(actual);
    desde = Math.max(0, Math.floor(Number(actual && actual.esquema) || 0));
  }
  if (desde > ESQUEMA_PARTIDA) return { ok: false, motivo: 'esquema_futuro' };
  return { ok: true, datos: actual, migradoDesde: original };
}

// Guarda la partida bajo CLAVE_GUARDADO; la copia anterior pasa a CLAVE_RESPALDO.
export function guardar(almacen, partida) {
  if (!almacen) return { ok: false, motivo: 'sin_almacen' };
  if (!partida || typeof partida !== 'object') return { ok: false, motivo: 'sin_partida' };
  const previa = leer(almacen, CLAVE_GUARDADO);
  if (previa) escribir(almacen, CLAVE_RESPALDO, previa);
  const datos = { ...partida, esquema: ESQUEMA_PARTIDA, version: VERSION, actualizado: ahoraIso() };
  const texto = JSON.stringify(datos);
  if (!escribir(almacen, CLAVE_GUARDADO, texto)) return { ok: false, motivo: 'sin_espacio' };
  return { ok: true, fecha: datos.actualizado, bytes: texto.length };
}

// Carga la partida: principal primero, respaldo después. Sanea siempre.
// { ok, fuente, partida } | { ok: false, motivo, partida: null }.
export function cargar(almacen) {
  if (!almacen) return { ok: false, motivo: 'sin_almacen', partida: null };
  const intentos = [
    { clave: CLAVE_GUARDADO, fuente: 'principal' },
    { clave: CLAVE_RESPALDO, fuente: 'respaldo' },
  ];
  let motivo = 'sin_partida';
  for (const intento of intentos) {
    const cruda = leer(almacen, intento.clave);
    if (!cruda) continue;
    const parse = intentarParse(cruda);
    if (!parse.ok) {
      motivo = 'corrupta';
      continue;
    }
    const mig = migrar(parse.valor);
    if (!mig.ok) {
      motivo = mig.motivo;
      continue;
    }
    return { ok: true, fuente: intento.fuente, partida: sanearPartida(mig.datos) };
  }
  return { ok: false, motivo, partida: null };
}

// Carga o crea: conveniencia para el arranque de la interfaz.
export function cargarOCrear(almacen, opciones = {}) {
  const resultado = cargar(almacen);
  if (resultado.ok) return { ...resultado, nueva: false };
  return { ok: true, nueva: true, fuente: null, partida: crearPartidaInicial(opciones) };
}

// Exporta la partida como JSON legible (con esquema y sello de versión).
export function exportarPartida(partida) {
  const datos = sanearPartida(partida);
  datos.esquema = ESQUEMA_PARTIDA;
  datos.version = VERSION;
  datos.actualizado = ahoraIso();
  return JSON.stringify(datos, null, 2);
}

// Importa un JSON exportado (o un guardado antiguo): parse → migrar → saneo.
export function importarPartida(texto) {
  const parse = intentarParse(typeof texto === 'string' ? texto : '');
  if (!parse.ok) return { ok: false, motivo: 'json_invalido' };
  const mig = migrar(parse.valor);
  if (!mig.ok) return { ok: false, motivo: mig.motivo };
  return { ok: true, partida: sanearPartida(mig.datos) };
}

// Resumen del almacenamiento para la vista de ajustes.
export function resumenAlmacen(almacen) {
  const entrada = (clave) => {
    const texto = almacen ? leer(almacen, clave) : null;
    return { existe: typeof texto === 'string' && texto.length > 0, bytes: texto ? texto.length : 0 };
  };
  return { principal: entrada(CLAVE_GUARDADO), respaldo: entrada(CLAVE_RESPALDO) };
}

// Borra la partida guardada (reiniciar). No toca otras claves.
export function borrarPartida(almacen) {
  if (!almacen) return { ok: false, motivo: 'sin_almacen' };
  borrar(almacen, CLAVE_GUARDADO);
  borrar(almacen, CLAVE_RESPALDO);
  return { ok: true };
}

// Nivel máximo disponible para validaciones de interfaz.
export const NIVEL_TOPE = NIVEL_MAXIMO;
