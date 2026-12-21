// PETXANTE — agilidad, iniciativa y esquiva (motor, sin DOM).
// La Agilidad efectiva decide el orden de actuación y la probabilidad de
// esquivar. No hay entrenamiento, equipo ni estadística de velocidad separada.

import { ESTADOS } from '../datos/habilidades.js';
import { PROB_ESQUIVA_MAX } from '../nucleo/constantes.js';
import { calcularAtributosEfectivos } from './atributos.js';
import { clamp, redondear } from '../nucleo/util.js';

// Agilidad de una criatura o combatiente, con los modificadores de estado
// (por ejemplo, Ralentización reduce la Agilidad al 65 %).
export function agilidadEfectiva(criatura) {
  if (!criatura) return 1;
  const atributos =
    criatura.atributos && criatura.atributos.agilidad != null
      ? criatura.atributos
      : calcularAtributosEfectivos(criatura);
  let agilidad = Number(atributos.agilidad) || 1;
  for (const entrada of criatura.estados || []) {
    const id = typeof entrada === 'string' ? entrada : entrada && entrada.id;
    const estado = ESTADOS[id];
    if (!estado) continue;
    const factor = typeof estado.modAgilidad === 'number' ? estado.modAgilidad : estado.modVelocidad;
    if (typeof factor === 'number') agilidad *= factor;
  }
  return Math.max(1, agilidad);
}

// Velocidad a efectos de iniciativa y huida: Agilidad efectiva redondeada.
// Se conserva el nombre para no romper las llamadas existentes.
export function calcularVelocidad(criatura) {
  return Math.max(1, redondear(agilidadEfectiva(criatura), 2));
}

// Iniciativa = Agilidad efectiva + pequeño desempate aleatorio [0, 3).
// Así una diferencia de Agilidad pesa de forma clara, pero el orden no es rígido.
export function calcularIniciativa(criatura, rng = Math.random) {
  return redondear(calcularVelocidad(criatura) + rng() * 3, 2);
}

// Ordena criaturas por iniciativa descendente. Devuelve [{ criatura, iniciativa }].
export function ordenarPorIniciativa(criaturas, rng = Math.random) {
  return criaturas
    .map((criatura, indice) => ({ criatura, iniciativa: calcularIniciativa(criatura, rng), indice }))
    .sort((a, b) => b.iniciativa - a.iniciativa || a.indice - b.indice)
    .map(({ criatura, iniciativa }) => ({ criatura, iniciativa }));
}

// Probabilidad de esquivar un ataque dirigido:
//   clamp(0.25 × (agilidadDefensor − agilidadAtacante) / max(1, agilidadAtacante), 0, 0.30)
// Igual o menos Agilidad que el atacante no permite esquivar. El doble de
// Agilidad da un 25 % y el tope es PROB_ESQUIVA_MAX (30 %).
export function probabilidadEsquiva(defensor, atacante) {
  const agiDef = agilidadEfectiva(defensor);
  const agiAtac = Math.max(1, agilidadEfectiva(atacante));
  if (agiDef <= agiAtac) return 0;
  const prob = 0.25 * ((agiDef - agiAtac) / agiAtac);
  return clamp(prob, 0, PROB_ESQUIVA_MAX);
}
