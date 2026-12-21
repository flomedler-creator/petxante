// PETXANTE — progresión (motor, sin DOM).
// XP, subida de nivel, puntos libres y escalado por tramos 1–100.
// El crecimiento automático por nivel lo marca la tabla de la especie (cuya
// naturaleza queda descrita por su clase). No hay puntos de habilidad ni
// salud fija por nivel: Vida crece con la especie y con los puntos libres.

import {
  NIVEL_MAXIMO,
  PUNTOS_LIBRES_POR_NIVEL,
  xpParaSiguienteNivel,
  xpAcumuladaHasta,
} from '../nucleo/constantes.js';
import { clamp } from '../nucleo/util.js';
import { ESPECIES } from '../datos/especies.js';
import {
  NOMBRES_ATRIBUTOS,
  calcularAtributosEfectivos,
  normalizarPuntosAsignados,
} from './atributos.js';

export { xpParaSiguienteNivel, xpAcumuladaHasta };

// Tramos de escalado de enemigos previstos en el documento maestro.
export const TRAMOS_ESCALADO = [
  { desde: 1, hasta: 10, nombre: 'Inicial' },
  { desde: 11, hasta: 25, nombre: 'Aprendiz' },
  { desde: 26, hasta: 45, nombre: 'Veterano' },
  { desde: 46, hasta: 70, nombre: 'Experto' },
  { desde: 71, hasta: 90, nombre: 'Maestro' },
  { desde: 91, hasta: 100, nombre: 'Leyenda' },
];

export function tramoDeNivel(nivel) {
  const n = clamp(Math.floor(Number(nivel) || 1), 1, NIVEL_MAXIMO);
  return TRAMOS_ESCALADO.find((t) => n >= t.desde && n <= t.hasta) || TRAMOS_ESCALADO[TRAMOS_ESCALADO.length - 1];
}

// XP que otorga un enemigo derrotado según su nivel.
export function xpPorEnemigo(enemigoNivel, opciones = {}) {
  const n = Math.max(1, Math.floor(Number(enemigoNivel) || 1));
  const base = Math.round(30 + 15 * n + 5 * Math.pow(n, 1.1));
  return opciones.esJefe ? Math.round(base * 4) : base;
}

// Oro que suelta un enemigo derrotado.
export function oroPorEnemigo(enemigoNivel, opciones = {}) {
  const n = Math.max(1, Math.floor(Number(enemigoNivel) || 1));
  const base = Math.round(6 + n * 2);
  return opciones.esJefe ? base * 5 : base;
}

// XP que falta para subir al siguiente nivel.
export function xpRestante(nivel, xp) {
  if (nivel >= NIVEL_MAXIMO) return 0;
  return Math.max(0, xpParaSiguienteNivel(nivel) - Math.max(0, xp || 0));
}

// Porcentaje 0..100 de avance hacia el siguiente nivel.
export function porcentajeNivel(nivel, xp) {
  if (nivel >= NIVEL_MAXIMO) return 100;
  const necesaria = xpParaSiguienteNivel(nivel);
  return clamp(Math.round((Math.max(0, xp || 0) / necesaria) * 100), 0, 100);
}

// Compara las seis estadísticas efectivas entre dos niveles usando la misma
// especie y los mismos puntos asignados. Devuelve { stat: { antes, despues } }
// solo para las estadísticas que cambian. Es la base del resumen de la
// pantalla de subida de nivel.
export function resumenSubidaNivel(especieId, nivelAntes, nivelDespues, puntosAsignados = {}) {
  if (!especieId || !ESPECIES[especieId]) return {};
  const antes = calcularAtributosEfectivos({
    especie: especieId,
    nivel: nivelAntes,
    puntosAsignados: normalizarPuntosAsignados(puntosAsignados),
  });
  const despues = calcularAtributosEfectivos({
    especie: especieId,
    nivel: nivelDespues,
    puntosAsignados: normalizarPuntosAsignados(puntosAsignados),
  });
  const mejoras = {};
  for (const stat of NOMBRES_ATRIBUTOS) {
    if (antes[stat] !== despues[stat]) mejoras[stat] = { antes: antes[stat], despues: despues[stat] };
  }
  return mejoras;
}

// Aplica XP a un progreso { nivel, xp, especie, puntosLibres, puntosAsignados }
// sin mutar la entrada. Cada nivel ganado otorga PUNTOS_LIBRES_POR_NIVEL.
// Devuelve { nivel, xp, nivelesGanados, puntosLibres, puntosLibresGanados,
// mejoras, xpNecesaria }; `mejoras` contiene antes/después de las seis stats
// por el crecimiento automático de la especie.
export function otorgarXp(progreso, cantidad) {
  const nivelAntes = clamp(Math.floor((progreso && progreso.nivel) || 1), 1, NIVEL_MAXIMO);
  let nivel = nivelAntes;
  let xp = Math.max(0, Math.floor((progreso && progreso.xp) || 0));
  const puntosLibresAntes = Math.max(0, Math.floor((progreso && progreso.puntosLibres) || 0));
  let nivelesGanados = 0;

  xp += Math.max(0, Math.floor(Number(cantidad) || 0));
  while (nivel < NIVEL_MAXIMO) {
    const necesaria = xpParaSiguienteNivel(nivel);
    if (xp < necesaria) break;
    xp -= necesaria;
    nivel += 1;
    nivelesGanados += 1;
  }
  if (nivel >= NIVEL_MAXIMO) xp = 0; // nivel máximo: sin XP residual

  const puntosLibresGanados = nivelesGanados * PUNTOS_LIBRES_POR_NIVEL;
  const puntosLibres = puntosLibresAntes + puntosLibresGanados;
  const mejoras = nivelesGanados > 0
    ? resumenSubidaNivel(
        progreso && progreso.especie,
        nivelAntes,
        nivel,
        (progreso && progreso.puntosAsignados) || {}
      )
    : {};

  return {
    nivel,
    xp,
    nivelesGanados,
    puntosLibres,
    puntosLibresGanados,
    mejoras,
    xpNecesaria: nivel >= NIVEL_MAXIMO ? 0 : xpParaSiguienteNivel(nivel),
  };
}
