// PETXANTE — inventario, crafteo, drops y oro (motor, sin DOM).
// Reglas: consumibles, pociones y materiales son apilables (tope 999).
// Los identificadores desconocidos (incluidos los objetos retirados de
// versiones anteriores) se descartan al sanear. Todas las funciones mutan el
// inventario recibido y devuelven { ok, motivo, ... } para la interfaz.

import {
  CONSUMIBLES,
  POCIONES,
  MATERIALES,
  RECETAS,
  DROPS,
  RECOMPENSAS_JEFE,
  ORO_INICIAL,
  obtenerObjeto,
} from '../datos/objetos.js';

export const TOPE_APILAMIENTO = 999;

export function esConsumible(id) {
  return !!CONSUMIBLES[id];
}

export function esMaterial(id) {
  return !!MATERIALES[id];
}

export function esPocion(id) {
  return !!POCIONES[id];
}

export function tipoObjeto(id) {
  if (CONSUMIBLES[id]) return 'consumible';
  if (POCIONES[id]) return 'pocion';
  if (MATERIALES[id]) return 'material';
  return null;
}

// Inventario limpio y nuevo.
export function crearInventario(oro = ORO_INICIAL, objetos = {}) {
  const inv = { oro: Math.max(0, Math.floor(Number(oro) || 0)), objetos: {} };
  for (const [id, cantidad] of Object.entries(objetos || {})) {
    agregarObjeto(inv, id, cantidad);
  }
  return inv;
}

// Devuelve una copia saneada: solo ids conocidos y cantidades enteras > 0.
export function sanearInventario(inventario) {
  const salida = {
    oro: Math.max(0, Math.floor(Number(inventario && inventario.oro) || 0)),
    objetos: {},
  };
  const objetos = (inventario && inventario.objetos) || {};
  for (const [id, valor] of Object.entries(objetos)) {
    const n = Math.floor(Number(valor) || 0);
    if (n <= 0 || !obtenerObjeto(id)) continue;
    salida.objetos[id] = Math.min(TOPE_APILAMIENTO, n);
  }
  return salida;
}

export function cantidadObjeto(inventario, id) {
  return (inventario && inventario.objetos && inventario.objetos[id]) || 0;
}

export function tieneObjeto(inventario, id, cantidad = 1) {
  return cantidadObjeto(inventario, id) >= Math.max(1, Math.floor(cantidad));
}

// Añade un objeto apilable. Rechaza ids desconocidos.
export function agregarObjeto(inventario, id, cantidad = 1) {
  if (!inventario.objetos) inventario.objetos = {};
  if (!obtenerObjeto(id)) return { ok: false, motivo: 'desconocido', cantidad: 0 };
  const n = Math.max(1, Math.floor(Number(cantidad) || 1));
  inventario.objetos[id] = Math.min(TOPE_APILAMIENTO, (inventario.objetos[id] || 0) + n);
  return { ok: true, cantidad: inventario.objetos[id] };
}

// Quita un objeto. Si no hay suficiente, no toca nada.
export function quitarObjeto(inventario, id, cantidad = 1) {
  const n = Math.max(1, Math.floor(Number(cantidad) || 1));
  const actual = cantidadObjeto(inventario, id);
  if (actual < n) return { ok: false, motivo: 'insuficiente', cantidad: actual };
  const restante = actual - n;
  if (restante <= 0) delete inventario.objetos[id];
  else inventario.objetos[id] = restante;
  return { ok: true, cantidad: restante };
}

export function agregarOro(inventario, cantidad) {
  const n = Math.max(0, Math.floor(Number(cantidad) || 0));
  inventario.oro = Math.max(0, Math.floor(Number(inventario.oro) || 0)) + n;
  return inventario.oro;
}

export function quitarOro(inventario, cantidad) {
  const n = Math.max(0, Math.floor(Number(cantidad) || 0));
  const actual = Math.max(0, Math.floor(Number(inventario.oro) || 0));
  if (actual < n) return { ok: false, oro: actual };
  inventario.oro = actual - n;
  return { ok: true, oro: inventario.oro };
}

// ---------- Crafteo ----------

export function recetaPosible(inventario, recetaId) {
  const receta = RECETAS[recetaId];
  if (!receta) return { ok: false, motivo: 'receta_desconocida', faltan: [] };
  const faltan = [];
  for (const [material, necesario] of Object.entries(receta.materiales || {})) {
    const tengo = cantidadObjeto(inventario, material);
    if (tengo < necesario) faltan.push({ material, necesario, tengo });
  }
  const oro = Math.max(0, Math.floor(Number(inventario.oro) || 0));
  if (oro < (receta.oro || 0)) faltan.push({ material: 'oro', necesario: receta.oro, tengo: oro });
  return { ok: faltan.length === 0, motivo: faltan.length ? 'faltan_materiales' : null, faltan };
}

export function craftear(inventario, recetaId) {
  const comprobacion = recetaPosible(inventario, recetaId);
  if (!comprobacion.ok) return { ok: false, motivo: comprobacion.motivo, faltan: comprobacion.faltan };
  const receta = RECETAS[recetaId];
  for (const [material, necesario] of Object.entries(receta.materiales || {})) {
    quitarObjeto(inventario, material, necesario);
  }
  quitarOro(inventario, receta.oro || 0);
  agregarObjeto(inventario, receta.resultado, 1);
  return { ok: true, resultado: receta.resultado, mensaje: `Has fabricado ${obtenerObjeto(receta.resultado).nombre}.` };
}

// ---------- Tienda (precios de referencia) ----------

export function precioVenta(id) {
  const def = obtenerObjeto(id);
  if (!def) return 0;
  return Math.max(1, Math.floor((def.precio || 0) / 2));
}

export function comprarObjeto(inventario, id, cantidad = 1) {
  const def = obtenerObjeto(id);
  if (!def) return { ok: false, motivo: 'desconocido' };
  const n = Math.max(1, Math.floor(Number(cantidad) || 1));
  const coste = (def.precio || 0) * n;
  if ((inventario.oro || 0) < coste) return { ok: false, motivo: 'sin_oro', coste };
  quitarOro(inventario, coste);
  agregarObjeto(inventario, id, n);
  return { ok: true, coste, oro: inventario.oro };
}

export function venderObjeto(inventario, id, cantidad = 1) {
  const def = obtenerObjeto(id);
  if (!def) return { ok: false, motivo: 'desconocido' };
  const n = Math.max(1, Math.floor(Number(cantidad) || 1));
  if (!tieneObjeto(inventario, id, n)) return { ok: false, motivo: 'insuficiente' };
  quitarObjeto(inventario, id, n);
  const ganancia = precioVenta(id) * n;
  agregarOro(inventario, ganancia);
  return { ok: true, ganancia, oro: inventario.oro };
}

// ---------- Drops y recompensas ----------

// Aplica la tabla de drops de una especie. Devuelve la lista de objetos obtenidos.
export function aplicarDrops(inventario, especieId, rng = Math.random) {
  const obtenidos = [];
  for (const drop of DROPS[especieId] || []) {
    if (rng() >= drop.probabilidad) continue;
    const res = agregarObjeto(inventario, drop.objeto, 1);
    if (res.ok) obtenidos.push(drop.objeto);
  }
  return obtenidos;
}

// Recompensa del jefe: única la primera victoria, reducida después.
export function recompensaJefe(inventario, jefeId, esPrimera = true) {
  const tabla = RECOMPENSAS_JEFE[jefeId];
  if (!tabla) return { ok: false, motivo: 'sin_recompensa', oro: 0, objetos: [] };
  const premio = esPrimera ? tabla.primera : tabla.posterior;
  const oro = premio.oro || 0;
  agregarOro(inventario, oro);
  const objetos = [];
  for (const id of premio.objetos || []) {
    const res = agregarObjeto(inventario, id, 1);
    if (res.ok) objetos.push(id);
  }
  return { ok: true, oro, objetos, oroTotal: inventario.oro };
}

// ---------- Listado para la interfaz ----------

export function listarInventario(inventario) {
  const lista = [];
  for (const [id, cantidad] of Object.entries((inventario && inventario.objetos) || {})) {
    const def = obtenerObjeto(id);
    if (!def) continue;
    lista.push({
      id,
      nombre: def.nombre,
      tipo: tipoObjeto(id),
      cantidad,
      precio: def.precio || 0,
      venta: precioVenta(id),
      descripcion: def.descripcion || '',
      efectos: def.efectos || null,
      etapa: def.etapa || null,
      tipoCriatura: def.tipoCriatura || null,
    });
  }
  const orden = { consumible: 0, pocion: 1, material: 2 };
  lista.sort((a, b) => orden[a.tipo] - orden[b.tipo] || a.nombre.localeCompare(b.nombre, 'es'));
  return lista;
}
