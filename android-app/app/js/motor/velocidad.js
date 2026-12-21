// PETXANTE — velocidad e iniciativa (motor, sin DOM).
// La velocidad combina: agilidad × modificación morfológica × tipo de criatura
// + entrenamiento + equipo + estados temporales (ralentización).

import { ESPECIES, MORFOLOGIAS, TIPOS_CRIATURA } from '../datos/especies.js';
import { ESTADOS } from '../datos/habilidades.js';
import { EQUIPO } from '../datos/objetos.js';
import { calcularAtributosEfectivos, ENTRENAMIENTO_MAXIMO } from './atributos.js';
import { clamp, redondear } from '../nucleo/util.js';

export function modificadorMorfologia(morfologiaId) {
  return MORFOLOGIAS[morfologiaId] ? MORFOLOGIAS[morfologiaId].modificadorVelocidad : 1;
}

export function modificadorTipo(tipoId) {
  return TIPOS_CRIATURA[tipoId] ? TIPOS_CRIATURA[tipoId].modificadorVelocidad : 1;
}

// Velocidad de una criatura (número con 2 decimales, mínimo 1).
export function calcularVelocidad(criatura) {
  const especie = ESPECIES[criatura && criatura.especie];
  if (!especie) throw new Error(`Especie desconocida: ${criatura && criatura.especie}`);
  const atributos = calcularAtributosEfectivos(criatura);
  const rango = clamp(Math.floor(criatura.entrenamiento || 0), 0, ENTRENAMIENTO_MAXIMO);

  const idsEquipo = Array.isArray(criatura.equipo) ? criatura.equipo : Object.values(criatura.equipo || {});
  let bonoEquipo = 0;
  for (const id of idsEquipo) {
    const objeto = EQUIPO[id];
    if (objeto && objeto.bonos && objeto.bonos.velocidad) bonoEquipo += objeto.bonos.velocidad;
  }

  let multEstados = 1;
  for (const entrada of criatura.estados || []) {
    const id = typeof entrada === 'string' ? entrada : entrada && entrada.id;
    const estado = ESTADOS[id];
    if (estado && typeof estado.modVelocidad === 'number') multEstados *= estado.modVelocidad;
  }

  const base = atributos.agilidad * modificadorMorfologia(especie.morfologia) * modificadorTipo(especie.tipo);
  const velocidad = (base + rango * 1.5 + bonoEquipo) * multEstados;
  return Math.max(1, redondear(velocidad, 2));
}

// Iniciativa = velocidad + pequeño desempate aleatorio [0, 3).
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
