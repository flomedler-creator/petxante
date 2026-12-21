// PETXANTE — aprendizaje de habilidades (motor, sin DOM).
// Reglas: cada criatura conoce como máximo 5 habilidades; al alcanzar ciertos
// niveles (normalmente cada 10) se le ofrece la siguiente habilidad de su
// catálogo (js/datos/aprendizaje.js). Puede aceptarla, rechazarla o —si ya
// tiene 5— sustituir una de las que conoce. Las habilidades aprendidas y las
// rechazadas se recuerdan para no volver a ofrecerlas.

import { ESPECIES } from '../datos/especies.js';
import { obtenerHabilidad } from '../datos/habilidades.js';
import { APRENDIZAJE_POR_ELEMENTO } from '../datos/aprendizaje.js';

export const MAX_HABILIDADES = 5;
const MAX_REGISTRO = 100;

// Habilidades de partida de una especie (copia).
export function habilidadesBase(especieId) {
  const especie = ESPECIES[especieId];
  return especie && Array.isArray(especie.habilidades) ? [...especie.habilidades] : [];
}

// Lista de habilidades válida para una criatura: ids conocidos, sin repetir y
// como máximo 5. Si no hay lista utilizable, devuelve las de su especie.
export function normalizarHabilidades(especieId, lista) {
  const base = habilidadesBase(especieId);
  if (!Array.isArray(lista)) return base;
  const salida = [];
  for (const id of lista) {
    if (typeof id !== 'string' || !obtenerHabilidad(id) || salida.includes(id)) continue;
    salida.push(id);
    if (salida.length >= MAX_HABILIDADES) break;
  }
  return salida.length ? salida : base;
}

// Lista auxiliar (aprendidas / rechazadas): ids válidos, sin repetir.
export function normalizarRegistro(lista) {
  const salida = [];
  for (const id of Array.isArray(lista) ? lista : []) {
    if (typeof id !== 'string' || !obtenerHabilidad(id) || salida.includes(id)) continue;
    salida.push(id);
    if (salida.length >= MAX_REGISTRO) break;
  }
  return salida;
}

// Catálogo de aprendizaje de una especie, ordenado por nivel. Usa
// `especie.aprendizaje` si existe; si no, el de su elemento principal.
export function aprendizajeDeEspecie(especieId) {
  const especie = ESPECIES[especieId];
  if (!especie) return [];
  const fuente = Array.isArray(especie.aprendizaje)
    ? especie.aprendizaje
    : APRENDIZAJE_POR_ELEMENTO[(especie.elementos && especie.elementos[0]) || 'normal'] || [];
  return fuente
    .filter((entrada) => entrada && typeof entrada.habilidad === 'string' && obtenerHabilidad(entrada.habilidad))
    .map((entrada) => ({
      nivel: Math.max(1, Math.floor(Number(entrada.nivel) || 1)),
      habilidad: entrada.habilidad,
    }))
    .sort((a, b) => a.nivel - b.nivel);
}

// Siguiente habilidad que la criatura puede aprender, o null si no hay
// ninguna pendiente. `criatura` necesita { especie, nivel, habilidades,
// habilidadesAprendidas, habilidadesRechazadas }.
export function ofertaHabilidad(criatura) {
  if (!criatura) return null;
  const nivel = Math.max(1, Math.floor(Number(criatura.nivel) || 1));
  const vistas = new Set([
    ...(criatura.habilidades || []),
    ...(criatura.habilidadesAprendidas || []),
    ...(criatura.habilidadesRechazadas || []),
  ]);
  for (const entrada of aprendizajeDeEspecie(criatura.especie)) {
    if (entrada.nivel > nivel) break;
    if (vistas.has(entrada.habilidad)) continue;
    const def = obtenerHabilidad(entrada.habilidad);
    if (!def) continue;
    return { nivel: entrada.nivel, habilidad: entrada.habilidad, def };
  }
  return null;
}

// Aprende una habilidad. Si la criatura ya tiene 5, hay que indicar
// `reemplazarId` (una de sus habilidades actuales).
export function aprenderHabilidad(criatura, habilidadId, reemplazarId = null) {
  if (!criatura || typeof criatura !== 'object') return { ok: false, motivo: 'criatura_invalida' };
  const def = obtenerHabilidad(habilidadId);
  if (!def) return { ok: false, motivo: 'desconocida' };

  criatura.habilidades = normalizarHabilidades(criatura.especie, criatura.habilidades);
  criatura.habilidadesAprendidas = normalizarRegistro(criatura.habilidadesAprendidas);
  criatura.habilidadesRechazadas = normalizarRegistro(criatura.habilidadesRechazadas);

  if (criatura.habilidades.includes(habilidadId)) {
    return { ok: false, motivo: 'ya_conocida', habilidades: [...criatura.habilidades] };
  }

  let reemplazada = null;
  if (criatura.habilidades.length >= MAX_HABILIDADES) {
    if (!reemplazarId) {
      return { ok: false, motivo: 'completo', maximo: MAX_HABILIDADES, habilidades: [...criatura.habilidades] };
    }
    const indice = criatura.habilidades.indexOf(reemplazarId);
    if (indice < 0) {
      return { ok: false, motivo: 'reemplazo_invalido', habilidades: [...criatura.habilidades] };
    }
    reemplazada = criatura.habilidades[indice];
    criatura.habilidades[indice] = habilidadId;
  } else {
    criatura.habilidades.push(habilidadId);
  }

  if (!criatura.habilidadesAprendidas.includes(habilidadId)) criatura.habilidadesAprendidas.push(habilidadId);
  criatura.habilidadesRechazadas = criatura.habilidadesRechazadas.filter((id) => id !== habilidadId);
  return {
    ok: true,
    motivo: null,
    habilidad: habilidadId,
    reemplazada,
    habilidades: [...criatura.habilidades],
  };
}

// Rechaza la oferta actual: no se vuelve a ofrecer esa habilidad.
export function rechazarHabilidad(criatura, habilidadId) {
  if (!criatura || typeof criatura !== 'object') return { ok: false, motivo: 'criatura_invalida' };
  if (!obtenerHabilidad(habilidadId)) return { ok: false, motivo: 'desconocida' };
  criatura.habilidadesAprendidas = normalizarRegistro(criatura.habilidadesAprendidas);
  criatura.habilidadesRechazadas = normalizarRegistro(criatura.habilidadesRechazadas);
  if (!criatura.habilidadesRechazadas.includes(habilidadId)) criatura.habilidadesRechazadas.push(habilidadId);
  return { ok: true, motivo: null, habilidad: habilidadId };
}
