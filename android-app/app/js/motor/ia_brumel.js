// PETXANTE — IA conductual de Nimbu (motor, sin DOM).
// Base heredable: memoria episódica (máx. 320 eventos), contadores,
// heurísticas y tendencias. Las acciones del jugador se clasifican en
// 6 patrones; una acción aislada NO cambia la personalidad: hacen falta
// al menos MIN_EVENTOS_PATRON eventos del patrón para consolidar un rasgo.

import { MEMORIA_MAXIMA } from '../nucleo/constantes.js';
import { clamp, ahoraIso, elegirPonderado } from '../nucleo/util.js';
import { aplicarCambiosObediencia, normalizarObediencia } from './obediencia.js';

export const PATRONES = ['proteccion', 'paciencia', 'agresividad', 'constancia', 'impulsividad', 'estrategia'];

export const MIN_EVENTOS_PATRON = 3;
export const VENTANA_ANALISIS = 120;
export const PERSONALIDAD_INICIAL = 'En formación';

export const ETIQUETAS_PERSONALIDAD = {
  proteccion: 'Guardián',
  paciencia: 'Sereno',
  agresividad: 'Inquieto',
  constancia: 'Constante',
  impulsividad: 'Impulsivo',
  estrategia: 'Estratega',
};

// Contribución normalizada (suma 1) de cada tipo de evento a los patrones.
export const CONTRIBUCIONES = {
  orden_guardia: { proteccion: 0.6, paciencia: 0.4 },
  orden_cura: { proteccion: 0.7, paciencia: 0.3 },
  orden_velo: { proteccion: 0.4, estrategia: 0.6 },
  orden_ataque: { agresividad: 1 },
  orden_control: { estrategia: 0.6, agresividad: 0.4 },
  orden_energia: { estrategia: 0.5, paciencia: 0.5 },
  orden_espera: { paciencia: 1 },
  orden_huir: { impulsividad: 1 },
  orden_repetida: { impulsividad: 1 },
  cambio_estrategia: { estrategia: 1 },
  combate_ganado: { constancia: 1 },
  combate_perdido: { constancia: 1 },
  combate_huido: { impulsividad: 0.5, constancia: 0.5 },
  dia_jugado: { constancia: 1 },
  entrenamiento: { constancia: 1 },
};

// Memoria episódica vacía.
export function crearMemoriaBrumel() {
  return {
    version: 1,
    eventos: [],
    contadores: {},
    tendencias: Object.fromEntries(PATRONES.map((p) => [p, 0])),
    personalidad: PERSONALIDAD_INICIAL,
    afinidad: 50,
  };
}

// Sanea una memoria cargada de partida: recorta al tope, recompone contadores.
export function normalizarMemoria(memoria) {
  const base = crearMemoriaBrumel();
  const eventos = Array.isArray(memoria && memoria.eventos) ? memoria.eventos : [];
  const recortados = eventos.slice(-MEMORIA_MAXIMA).filter((e) => e && typeof e.tipo === 'string');
  const contadores = {};
  for (const ev of recortados) contadores[ev.tipo] = (contadores[ev.tipo] || 0) + 1;
  base.eventos = recortados;
  base.contadores = contadores;
  base.personalidad = (memoria && memoria.personalidad) || PERSONALIDAD_INICIAL;
  base.afinidad = clamp(Number(memoria && memoria.afinidad) || 50, 0, 100);
  if (memoria && memoria.tendencias && typeof memoria.tendencias === 'object') {
    for (const p of PATRONES) base.tendencias[p] = clamp(Number(memoria.tendencias[p]) || 0, 0, 100);
  }
  return base;
}

// Registra un evento episódico. Si se supera el tope, se descarta el más antiguo.
export function registrarEvento(memoria, tipo, datos = {}, fecha = null) {
  const evento = { tipo: String(tipo || 'desconocido'), datos, fecha: fecha || ahoraIso() };
  memoria.eventos.push(evento);
  if (memoria.eventos.length > MEMORIA_MAXIMA) {
    memoria.eventos.splice(0, memoria.eventos.length - MEMORIA_MAXIMA);
  }
  memoria.contadores = memoria.contadores || {};
  memoria.contadores[evento.tipo] = (memoria.contadores[evento.tipo] || 0) + 1;
  return evento;
}

// Contribución normalizada de un tipo de evento, o null si no clasifica.
export function clasificarEvento(tipo) {
  const c = CONTRIBUCIONES[tipo];
  if (!c) return null;
  const suma = Object.values(c).reduce((s, v) => s + v, 0) || 1;
  const salida = {};
  for (const [patron, peso] of Object.entries(c)) salida[patron] = peso / suma;
  return salida;
}

// Analiza los últimos `ventana` eventos y devuelve tendencias 0..100 y conteo
// de eventos que apoyan cada patrón.
export function analizarPatrones(memoria, ventana = VENTANA_ANALISIS) {
  const eventos = (memoria && Array.isArray(memoria.eventos) ? memoria.eventos : []).slice(-ventana);
  const suma = Object.fromEntries(PATRONES.map((p) => [p, 0]));
  const conteo = Object.fromEntries(PATRONES.map((p) => [p, 0]));
  let clasificados = 0;
  for (const ev of eventos) {
    const c = clasificarEvento(ev.tipo);
    if (!c) continue;
    clasificados += 1;
    for (const [patron, peso] of Object.entries(c)) {
      suma[patron] += peso;
      if (peso > 0) conteo[patron] += 1;
    }
  }
  const total = Math.max(1, clasificados);
  const tendencias = {};
  for (const p of PATRONES) tendencias[p] = clamp(Math.round((suma[p] / total) * 100), 0, 100);
  return { tendencias, conteo, eventosAnalizados: eventos.length, clasificados };
}

// Rasgos consolidados (exige MIN_EVENTOS_PATRON eventos y tendencia >= 40).
export function rasgosPersonales(tendencias, conteo, minimo = MIN_EVENTOS_PATRON) {
  return PATRONES.filter((p) => (conteo[p] || 0) >= minimo && (tendencias[p] || 0) >= 40)
    .sort((a, b) => tendencias[b] - tendencias[a])
    .map((p) => ({ patron: p, etiqueta: ETIQUETAS_PERSONALIDAD[p], valor: tendencias[p] }));
}

// Personalidad dominante: exige >= 55 y MIN_EVENTOS_PATRON. Si no, "En formación".
export function determinarPersonalidad(tendencias, conteo, minimo = MIN_EVENTOS_PATRON) {
  const candidatos = PATRONES.filter((p) => (conteo[p] || 0) >= minimo && (tendencias[p] || 0) >= 55).sort(
    (a, b) => tendencias[b] - tendencias[a]
  );
  return candidatos.length ? ETIQUETAS_PERSONALIDAD[candidatos[0]] : PERSONALIDAD_INICIAL;
}

// Afinidad 0..100 derivada del estilo de juego del jugador.
export function calcularAfinidad(tendencias) {
  const t = tendencias || {};
  const v = (k) => Number(t[k]) || 0;
  const base =
    50 +
    (v('proteccion') * 0.9 +
      v('paciencia') * 0.6 +
      v('estrategia') * 0.5 +
      v('constancia') * 0.4 -
      v('impulsividad') * 0.9 -
      v('agresividad') * 0.25) /
      3;
  return clamp(Math.round(base), 0, 100);
}

// Recalcula y guarda en la memoria tendencias, personalidad y afinidad.
export function actualizarPersonalidad(memoria) {
  const { tendencias, conteo, eventosAnalizados, clasificados } = analizarPatrones(memoria);
  const personalidad = determinarPersonalidad(tendencias, conteo);
  const afinidad = calcularAfinidad(tendencias);
  memoria.tendencias = tendencias;
  memoria.personalidad = personalidad;
  memoria.afinidad = afinidad;
  return {
    tendencias,
    conteo,
    personalidad,
    afinidad,
    rasgos: rasgosPersonales(tendencias, conteo),
    eventosAnalizados,
    clasificados,
  };
}

// Cambios progresivos sugeridos para las dimensiones de obediencia.
// Solo se aplican cuando el patrón está consolidado (>= 3 eventos y >= 55).
export function cambiosObedienciaSugeridos(tendencias, conteo, minimo = MIN_EVENTOS_PATRON) {
  const cambios = {};
  const suma = (clave, delta) => {
    cambios[clave] = (cambios[clave] || 0) + delta;
  };
  const consolidado = (p) => (conteo[p] || 0) >= minimo && (tendencias[p] || 0) >= 55;
  if (consolidado('proteccion')) {
    suma('confianza', 1);
    suma('vinculo', 1);
  }
  if (consolidado('paciencia')) {
    suma('disciplina', 1);
    suma('confianza', 1);
  }
  if (consolidado('constancia')) suma('disciplina', 1);
  if (consolidado('estrategia')) {
    suma('confianza', 1);
    suma('disciplina', 1);
  }
  if (consolidado('impulsividad')) {
    suma('estres', 1);
    suma('confianza', -1);
  }
  if (consolidado('agresividad')) suma('independencia', 1);
  return cambios;
}

// Aprendizaje completo: actualiza memoria, calcula cambios y los aplica a las
// dimensiones de obediencia (sin mutar la memoria de dimensiones original).
export function aplicarAprendizaje(obediencia, memoria) {
  const analisis = actualizarPersonalidad(memoria);
  const cambios = cambiosObedienciaSugeridos(analisis.tendencias, analisis.conteo);
  const nuevaObediencia = aplicarCambiosObediencia(normalizarObediencia(obediencia), cambios);
  return { obediencia: nuevaObediencia, cambios, ...analisis };
}

// Pesos de estilo para modular el comportamiento autónomo en combate.
export function pesosEstilo(memoria) {
  const t = (memoria && memoria.tendencias) || {};
  const v = (k) => clamp(Number(t[k]) || 0, 0, 100) / 100;
  return {
    ataque: 0.8 + v('agresividad') * 0.8,
    guardia: 0.5 + v('proteccion') * 0.9,
    soporte: 0.5 + v('estrategia') * 0.8,
    estado: 0.5 + v('estrategia') * 0.8 + v('paciencia') * 0.2,
  };
}

// Elección ponderada de acción según estilo (para IA autónoma / sugerencias).
// acciones: [{ id, tipo: 'ataque'|'guardia'|'soporte'|'estado', disponible }]
export function elegirAccionEstilo(memoria, acciones, opciones = {}) {
  const { saludPct = 1, rng = Math.random } = opciones;
  const disponibles = (acciones || []).filter((a) => a && a.disponible !== false);
  if (disponibles.length === 0) return null;
  const pesos = pesosEstilo(memoria);
  const entradas = disponibles.map((a) => {
    let peso = pesos[a.tipo] != null ? pesos[a.tipo] : 0.5;
    if (a.tipo === 'guardia' && saludPct < 0.4) peso *= 2;
    if (a.tipo === 'soporte' && saludPct < 0.5) peso *= 1.5;
    return { valor: a.id, peso };
  });
  return elegirPonderado(rng, entradas);
}

// Resumen legible (no muta la memoria).
export function resumenMemoria(memoria) {
  const { tendencias, conteo } = analizarPatrones(memoria);
  return {
    totalEventos: (memoria && memoria.eventos ? memoria.eventos.length : 0) || 0,
    contadores: { ...((memoria && memoria.contadores) || {}) },
    tendencias,
    conteo,
    personalidad: determinarPersonalidad(tendencias, conteo),
    afinidad: calcularAfinidad(tendencias),
  };
}
