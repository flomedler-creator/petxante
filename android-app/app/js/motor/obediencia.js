// PETXANTE — obediencia de Nimbu (motor, sin DOM).
// Modelo de 5 dimensiones. La obediencia NO equivale a confianza:
// confianza, disciplina y vínculo la sostienen; el estrés la reduce;
// la independencia mide la tendencia a actuar por cuenta propia.

import { clamp } from '../nucleo/util.js';

export const DIMENSIONES_OBEDIENCIA = ['confianza', 'disciplina', 'vinculo', 'independencia', 'estres'];

export const VALORES_INICIALES = {
  confianza: 50,
  disciplina: 50,
  vinculo: 45,
  independencia: 35,
  estres: 20,
};

export function obedienciaInicial() {
  return { ...VALORES_INICIALES };
}

export function normalizarObediencia(dims = {}) {
  const salida = {};
  for (const d of DIMENSIONES_OBEDIENCIA) {
    const v = Number(dims && dims[d]);
    salida[d] = clamp(Number.isFinite(v) ? v : VALORES_INICIALES[d], 0, 100);
  }
  return salida;
}

// Obediencia efectiva 0..100.
export function obedienciaEfectiva(dims) {
  const d = normalizarObediencia(dims);
  const base = d.confianza * 0.35 + d.disciplina * 0.35 + d.vinculo * 0.3;
  const factorEstres = 1 - d.estres / 200; // estrés 100 => ×0,5
  return clamp(Math.round(base * factorEstres), 0, 100);
}

// Probabilidad de que Nimbu ejecute la orden del jugador.
// Repetir la misma orden molesta más cuanto más independiente es.
export function probabilidadObedecer(dims, opciones = {}) {
  const d = normalizarObediencia(dims);
  let p = obedienciaEfectiva(d) / 100;
  if (opciones.ordenRepetida) p -= 0.08 * (d.independencia / 100);
  return clamp(p, 0.05, 0.98);
}

// Resuelve si Nimbu obedece una orden.
// Devuelve { obedece, estado: 'obedece'|'autonomo'|'duda', mensaje }.
export function evaluarOrden(dims, rng = Math.random, opciones = {}) {
  const d = normalizarObediencia(dims);
  const p = probabilidadObedecer(d, opciones);
  if (rng() <= p) {
    return { obedece: true, estado: 'obedece', mensaje: 'Nimbu sigue la orden.' };
  }
  // No obedece: o duda (pierde la acción) o actúa por su cuenta.
  const pAutonomia = clamp((d.independencia / 100) * 0.7 + (d.estres / 100) * 0.3, 0.05, 0.9);
  if (rng() < pAutonomia) {
    return { obedece: false, estado: 'autonomo', mensaje: 'Nimbu decide actuar por su cuenta.' };
  }
  return { obedece: false, estado: 'duda', mensaje: 'Nimbu duda y no ejecuta la orden.' };
}

// Aplica cambios (positivos o negativos) a las dimensiones, con límites 0..100.
export function aplicarCambiosObediencia(dims, cambios = {}) {
  const d = normalizarObediencia(dims);
  for (const [clave, delta] of Object.entries(cambios)) {
    if (!DIMENSIONES_OBEDIENCIA.includes(clave)) continue;
    const n = Number(delta);
    if (!Number.isFinite(n)) continue;
    d[clave] = clamp(d[clave] + n, 0, 100);
  }
  return d;
}

// Etiqueta cualitativa de un valor 0..100.
export function etiquetaObediencia(valor) {
  const v = clamp(Number(valor) || 0, 0, 100);
  if (v < 25) return 'Muy baja';
  if (v < 50) return 'Baja';
  if (v < 75) return 'Media';
  if (v < 90) return 'Alta';
  return 'Excelente';
}

// Resumen legible de las 5 dimensiones.
export function resumenObediencia(dims) {
  const d = normalizarObediencia(dims);
  return {
    efectiva: obedienciaEfectiva(d),
    etiqueta: etiquetaObediencia(obedienciaEfectiva(d)),
    dimensiones: d,
  };
}
