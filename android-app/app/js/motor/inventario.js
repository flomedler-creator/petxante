// PETXANTE — inventario, equipo, crafteo, drops y oro (motor, sin DOM).
// Reglas: 6 espacios de equipo, un objeto por espacio, equipo no apilable
// (evita duplicados), consumibles y materiales apilables (tope 999).
// Todas las funciones mutan el inventario/equipo recibidos y devuelven
// un resultado { ok, motivo, ... } para que la interfaz pueda informar.

import {
  EQUIPO,
  CONSUMIBLES,
  POCIONES,
  MATERIALES,
  RECETAS,
  DROPS,
  RECOMPENSAS_JEFE,
  ORO_INICIAL,
  ESPACIOS_EQUIPO,
  obtenerObjeto,
} from '../datos/objetos.js';

export const TOPE_APILAMIENTO = 999;

export function esEquipo(id) {
  return !!EQUIPO[id];
}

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
  if (EQUIPO[id]) return 'equipo';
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

// Devuelve una copia saneada: solo ids conocidos, cantidades enteras > 0,
// equipo como máximo 1 unidad por id (sin duplicados).
export function sanearInventario(inventario) {
  const salida = {
    oro: Math.max(0, Math.floor(Number(inventario && inventario.oro) || 0)),
    objetos: {},
  };
  const objetos = (inventario && inventario.objetos) || {};
  for (const [id, valor] of Object.entries(objetos)) {
    const n = Math.floor(Number(valor) || 0);
    if (n <= 0 || !obtenerObjeto(id)) continue;
    salida.objetos[id] = EQUIPO[id] ? 1 : Math.min(TOPE_APILAMIENTO, n);
  }
  return salida;
}

export function cantidadObjeto(inventario, id) {
  return (inventario && inventario.objetos && inventario.objetos[id]) || 0;
}

export function tieneObjeto(inventario, id, cantidad = 1) {
  return cantidadObjeto(inventario, id) >= Math.max(1, Math.floor(cantidad));
}

// Añade un objeto. El equipamiento es único: si ya existe, no se duplica.
export function agregarObjeto(inventario, id, cantidad = 1) {
  if (!inventario.objetos) inventario.objetos = {};
  if (!obtenerObjeto(id)) return { ok: false, motivo: 'desconocido', cantidad: 0 };
  const n = Math.max(1, Math.floor(Number(cantidad) || 1));
  if (EQUIPO[id]) {
    if ((inventario.objetos[id] || 0) >= 1) return { ok: false, motivo: 'equipo_unico', cantidad: 1 };
    inventario.objetos[id] = 1;
    return { ok: true, cantidad: 1 };
  }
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

// ---------- Equipo (6 espacios) ----------

export function equipoVacio() {
  const equipo = {};
  for (const espacio of ESPACIOS_EQUIPO) equipo[espacio] = null;
  return equipo;
}

// Equipo saneado: solo espacios válidos, solo objetos equipables en su espacio
// y sin el mismo objeto repetido en dos espacios. Devuelve { equipo, descartados }.
export function sanearEquipo(equipo) {
  const salida = equipoVacio();
  const descartados = [];
  const usados = new Set();
  for (const espacio of ESPACIOS_EQUIPO) {
    const id = equipo && equipo[espacio];
    if (!id) continue;
    const def = EQUIPO[id];
    if (!def || def.espacio !== espacio || usados.has(id)) {
      descartados.push({ espacio, id });
      continue;
    }
    salida[espacio] = id;
    usados.add(id);
  }
  return { equipo: salida, descartados };
}

// Equipa un objeto del inventario en su espacio. Si el espacio estaba ocupado,
// el objeto anterior vuelve al inventario. Rechaza duplicados.
export function equipar(inventario, equipo, objetoId) {
  const def = EQUIPO[objetoId];
  if (!def) return { ok: false, motivo: 'no_equipable', mensaje: 'Ese objeto no se puede equipar.' };
  if (Object.values(equipo || {}).includes(objetoId)) {
    return { ok: false, motivo: 'ya_equipado', mensaje: 'Ese objeto ya está equipado.' };
  }
  if (!tieneObjeto(inventario, objetoId, 1)) {
    return { ok: false, motivo: 'no_en_inventario', mensaje: 'No tienes ese objeto en la mochila.' };
  }
  quitarObjeto(inventario, objetoId, 1);
  const desplazado = equipo[def.espacio] || null;
  if (desplazado) agregarObjeto(inventario, desplazado, 1);
  equipo[def.espacio] = objetoId;
  return { ok: true, espacio: def.espacio, desplazado, mensaje: `${def.nombre} equipado.` };
}

export function desequipar(inventario, equipo, espacio) {
  const id = equipo && equipo[espacio];
  if (!id) return { ok: false, motivo: 'vacio', mensaje: 'Ese espacio está vacío.' };
  equipo[espacio] = null;
  agregarObjeto(inventario, id, 1);
  return { ok: true, objeto: id, mensaje: `${EQUIPO[id] ? EQUIPO[id].nombre : id} guardado en la mochila.` };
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
  if (EQUIPO[receta.resultado] && cantidadObjeto(inventario, receta.resultado) >= 1) {
    return { ok: false, motivo: 'equipo_unico', faltan };
  }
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
  if (EQUIPO[id] && cantidadObjeto(inventario, id) >= 1) return { ok: false, motivo: 'equipo_unico' };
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
      espacio: def.espacio || null,
      precio: def.precio || 0,
      venta: precioVenta(id),
      descripcion: def.descripcion || '',
      bonos: def.bonos || null,
      efectos: def.efectos || null,
      etapa: def.etapa || null,
      tipoCriatura: def.tipoCriatura || null,
    });
  }
  const orden = { equipo: 0, consumible: 1, pocion: 2, material: 3 };
  lista.sort((a, b) => orden[a.tipo] - orden[b.tipo] || a.nombre.localeCompare(b.nombre, 'es'));
  return lista;
}
