// PETXANTE — atributos efectivos (motor, sin DOM, importable desde Node).
// Seis estadísticas principales: vida, fuerza, inteligencia, resistencia,
// agilidad y energía. Crecen por especie/nivel y por puntos libres invertidos.
// No hay entrenamiento, equipo, arquetipos ni defensa derivada.

import { ESPECIES } from '../datos/especies.js';
import { ESTADOS } from '../datos/habilidades.js';
import { NIVEL_MAXIMO, VALOR_PUNTO } from '../nucleo/constantes.js';
import { clamp } from '../nucleo/util.js';

export const NOMBRES_ATRIBUTOS = ['vida', 'fuerza', 'inteligencia', 'resistencia', 'agilidad', 'energia'];

// Puntos libres invertidos por estadística, siempre enteros no negativos.
export function normalizarPuntosAsignados(puntos = {}) {
  const salida = {};
  for (const clave of NOMBRES_ATRIBUTOS) {
    salida[clave] = Math.max(0, Math.floor(Number(puntos && puntos[clave]) || 0));
  }
  return salida;
}

export function puntosAsignadosVacios() {
  return normalizarPuntosAsignados({});
}

// Atributos naturales de una especie a un nivel dado (sin puntos libres),
// antes de redondear. El crecimiento numérico de cada especie marca la curva.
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

// Aplica los puntos libres a unas estadísticas base.
// Fuerza, Inteligencia, Resistencia y Agilidad suman VALOR_PUNTO por punto.
// Energía suma VALOR_PUNTO.energia a la estadística (y por tanto a energiaMax).
// Vida suma VALOR_PUNTO.vida directamente a saludMax; se devuelve en `saludExtra`
// para que la estadística Vida siga siendo el valor de la especie.
export function aplicarPuntosLibres(atributos, puntos = {}) {
  const pts = normalizarPuntosAsignados(puntos);
  const salida = { ...atributos };
  for (const clave of ['fuerza', 'inteligencia', 'resistencia', 'agilidad', 'energia']) {
    salida[clave] = (Number(salida[clave]) || 0) + pts[clave] * VALOR_PUNTO[clave];
  }
  salida.saludExtra = pts.vida * VALOR_PUNTO.vida;
  return salida;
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
// criatura: { especie, nivel, puntosAsignados, estados, multiplicadorRitmo }
// `multiplicadorRitmo` (opcional, 1 por defecto) refleja el ritmo vital de
// Nimbu: en su hora habitual está más fuerte (fuerza y agilidad).
// Devuelve las seis estadísticas enteras, saludMax, energiaMax y rasgos.
export function calcularAtributosEfectivos(criatura) {
  const {
    especie: especieId,
    nivel = 1,
    puntosAsignados = {},
    estados = [],
  } = criatura || {};
  const especie = ESPECIES[especieId];
  if (!especie) throw new Error(`Especie desconocida: ${especieId}`);
  const n = clamp(Math.floor(nivel), 1, NIVEL_MAXIMO);
  const pts = normalizarPuntosAsignados(puntosAsignados);
  const base = aplicarPuntosLibres(atributosBase(especieId, n), pts);
  const mult = modificadoresEstado(estados);
  const ritmo = clamp(Number(criatura.multiplicadorRitmo) || 1, 0.5, 1.5);

  const atributos = {};
  for (const clave of NOMBRES_ATRIBUTOS) {
    let valor = base[clave];
    if (mult[clave]) valor *= mult[clave];
    // El ritmo vital solo afecta a fuerza (daño) y agilidad (iniciativa/esquiva).
    if (ritmo !== 1 && (clave === 'fuerza' || clave === 'agilidad')) valor *= ritmo;
    atributos[clave] = Math.max(1, Math.round(valor));
  }

  const saludMax = Math.max(1, atributos.vida * 10 + base.saludExtra);
  const energiaMax = Math.max(0, atributos.energia);

  return {
    ...atributos,
    saludMax,
    energiaMax,
    especieId,
    nivel: n,
    morfologia: especie.morfologia,
    tipo: especie.tipo,
    jefe: !!especie.jefe,
  };
}

// Daño base sin entrenamiento: floor(14 + rng()*8 + nivel*2).
export function poderBaseAtaque(nivel, rng = Math.random) {
  const n = Math.max(1, Math.floor(nivel));
  return Math.floor(14 + rng() * 8 + n * 2);
}
