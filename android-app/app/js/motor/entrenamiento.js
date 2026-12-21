// PETXANTE — entrenamiento físico de Nimbu (motor, sin DOM, Node-ready).
// Convierte el movimiento real (caminar/correr) en XP para la criatura.
// Reglas:
//   · Cada sesión de caminata empieza suave: 1 XP cada METROS_POR_XP metros
//     (50 m → 20 XP/km).
//   · El esfuerzo se acumula dentro de la misma sesión: el multiplicador
//     crece en lineal de ×1 a ×30 a lo largo de SESION_KM_PARA_MAXIMO km
//     (10 km). Los primeros metros dan poco y los últimos km mucho más: la
//     última km rinde ~570 XP/km frente a los 20 XP/km iniciales. En total,
//     10 km en una sesión ≈ 3.100 XP (el nivel 10 acumula 3.040 XP), así que
//     la primera evolución se alcanza caminando y las siguientes cuestan más.
//   · Corriendo (≥ 2,2 m/s): las mismas distancias dan un 50 % más de XP.
//   · La sesión se reinicia al cambiar de día o tras SESION_PAUSA_MAXIMA_S
//     (30 min) sin movimiento válido: el multiplicador vuelve a ×1.
//   · Un multiplicador de ritmo (si Nimbu está en su hora fuerte) escala la XP.
//   · Se descartan saltos imposibles (> 12 m/s), fijaciones imprecisas
//     (> 80 m) y pausas largas para no regalar XP por ruido del GPS.

import { clamp, redondear, distanciaMetros, fechaLocalIso } from '../nucleo/util.js';

export const METROS_POR_XP = 50; // al inicio de la sesión (×1): 1 XP cada 50 m
export const FACTOR_CORRER = 1.5;
export const VELOCIDAD_CORRER_M_S = 2.2; // ~8 km/h
export const VELOCIDAD_MAXIMA_M_S = 12; // por encima: salto o vehículo
export const PRECISION_MAXIMA_M = 80;
export const DISTANCIA_MINIMA_M = 2.5; // filtro anti-jitter
export const PAUSA_MAXIMA_S = 90; // hueco mayor: se reinicia la referencia GPS
export const MULTIPLICADOR_MINIMO = 0.5;
export const MULTIPLICADOR_MAXIMO = 1.5;

// Curva de sesión: ×1 al empezar y ×30 a los 10 km acumulados en la sesión.
export const SESION_MULTIPLICADOR_MAXIMO = 30;
export const SESION_KM_PARA_MAXIMO = 10;
export const SESION_METROS_PARA_MAXIMO = SESION_KM_PARA_MAXIMO * 1000;
// Sin movimiento válido durante 30 minutos se da la sesión por terminada.
export const SESION_PAUSA_MAXIMA_S = 30 * 60;

export function crearActividadInicial(fechaHoy = fechaLocalIso()) {
  return {
    version: 1,
    fecha: fechaHoy,
    hoy: { caminados: 0, corridos: 0, xp: 0 },
    total: { caminados: 0, corridos: 0, xp: 0 },
    puntos: 0, // fracción de XP pendiente (0..1)
    ultimo: null, // última lectura GPS válida { lat, lng, t }
    sesion: null, // sesión de caminata activa { fecha, metros, inicioT, ultimoMovimientoT }
  };
}

function metros(valor) {
  return Math.max(0, Math.round((Number(valor) || 0) * 10) / 10);
}

// Multiplicador de esfuerzo según los metros ya acumulados en la sesión:
// 1 al inicio, lineal hasta SESION_MULTIPLICADOR_MAXIMO a los 10 km.
export function multiplicadorSesion(metrosSesion = 0) {
  const m = Math.max(0, Number(metrosSesion) || 0);
  const fraccion = clamp(m / SESION_METROS_PARA_MAXIMO, 0, 1);
  return 1 + (SESION_MULTIPLICADOR_MAXIMO - 1) * fraccion;
}

// XP base por metro con el multiplicador de sesión y de ritmo indicados
// (sin el factor de correr, que se aplica en procesarPaso).
export function xpPorMetro(metrosSesion = 0, multiplicadorRitmo = 1) {
  const ritmo = clamp(Number(multiplicadorRitmo) || 1, MULTIPLICADOR_MINIMO, MULTIPLICADOR_MAXIMO);
  return (multiplicadorSesion(metrosSesion) * ritmo) / METROS_POR_XP;
}

// Sesión saneada: solo vale si es de hoy y tiene metros y tiempos finitos.
function normalizarSesion(sesion, fechaHoy) {
  if (!sesion || typeof sesion !== 'object') return null;
  if (typeof sesion.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(sesion.fecha)) return null;
  if (sesion.fecha !== fechaHoy) return null;
  const m = Number(sesion.metros);
  const inicioT = Number(sesion.inicioT);
  const ultimoMovimientoT = Number(sesion.ultimoMovimientoT);
  if (!Number.isFinite(m) || !Number.isFinite(inicioT) || !Number.isFinite(ultimoMovimientoT)) return null;
  return {
    fecha: sesion.fecha,
    metros: metros(m),
    inicioT,
    ultimoMovimientoT,
  };
}

// Sanea la actividad cargada y reinicia los contadores del día si cambió la fecha.
export function normalizarActividad(actividad, fechaHoy = fechaLocalIso()) {
  const base = crearActividadInicial(fechaHoy);
  if (!actividad || typeof actividad !== 'object') return base;
  const hoy = actividad.hoy || {};
  const total = actividad.total || {};
  base.fecha = typeof actividad.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(actividad.fecha) ? actividad.fecha : fechaHoy;
  base.total = {
    caminados: metros(total.caminados),
    corridos: metros(total.corridos),
    xp: Math.max(0, Math.floor(Number(total.xp) || 0)),
  };
  if (base.fecha === fechaHoy) {
    base.hoy = {
      caminados: metros(hoy.caminados),
      corridos: metros(hoy.corridos),
      xp: Math.max(0, Math.floor(Number(hoy.xp) || 0)),
    };
  } else {
    base.fecha = fechaHoy;
  }
  const puntos = Number(actividad.puntos);
  base.puntos = Number.isFinite(puntos) ? clamp(puntos, 0, 0.9999) : 0;
  const u = actividad.ultimo;
  if (u && typeof u === 'object') {
    const lat = Number(u.lat);
    const lng = Number(u.lng);
    const t = Number(u.t);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(t)) {
      base.ultimo = { lat, lng, t };
    }
  }
  base.sesion = normalizarSesion(actividad.sesion, fechaHoy);
  return base;
}

// Procesa una lectura GPS. Devuelve un resultado con ok=false y motivo cuando
// la lectura no cuenta (primera, ruido, salto, imprecisa, pausa, tiempo).
// actividad: objeto de actividad (se normaliza y se devuelve en resultado.actividad).
// lectura: { lat, lng, precisionM, t } con t en milisegundos (Date.now()).
// opciones: { fechaHoy, multiplicadorRitmo }
export function procesarPaso(actividad, lectura, opciones = {}) {
  const fechaHoy = opciones.fechaHoy || fechaLocalIso();
  const act = normalizarActividad(actividad, fechaHoy);
  const fallo = (motivo, extra = {}) => ({ ok: false, motivo, actividad: act, ...extra });

  const lat = Number(lectura && lectura.lat);
  const lng = Number(lectura && lectura.lng);
  const t = Number(lectura && lectura.t);
  const precision = Number(lectura && lectura.precisionM);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(t)) return fallo('invalida');
  if (Number.isFinite(precision) && precision > PRECISION_MAXIMA_M) return fallo('imprecisa', { precisionM: precision });

  const actual = { lat, lng, t };
  if (!act.ultimo) {
    act.ultimo = actual;
    return fallo('primera');
  }

  const dtS = (t - act.ultimo.t) / 1000;
  if (dtS <= 0) return fallo('tiempo');
  if (dtS > PAUSA_MAXIMA_S) {
    act.ultimo = actual;
    return fallo('pausa');
  }

  const distancia = distanciaMetros(act.ultimo.lat, act.ultimo.lng, lat, lng);
  if (distancia < DISTANCIA_MINIMA_M) {
    if (dtS > 45) act.ultimo = actual;
    return fallo('ruido');
  }

  const velocidad = distancia / dtS;
  if (velocidad > VELOCIDAD_MAXIMA_M_S) {
    act.ultimo = actual;
    return fallo('salto', { velocidadM_S: redondear(velocidad, 1) });
  }

  act.ultimo = actual;
  const modo = velocidad >= VELOCIDAD_CORRER_M_S ? 'correr' : 'caminar';
  const mult = clamp(Number(opciones.multiplicadorRitmo) || 1, MULTIPLICADOR_MINIMO, MULTIPLICADOR_MAXIMO);
  const primerMovimientoDelDia = act.hoy.caminados === 0 && act.hoy.corridos === 0;

  // Sesión de entrenamiento: el multiplicador del tramo actual usa los metros
  // ya acumulados en la sesión. Si la sesión anterior lleva más de 30 min sin
  // movimiento válido (o es de otro día, algo que ya descarta la
  // normalización), se empieza de cero con ×1.
  const sesionPrevia = act.sesion;
  const sesionReiniciada = !!sesionPrevia && t - sesionPrevia.ultimoMovimientoT > SESION_PAUSA_MAXIMA_S * 1000;
  const sesion =
    sesionPrevia && !sesionReiniciada
      ? { ...sesionPrevia }
      : { fecha: fechaHoy, metros: 0, inicioT: t, ultimoMovimientoT: t };
  const multSesion = multiplicadorSesion(sesion.metros);

  act.puntos +=
    (distancia / METROS_POR_XP) * multSesion * (modo === 'correr' ? FACTOR_CORRER : 1) * mult;
  const xpGanada = Math.floor(act.puntos + 1e-9);
  act.puntos = Math.max(0, act.puntos - xpGanada);

  sesion.metros = metros(sesion.metros + distancia);
  sesion.ultimoMovimientoT = t;
  act.sesion = sesion;

  if (modo === 'correr') {
    act.hoy.corridos = metros(act.hoy.corridos + distancia);
    act.total.corridos = metros(act.total.corridos + distancia);
  } else {
    act.hoy.caminados = metros(act.hoy.caminados + distancia);
    act.total.caminados = metros(act.total.caminados + distancia);
  }
  act.hoy.xp += xpGanada;
  act.total.xp += xpGanada;

  return {
    ok: true,
    motivo: null,
    actividad: act,
    modo,
    distanciaM: redondear(distancia, 1),
    velocidadM_S: redondear(velocidad, 2),
    multiplicadorRitmo: redondear(mult, 2),
    multiplicadorSesion: redondear(multSesion, 2),
    metrosSesion: sesion.metros,
    sesionReiniciada,
    xpGanada,
    primerMovimientoDelDia,
    metrosHoy: metros(act.hoy.caminados + act.hoy.corridos),
    xpHoy: act.hoy.xp,
    xpTotal: act.total.xp,
  };
}

// Resumen para la ficha: metros y XP de hoy y totales, y estado de la sesión.
export function resumenEntrenamiento(actividad, fechaHoy = fechaLocalIso()) {
  const act = normalizarActividad(actividad, fechaHoy);
  const sesionMetros = act.sesion ? act.sesion.metros : 0;
  const mult = multiplicadorSesion(sesionMetros);
  return {
    fecha: act.fecha,
    hoy: {
      caminados: act.hoy.caminados,
      corridos: act.hoy.corridos,
      metros: metros(act.hoy.caminados + act.hoy.corridos),
      xp: act.hoy.xp,
    },
    total: {
      caminados: act.total.caminados,
      corridos: act.total.corridos,
      metros: metros(act.total.caminados + act.total.corridos),
      xp: act.total.xp,
    },
    sesion: {
      activa: !!act.sesion,
      metros: sesionMetros,
      km: Math.round((sesionMetros / 1000) * 100) / 100,
      multiplicador: Math.round(mult * 100) / 100,
      multiplicadorMaximo: SESION_MULTIPLICADOR_MAXIMO,
      kmParaMaximo: SESION_KM_PARA_MAXIMO,
      xpPorKm: Math.round(xpPorMetro(sesionMetros) * 1000),
    },
  };
}
