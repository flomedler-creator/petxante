// PETXANTE — progresión (motor, sin DOM).
// XP, subida de nivel, puntos de habilidad, +10 salud por nivel y
// escalado por tramos 1–100.

import {
  NIVEL_MAXIMO,
  PUNTOS_HABILIDAD_POR_NIVEL,
  CURACION_SUBIR_NIVEL,
  xpParaSiguienteNivel,
  xpAcumuladaHasta,
} from '../nucleo/constantes.js';
import { clamp } from '../nucleo/util.js';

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

// Aplica XP a un progreso { nivel, xp, puntosHabilidad } sin mutar la entrada.
// Regla: +1 nivel, +1 punto de habilidad y +10 de salud por nivel ganado.
export function otorgarXp(progreso, cantidad) {
  let nivel = clamp(Math.floor((progreso && progreso.nivel) || 1), 1, NIVEL_MAXIMO);
  let xp = Math.max(0, Math.floor((progreso && progreso.xp) || 0));
  let puntosHabilidad = Math.max(0, Math.floor((progreso && progreso.puntosHabilidad) || 0));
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

  puntosHabilidad += nivelesGanados * PUNTOS_HABILIDAD_POR_NIVEL;
  const saludGanada = nivelesGanados * CURACION_SUBIR_NIVEL;

  return {
    nivel,
    xp,
    puntosHabilidad,
    nivelesGanados,
    saludGanada,
    xpNecesaria: nivel >= NIVEL_MAXIMO ? 0 : xpParaSiguienteNivel(nivel),
  };
}
