// PETXANTE — atributos efectivos (motor, sin DOM, importable desde Node).
// Paso 1 del combate: atributos base + crecimiento por nivel/especie +
// entrenamiento + equipo + estados + multiplicadores de arquetipo.

import { ESPECIES } from '../datos/especies.js';
import { ARQUETIPOS } from '../datos/arquetipos.js';
import { EQUIPO } from '../datos/objetos.js';
import { ESTADOS } from '../datos/habilidades.js';
import { NIVEL_MAXIMO } from '../nucleo/constantes.js';
import { clamp } from '../nucleo/util.js';

export const NOMBRES_ATRIBUTOS = ['vitalidad', 'fuerza', 'agilidad', 'resistencia', 'inteligencia'];

// Regla del documento maestro: al subir de nivel, +10 de salud.
export const SALUD_POR_NIVEL = 10;

// Rango de entrenamiento 0..10 y su aporte a atributos.
export const ENTRENAMIENTO_MAXIMO = 10;
export const ENTRENAMIENTO_POR_RANGO = { fuerza: 1, agilidad: 0.5, resistencia: 1 };

// Atributos de una especie a un nivel dado (sin equipo ni entrenamiento).
export function atributosBase(especieId, nivel = 1) {
  const especie = ESPECIES[especieId];
  if (!especie) throw new Error(`Especie desconocida: ${especieId}`);
  const n = clamp(Math.floor(nivel), 1, NIVEL_MAXIMO);
  const salida = {};
  for (const clave of NOMBRES_ATRIBUTOS) {
    salida[clave] = especie.base[clave] + especie.crecimiento[clave] * (n - 1);
  }
  return salida;
}

// Suma los bonos del equipo. `equipo` puede ser { espacio: objetoId } o [objetoId].
export function bonosEquipo(equipo = {}) {
  const ids = Array.isArray(equipo) ? equipo : Object.values(equipo || {});
  const bonos = {};
  for (const id of ids) {
    const objeto = EQUIPO[id];
    if (!objeto || !objeto.bonos) continue;
    for (const [clave, valor] of Object.entries(objeto.bonos)) {
      bonos[clave] = (bonos[clave] || 0) + valor;
    }
  }
  return bonos;
}

// Suma los bonos porcentuales del equipo (bonosPct: { atributo: 0.08 } = +8%).
// Los porcentajes escalan con el nivel para que el equipo siga importando
// en niveles altos; los planos siguen siendo útiles al principio.
export function bonosPctEquipo(equipo = {}) {
  const ids = Array.isArray(equipo) ? equipo : Object.values(equipo || {});
  const pct = {};
  for (const id of ids) {
    const objeto = EQUIPO[id];
    if (!objeto || !objeto.bonosPct) continue;
    for (const [clave, valor] of Object.entries(objeto.bonosPct)) {
      pct[clave] = (pct[clave] || 0) + valor;
    }
  }
  return pct;
}

// Multiplicadores de atributo aportados por estados activos (si los datos los definen).
function modificadoresEstado(estados = []) {
  const multiplicadores = {};
  for (const entrada of estados) {
    const id = typeof entrada === 'string' ? entrada : entrada && entrada.id;
    const estado = ESTADOS[id];
    if (estado && estado.modAtributos) {
      for (const [clave, factor] of Object.entries(estado.modAtributos)) {
        multiplicadores[clave] = (multiplicadores[clave] || 1) * factor;
      }
    }
  }
  return multiplicadores;
}

// Calcula los atributos efectivos de una criatura.
// criatura: { especie, nivel, entrenamiento, equipo, arquetipo, estados, multiplicadorRitmo }
// `multiplicadorRitmo` (opcional, 1 por defecto) refleja el ritmo vital de
// Nimbu: en su hora habitual de entrenar está más fuerte (fuerza y agilidad).
// Devuelve atributos (enteros), defensa derivada, saludMax, arquetipo y rasgos.
export function calcularAtributosEfectivos(criatura) {
  const {
    especie: especieId,
    nivel = 1,
    entrenamiento = 0,
    equipo = {},
    estados = [],
  } = criatura || {};
  const especie = ESPECIES[especieId];
  if (!especie) throw new Error(`Especie desconocida: ${especieId}`);
  const arquetipo = ARQUETIPOS[criatura.arquetipo || especie.arquetipo] || ARQUETIPOS.equilibrado;
  const n = clamp(Math.floor(nivel), 1, NIVEL_MAXIMO);
  const base = atributosBase(especieId, n);
  const bonos = bonosEquipo(equipo);
  const bonosPct = bonosPctEquipo(equipo);
  const rango = clamp(Math.floor(entrenamiento), 0, ENTRENAMIENTO_MAXIMO);
  const mult = modificadoresEstado(estados);
  const ritmo = clamp(Number(criatura.multiplicadorRitmo) || 1, 0.5, 1.5);

  const atributos = {};
  for (const clave of NOMBRES_ATRIBUTOS) {
    let valor = base[clave] + (bonos[clave] || 0);
    if (ENTRENAMIENTO_POR_RANGO[clave]) valor += ENTRENAMIENTO_POR_RANGO[clave] * rango;
    if (bonosPct[clave]) valor *= 1 + bonosPct[clave];
    if (mult[clave]) valor *= mult[clave];
    // El ritmo vital solo afecta a fuerza (daño) y agilidad (iniciativa).
    if (ritmo !== 1 && (clave === 'fuerza' || clave === 'agilidad')) valor *= ritmo;
    atributos[clave] = Math.max(1, Math.round(valor));
  }

  const defensa = Math.max(
    0,
    Math.round((atributos.resistencia + (bonos.defensa || 0)) * (1 + (bonosPct.defensa || 0)) * arquetipo.defensa)
  );
  const saludMax = Math.max(1, Math.round(atributos.vitalidad * arquetipo.vida) + SALUD_POR_NIVEL * (n - 1));

  return {
    ...atributos,
    defensa,
    saludMax,
    arquetipoId: arquetipo.id,
    especieId,
    nivel: n,
    morfologia: especie.morfologia,
    tipo: especie.tipo,
    jefe: !!especie.jefe,
  };
}

// Daño básico del documento maestro:
//   floor(14 + random()*8 + nivel*2 + rangoEntrenamiento*2)
export function poderBaseAtaque(nivel, entrenamiento = 0, rng = Math.random) {
  const n = Math.max(1, Math.floor(nivel));
  const r = clamp(Math.floor(entrenamiento), 0, ENTRENAMIENTO_MAXIMO);
  return Math.floor(14 + rng() * 8 + n * 2 + r * 2);
}
