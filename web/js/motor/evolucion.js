// PETXANTE — evolución (motor, sin DOM).
// Reglas: una criatura evoluciona cuando alcanza el nivel de su cadena de
// evolución (js/datos/evolucion.js) y consume una poción concreta de su tipo
// (p. ej. Poción de evolución baja acuática). La poción se fabrica en la
// mochila con materiales propios de su clase. Al evolucionar cambia de
// especie, conserva nivel, XP, puntos libres, puntos asignados, memoria y
// habilidades, y sus atributos pasan a regirse por la especie nueva.

import { ESPECIES } from '../datos/especies.js';
import { obtenerEvolucion } from '../datos/evolucion.js';
import { cantidadObjeto, quitarObjeto } from './inventario.js';

// Resumen de requisitos para la interfaz. Devuelve null si la especie no
// tiene evolución definida.
export function requisitosEvolucion(especieId, nivel) {
  const evolucion = obtenerEvolucion(especieId);
  if (!evolucion) return null;
  const n = Math.max(1, Math.floor(Number(nivel) || 1));
  return {
    ...evolucion,
    nivelActual: n,
    nivelCumplido: n >= evolucion.nivel,
    nivelRestante: Math.max(0, evolucion.nivel - n),
    especieDestino: ESPECIES[evolucion.hacia] || null,
  };
}

// ¿Puede evolucionar ya esta criatura con este inventario?
// Devuelve { ok, motivo, evolucion, ... } sin mutar nada.
export function puedeEvolucionar(criatura, inventario) {
  const especie = criatura && ESPECIES[criatura.especie];
  if (!especie) return { ok: false, motivo: 'especie_desconocida' };
  const evolucion = obtenerEvolucion(criatura.especie);
  if (!evolucion) return { ok: false, motivo: 'sin_evolucion' };
  if (!ESPECIES[evolucion.hacia]) {
    return { ok: false, motivo: 'evolucion_invalida', evolucion };
  }
  const nivel = Math.max(1, Math.floor(Number(criatura.nivel) || 1));
  if (nivel < evolucion.nivel) {
    return { ok: false, motivo: 'nivel_insuficiente', evolucion, nivel, nivelRequerido: evolucion.nivel };
  }
  const pociones = cantidadObjeto(inventario, evolucion.pocion);
  if (pociones < 1) {
    return { ok: false, motivo: 'sin_pocion', evolucion, pocion: evolucion.pocion, nivel };
  }
  return { ok: true, motivo: null, evolucion, pocion: evolucion.pocion, nivel };
}

// Evoluciona a la criatura: gasta la poción y cambia su especie. Muta
// `criatura` y `inventario`. Devuelve { ok, motivo, desde, hacia, ... }.
export function evolucionar(criatura, inventario) {
  const comprobacion = puedeEvolucionar(criatura, inventario);
  if (!comprobacion.ok) return comprobacion;
  const { evolucion } = comprobacion;
  quitarObjeto(inventario, evolucion.pocion, 1);
  const desde = criatura.especie;
  criatura.especie = evolucion.hacia;
  if (!Array.isArray(criatura.evoluciones)) criatura.evoluciones = [];
  if (!criatura.evoluciones.includes(evolucion.id)) criatura.evoluciones.push(evolucion.id);
  return {
    ok: true,
    motivo: null,
    desde,
    hacia: evolucion.hacia,
    evolucion,
    especie: ESPECIES[evolucion.hacia],
  };
}
