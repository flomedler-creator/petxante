// PETXANTE — ritmo vital de Nimbu (motor, sin DOM, importable desde Node).
// Memoria horaria conductual: Nimbu recuerda a qué hora suele despertarse su
// jugador, a qué hora entrena con él y a qué hora descansa. Con al menos
// MIN_MUESTRAS registros por hábito:
//   · en su hora habitual de entrenamiento (y despertar) está más fuerte;
//   · en su hora habitual de descanso está más débil.
// El multiplicador se aplica a fuerza y agilidad (daño e iniciativa) y a la XP
// que otorga el entrenamiento físico; nunca cambia la salud máxima.

import { clamp, redondear } from '../nucleo/util.js';

export const MIN_MUESTRAS = 3;
export const RADIO_HORAS = 1; // ventana ±1 h alrededor de la hora habitual
export const BONO_ENTRENAMIENTO = 1.1;
export const BONO_DESPERTAR = 1.05;
export const PENALIZACION_SUENO = 0.85;
export const MULTIPLICADOR_MINIMO = 0.7;
export const MULTIPLICADOR_MAXIMO = 1.25;

const HORAS = 24;

function historialVacio() {
  return Array.from({ length: HORAS }, () => 0);
}

function sanearHistorial(lista) {
  const salida = historialVacio();
  if (!Array.isArray(lista)) return salida;
  for (let h = 0; h < HORAS; h++) {
    salida[h] = Math.max(0, Math.floor(Number(lista[h]) || 0));
  }
  return salida;
}

// Estado inicial: sin hábitos aprendidos todavía.
export function crearRitmoInicial() {
  return {
    version: 1,
    horasActivas: historialVacio(),
    horasEntrenamiento: historialVacio(),
    horasDespertar: historialVacio(),
    horasSueno: historialVacio(),
    ultimoDespertar: null,
    ultimoEntrenamiento: null,
    ultimoSueno: null,
  };
}

// Sanea un ritmo cargado de partida (o crea uno nuevo).
export function normalizarRitmo(ritmo) {
  const base = crearRitmoInicial();
  if (!ritmo || typeof ritmo !== 'object') return base;
  base.horasActivas = sanearHistorial(ritmo.horasActivas);
  base.horasEntrenamiento = sanearHistorial(ritmo.horasEntrenamiento);
  base.horasDespertar = sanearHistorial(ritmo.horasDespertar);
  base.horasSueno = sanearHistorial(ritmo.horasSueno);
  for (const clave of ['ultimoDespertar', 'ultimoEntrenamiento', 'ultimoSueno']) {
    base[clave] = typeof ritmo[clave] === 'string' ? ritmo[clave] : null;
  }
  return base;
}

// Hora local (0..23) de una fecha o marca de tiempo. Acepta Date o ISO/epoch.
// Sin argumento usa la hora actual del dispositivo.
export function horaLocal(fecha = new Date()) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const horas = d.getHours();
  return Number.isFinite(horas) ? horas : 0;
}

export function isoDe(fecha = new Date()) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  return Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString();
}

// Distancia circular entre dos horas del día (0..12).
export function distanciaHoras(a, b) {
  const d = Math.abs((Number(a) || 0) - (Number(b) || 0)) % HORAS;
  return Math.min(d, HORAS - d);
}

// Formato español "07:00".
export function formatearHora(hora) {
  const h = Math.max(0, Math.min(23, Math.floor(Number(hora) || 0)));
  return `${String(h).padStart(2, '0')}:00`;
}

function sumar(historial, hora) {
  historial[hora] = (historial[hora] || 0) + 1;
  return historial[hora];
}

// Cualquier uso del juego con GPS: Nimbu nota que su jugador está despierto.
export function registrarActividad(ritmo, fecha = new Date()) {
  const r = normalizarRitmo(ritmo);
  sumar(r.horasActivas, horaLocal(fecha));
  return r;
}

// Sesión de ejercicio registrada: entrena a esa hora y está despierto.
export function registrarEntrenamiento(ritmo, fecha = new Date()) {
  const r = normalizarRitmo(ritmo);
  const h = horaLocal(fecha);
  sumar(r.horasActivas, h);
  sumar(r.horasEntrenamiento, h);
  r.ultimoEntrenamiento = isoDe(fecha);
  return r;
}

// El jugador marca que se ha despertado: Nimbu aprende su hora de despertar.
export function registrarDespertar(ritmo, fecha = new Date()) {
  const r = normalizarRitmo(ritmo);
  const h = horaLocal(fecha);
  sumar(r.horasActivas, h);
  sumar(r.horasDespertar, h);
  r.ultimoDespertar = isoDe(fecha);
  return r;
}

// El jugador se va a dormir: Nimbu aprende su hora de descanso.
export function registrarDescanso(ritmo, fecha = new Date()) {
  const r = normalizarRitmo(ritmo);
  const h = horaLocal(fecha);
  sumar(r.horasSueno, h);
  r.ultimoSueno = isoDe(fecha);
  return r;
}

// Hora con más registros; null si aún no hay MIN_MUESTRAS muestras.
export function horaHabitual(historial, minimo = MIN_MUESTRAS) {
  if (!Array.isArray(historial) || historial.length < HORAS) return null;
  let mejor = -1;
  let total = 0;
  for (let h = 0; h < HORAS; h++) {
    const n = Math.max(0, Number(historial[h]) || 0);
    total += n;
    if (n > 0 && (mejor < 0 || n > historial[mejor])) mejor = h;
  }
  if (total < minimo || mejor < 0) return null;
  return { hora: mejor, muestras: historial[mejor], total };
}

// Resumen legible del ritmo aprendido (lo usa la ficha de Nimbu).
export function resumenRitmo(ritmo) {
  const r = normalizarRitmo(ritmo);
  const despertar = horaHabitual(r.horasDespertar);
  const entrenamiento = horaHabitual(r.horasEntrenamiento);
  const sueno = horaHabitual(r.horasSueno);
  return {
    despertar,
    entrenamiento,
    sueno,
    horasActivas: r.horasActivas.slice(),
    horasEntrenamiento: r.horasEntrenamiento.slice(),
    horasDespertar: r.horasDespertar.slice(),
    horasSueno: r.horasSueno.slice(),
    ultimoDespertar: r.ultimoDespertar,
    ultimoEntrenamiento: r.ultimoEntrenamiento,
    ultimoSueno: r.ultimoSueno,
    aprendiendo: !despertar && !entrenamiento && !sueno,
  };
}

// Multiplicador de Nimbu según la hora actual y los hábitos aprendidos.
// Devuelve { hora, multiplicador, estado, factores, texto }.
export function bonoPorHora(ritmo, fecha = new Date()) {
  const r = normalizarRitmo(ritmo);
  const hora = horaLocal(fecha);
  const factores = [];
  let multiplicador = 1;

  const despertar = horaHabitual(r.horasDespertar);
  if (despertar && distanciaHoras(hora, despertar.hora) <= RADIO_HORAS) {
    multiplicador *= BONO_DESPERTAR;
    factores.push({
      tipo: 'despertar',
      hora: despertar.hora,
      factor: BONO_DESPERTAR,
      texto: `Es su hora habitual de despertar (${formatearHora(despertar.hora)}): +5 % de fuerza.`,
    });
  }

  const entrenamiento = horaHabitual(r.horasEntrenamiento);
  if (entrenamiento && distanciaHoras(hora, entrenamiento.hora) <= RADIO_HORAS) {
    multiplicador *= BONO_ENTRENAMIENTO;
    factores.push({
      tipo: 'entrenamiento',
      hora: entrenamiento.hora,
      factor: BONO_ENTRENAMIENTO,
      texto: `¡Es su hora habitual de entrenar (${formatearHora(entrenamiento.hora)}): está más fuerte!`,
    });
  }

  const sueno = horaHabitual(r.horasSueno);
  if (sueno && distanciaHoras(hora, sueno.hora) <= RADIO_HORAS) {
    multiplicador *= PENALIZACION_SUENO;
    factores.push({
      tipo: 'sueno',
      hora: sueno.hora,
      factor: PENALIZACION_SUENO,
      texto: `A esta hora suele descansar (${formatearHora(sueno.hora)}): está más débil.`,
    });
  }

  multiplicador = clamp(redondear(multiplicador, 2), MULTIPLICADOR_MINIMO, MULTIPLICADOR_MAXIMO);
  let estado = 'normal';
  if (multiplicador > 1) estado = 'fuerte';
  else if (multiplicador < 1) estado = 'debil';

  let texto;
  if (!factores.length) {
    const hayDatos = despertar || entrenamiento || sueno;
    texto = hayDatos
      ? `A las ${formatearHora(hora)} Nimbu está en su ritmo normal (×1,00).`
      : 'Aún está aprendiendo tu horario: entrena y descansa con Nimbu a horas estables.';
  } else {
    texto = factores.map((f) => f.texto).join(' ');
  }

  return { hora, multiplicador, estado, factores, texto };
}
