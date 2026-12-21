// PETXANTE — utilidades de administración (motor, sin DOM).
// Las usa el panel de administración (pruebas): subir niveles, evolucionar sin
// requisitos, dar objetos y oro, poner a Nimbu al borde de la derrota, etc.
// Todas mutan la partida recibida y devuelven { ok, mensaje }.

import { NIVEL_MAXIMO, xpParaSiguienteNivel } from '../nucleo/constantes.js';
import { crearPartidaInicial, atributosNimbu } from '../nucleo/estado.js';
import { otorgarXp } from './progresion.js';
import { evolucionar, requisitosEvolucion } from './evolucion.js';
import { agregarObjeto, agregarOro, tieneObjeto } from './inventario.js';
import { obtenerEspecie } from '../datos/especies.js';
import { CONSUMIBLES, MATERIALES, POCIONES, obtenerObjeto } from '../datos/objetos.js';

// Catálogos que se pueden dar en bloque desde el panel.
export const CATALOGOS_ADMIN = {
  consumibles: CONSUMIBLES,
  materiales: MATERIALES,
  pociones: POCIONES,
};

// Sube a Nimbu `cantidad` niveles con la misma regla que el juego (XP y puntos
// libres), sin pasarse del nivel máximo. Si Nimbu estaba con la salud llena,
// sigue lleno tras el aumento de salud máxima; si no, conserva su salud.
export function subirNivel(partida, cantidad = 1) {
  const b = partida.nimbu;
  const pasos = Math.max(1, Math.floor(Number(cantidad) || 1));
  let xp = 0;
  for (let i = 0; i < pasos && b.nivel + i < NIVEL_MAXIMO; i++) {
    xp += xpParaSiguienteNivel(b.nivel + i);
  }
  if (xp <= 0) {
    return { ok: false, mensaje: `${b.nombre} ya está en el nivel máximo (${NIVEL_MAXIMO}).` };
  }
  const maxAntes = atributosNimbu(partida).saludMax;
  const estabaLleno = b.salud >= maxAntes;
  const progreso = otorgarXp(b, xp);
  b.nivel = progreso.nivel;
  b.xp = progreso.xp;
  b.puntosLibres = progreso.puntosLibres;
  const maxDespues = atributosNimbu(partida).saludMax;
  if (estabaLleno) b.salud = maxDespues;
  else b.salud = Math.min(b.salud, maxDespues);
  return {
    ok: true,
    nivelesGanados: progreso.nivelesGanados,
    puntosLibres: b.puntosLibres,
    puntosLibresGanados: progreso.puntosLibresGanados,
    mejoras: progreso.mejoras,
    mensaje: `✨ ${b.nombre} sube a nivel ${b.nivel} (+${progreso.nivelesGanados} niveles, +${progreso.puntosLibresGanados} pts libres; ${b.puntosLibres} sin gastar).`,
  };
}

// Fija un nivel concreto (hacia arriba usa subirNivel; hacia abajo quita XP).
export function ponerNivel(partida, nivel) {
  const b = partida.nimbu;
  const objetivo = Math.min(NIVEL_MAXIMO, Math.max(1, Math.floor(Number(nivel) || 1)));
  if (objetivo > b.nivel) return subirNivel(partida, objetivo - b.nivel);
  if (objetivo === b.nivel) {
    return { ok: false, mensaje: `${b.nombre} ya está en el nivel ${b.nivel}.` };
  }
  b.nivel = objetivo;
  b.xp = 0;
  b.salud = Math.min(b.salud, atributosNimbu(partida).saludMax);
  return { ok: true, mensaje: `Nivel ajustado a ${b.nivel}.` };
}

// Evoluciona ya: completa el nivel requerido y entrega la poción si faltan.
export function evolucionarYa(partida) {
  const b = partida.nimbu;
  const req = requisitosEvolucion(b.especie, b.nivel);
  if (!req) {
    const especieActual = obtenerEspecie(b.especie);
    if (especieActual && especieActual.esEvolucionFinal) {
      return { ok: false, mensaje: `${b.nombre} ya está en su forma final.` };
    }
    return { ok: false, mensaje: `${b.nombre} no tiene evolución definida.` };
  }
  const especieVieja = obtenerEspecie(b.especie);
  if (b.nivel < req.nivel) subirNivel(partida, req.nivel - b.nivel);
  if (!tieneObjeto(partida.inventario, req.pocion, 1)) {
    agregarObjeto(partida.inventario, req.pocion, 1);
  }
  const resultado = evolucionar(b, partida.inventario);
  if (!resultado.ok) return { ok: false, mensaje: `No se pudo evolucionar (${resultado.motivo}).` };
  if (especieVieja && b.nombre === especieVieja.nombre) b.nombre = resultado.especie.nombre;
  b.salud = atributosNimbu(partida).saludMax;
  return {
    ok: true,
    mensaje: `✨ ¡${b.nombre} ha evolucionado a ${resultado.especie.nombre}! Salud al máximo.`,
    desde: resultado.desde,
    hacia: resultado.hacia,
    evolucion: resultado.evolucion,
    especie: resultado.especie,
  };
}

// Vuelve a dejar a Nimbu como al empezar (Nimbu nivel 1, habilidades base).
export function resetearNimbu(partida) {
  partida.nimbu = crearPartidaInicial().nimbu;
  return { ok: true, mensaje: '♻️ Nimbu vuelve a nivel 1 (Nimbu base).' };
}

export function curarNimbu(partida) {
  const b = partida.nimbu;
  b.salud = atributosNimbu(partida).saludMax;
  return { ok: true, mensaje: `❤️ Salud de ${b.nombre} al máximo (${b.salud}).` };
}

export function dejarAlBorde(partida) {
  const b = partida.nimbu;
  b.salud = 1;
  return { ok: true, mensaje: `💔 ${b.nombre} queda con 1 de salud.` };
}

// Atajo de administración/pruebas: suma puntos libres sin subir de nivel.
export function darPuntosLibres(partida, cantidad = 1) {
  const b = partida.nimbu;
  const n = Math.max(1, Math.floor(Number(cantidad) || 1));
  b.puntosLibres = Math.max(0, Math.floor(Number(b.puntosLibres) || 0)) + n;
  return { ok: true, puntosLibres: b.puntosLibres, mensaje: `✨ +${n} puntos libres (total ${b.puntosLibres}).` };
}

export function darOro(partida, cantidad = 1000) {
  const n = Math.max(1, Math.floor(Number(cantidad) || 1000));
  agregarOro(partida.inventario, n);
  return { ok: true, mensaje: `💰 +${n} de oro (total ${partida.inventario.oro}).` };
}

// Da `cantidad` de todos los objetos de un catálogo (materiales, consumibles…).
export function darCatalogo(partida, tipo, cantidad = 1) {
  const catalogo = CATALOGOS_ADMIN[tipo];
  if (!catalogo) return { ok: false, mensaje: 'Catálogo desconocido.' };
  const n = Math.max(1, Math.floor(Number(cantidad) || 1));
  const ids = Object.keys(catalogo);
  for (const id of ids) agregarObjeto(partida.inventario, id, n);
  return { ok: true, mensaje: `🎁 +${n} de ${ids.length} objetos (${tipo}).` };
}

export function darObjeto(partida, id, cantidad = 1) {
  if (!obtenerObjeto(id)) return { ok: false, mensaje: 'Ese objeto no existe.' };
  const n = Math.max(1, Math.floor(Number(cantidad) || 1));
  const resultado = agregarObjeto(partida.inventario, id, n);
  if (!resultado.ok) return { ok: false, mensaje: 'No se pudo añadir ese objeto.' };
  return { ok: true, mensaje: `🎁 ${obtenerObjeto(id).nombre} ×${resultado.cantidad}.` };
}
