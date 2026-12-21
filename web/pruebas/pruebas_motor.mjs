// PETXANTE — pruebas del motor (Node, sin navegador).
// Ejecutar con: npm test   (node pruebas/pruebas_motor.mjs)
// Cubre: progresión (puntos libres, clases y seis estadísticas), velocidad y
// esquiva, estados, combate físico/especial con Resistencia, inventario y
// crafteo, guardado v4 con localStorage simulado, obediencia, Ignis, IA de
// Brumel, encuentros deterministas, vista de subida de nivel y saneado.

import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

import {
  VERSION,
  NIVEL_MAXIMO,
  VILAMARXANT,
  RADIO_ENCUENTROS_M,
  NUM_ENCUENTROS,
  DISTANCIA_INTERACCION_M,
  CLAVE_GUARDADO,
  CLAVE_RESPALDO,
  NOMBRE_VERSION,
  PUNTOS_LIBRES_POR_NIVEL,
  VALOR_PUNTO,
  COEF_MITIGACION,
  REGEN_ENERGIA_PCT,
  ENERGIA_GOLPE_BASICO,
  ENERGIA_ESQUIVA,
  PROB_ESQUIVA_MAX,
  xpParaSiguienteNivel,
  xpAcumuladaHasta,
  formatearNumero,
} from '../js/nucleo/constantes.js';
import { crearRng, distanciaMetros } from '../js/nucleo/util.js';
import {
  ESQUEMA_PARTIDA,
  crearPartidaInicial,
  sanearPartida,
  atributosNimbu,
  crearNido,
  normalizarNido,
} from '../js/nucleo/estado.js';
import {
  cargar,
  cargarOCrear,
  guardar,
  migrar,
  exportarPartida,
  importarPartida,
  borrarPartida,
  resumenAlmacen,
} from '../js/nucleo/guardado.js';

import {
  ESPECIES,
  ENCUENTROS_PRUEBA,
  FRECUENCIAS,
  MORFOLOGIAS,
  factorFrecuencia,
  etiquetaFrecuencia,
  obtenerEspecie,
} from '../js/datos/especies.js';
import { CLASES, ORDEN_CLASES, ETIQUETAS_CRECIMIENTO, obtenerClase } from '../js/datos/clases.js';
import { ELEMENTOS, ESTADOS, HABILIDADES, obtenerHabilidad } from '../js/datos/habilidades.js';
import { CONSUMIBLES, DROPS, RECOMPENSAS_JEFE, PRECIO_CURACION, RECETAS, MATERIALES, POCIONES, obtenerObjeto } from '../js/datos/objetos.js';
import { EVOLUCIONES, obtenerEvolucion, obtenerEvolucionPorId } from '../js/datos/evolucion.js';
import { RUTA_VIDEO_EVOLUCION, rutaVideoEvolucion } from '../js/interfaz/evolucion_video.js';
import { APRENDIZAJE_POR_ELEMENTO, CADA_NIVELES_APRENDIZAJE } from '../js/datos/aprendizaje.js';

import {
  NOMBRES_ATRIBUTOS,
  atributosBase,
  aplicarPuntosLibres,
  normalizarPuntosAsignados,
  puntosAsignadosVacios,
  calcularAtributosEfectivos,
  poderBaseAtaque,
} from '../js/motor/atributos.js';
import {
  agilidadEfectiva,
  calcularVelocidad,
  calcularIniciativa,
  ordenarPorIniciativa,
  probabilidadEsquiva,
} from '../js/motor/velocidad.js';
import {
  obedienciaInicial,
  normalizarObediencia,
  obedienciaEfectiva,
  probabilidadObedecer,
  evaluarOrden,
  aplicarCambiosObediencia,
} from '../js/motor/obediencia.js';
import {
  tramoDeNivel,
  resumenSubidaNivel,
  otorgarXp,
  xpRestante,
  porcentajeNivel,
  xpPorEnemigo,
  oroPorEnemigo,
} from '../js/motor/progresion.js';
import * as adminMotor from '../js/motor/admin.js';
import {
  crearRitmoInicial,
  registrarDespertar,
  registrarEntrenamiento,
  registrarDescanso,
  bonoPorHora,
  resumenRitmo,
} from '../js/motor/ritmo.js';
import {
  crearActividadInicial,
  procesarPaso,
  resumenEntrenamiento,
  METROS_POR_XP,
} from '../js/motor/entrenamiento.js';
import {
  crearCombatiente,
  crearCombate,
  faseJefe,
  calcularDanio,
  calcularDanioDetalle,
  pronosticoHabilidad,
  ejecutarTurno,
  simularCombate,
  accionesDisponibles,
  decisionIA,
  esDanioEspecial,
  precisionEfectiva,
} from '../js/motor/combate.js';
import {
  crearInventario,
  agregarObjeto,
  quitarObjeto,
  cantidadObjeto,
  tipoObjeto,
  listarInventario,
  sanearInventario,
  craftear,
  recetaPosible,
  comprarObjeto,
  venderObjeto,
  aplicarDrops,
  recompensaJefe,
} from '../js/motor/inventario.js';
import {
  MAX_HABILIDADES,
  habilidadesBase,
  normalizarHabilidades,
  aprendizajeDeEspecie,
  ofertaHabilidad,
  aprenderHabilidad,
  rechazarHabilidad,
} from '../js/motor/habilidades.js';
import { requisitosEvolucion, puedeEvolucionar, evolucionar } from '../js/motor/evolucion.js';
import {
  LIENZO_ANIMACION,
  VISTAS_ANIMACION,
  obtenerAnimacion,
  duracionAnimacion,
  cuadroEnTiempo,
  animacionTrasTerminar,
  posicionCuadro,
  normalizarVista,
  geometriaVista,
  rutaFrame,
  accionesCombateAnimacion,
  numerosFlotantesCombate,
  RITMO_COMBATE,
  planificarPasosCombate,
  duracionPasoCombate,
  duracionSecuencia,
} from '../js/motor/animacion.js';
import {
  iniciarMusicaFondo,
  RUTA_MUSICA,
  RUTA_MUSICA_COMBATE,
  VOLUMEN_MUSICA,
  VOLUMEN_COMBATE,
} from '../js/interfaz/musica.js';
import {
  crearMemoriaBrumel,
  registrarEvento,
  analizarPatrones,
  determinarPersonalidad,
  aplicarAprendizaje,
  resumenMemoria,
} from '../js/motor/ia_brumel.js';
import {
  generarEncuentrosDelDia,
  actualizarEncuentrosDelMundo,
  marcarEncuentro,
  obtenerPuntosEspeciales,
  puntoNido,
  PUNTOS_ESPECIALES,
  obtenerServicios,
  SERVICIOS_MAPA,
  estaCercaDe,
  repartoPorHabitat,
  CRIATURAS_PRUEBA,
  generarEncuentrosDePrueba,
  quitarEncuentrosDePrueba,
  periodoActual,
  normalizarPeriodo,
  elegirEspecieDeHabitat,
} from '../js/mundo/encuentros.js';
import {
  enVilamarxant,
  ESPECIES_POR_HABITAT,
  PESOS_HABITAT,
  obtenerZona,
  ZONAS_HABITAT,
} from '../js/datos/vilamarxant.js';
import {
  avatarCriaturaHtml,
  retratoCriaturaHtml,
  retratoCombateHtml,
  ICONOS_ELEMENTO,
  ICONOS_ESTADO,
} from '../js/interfaz/iconos.js';
import { datosCartaPoder, datosEfectoConsumible } from '../js/interfaz/vista_combate.js';
import { renderSubidaNivel } from '../js/interfaz/vista_subida_nivel.js';

// ---------- Mini framework ----------

let total = 0;
let fallidas = 0;
const fallos = [];

function grupo(nombre) {
  console.log(`\n── ${nombre}`);
}

function prueba(nombre, fn) {
  total += 1;
  try {
    fn();
    console.log(`  ✓ ${nombre}`);
  } catch (error) {
    fallidas += 1;
    fallos.push({ nombre, error });
    console.log(`  ✗ ${nombre}\n      ${String(error && error.message ? error.message : error).split('\n')[0]}`);
  }
}

// rng con secuencia fija de valores; si se agota repite el último.
function rngSeq(valores) {
  let i = 0;
  return () => (i < valores.length ? valores[i++] : valores[valores.length - 1]);
}

const rngMedio = () => 0.5;

function almacenMock() {
  const datos = new Map();
  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => datos.set(clave, String(valor)),
    removeItem: (clave) => datos.delete(clave),
    _datos: datos,
  };
}

const BASE = { lat: VILAMARXANT.lat, lng: VILAMARXANT.lng };

// =====================================================================
grupo('Constantes y progresión');
// =====================================================================

prueba('documento maestro: XP(1)=160 y xpAcumuladaHasta(100)=270681', () => {
  assert.equal(xpParaSiguienteNivel(1), 160);
  assert.equal(xpAcumuladaHasta(100), 270681);
});

prueba('otorgarXp: 160 XP → nivel 2 (+2 puntos libres) y mejoras de las 6 stats', () => {
  const entrada = { nivel: 1, xp: 0, especie: 'nimbu', puntosLibres: 0, puntosAsignados: {} };
  const r = otorgarXp(entrada, 160);
  assert.equal(r.nivel, 2);
  assert.equal(r.xp, 0);
  assert.equal(r.nivelesGanados, 1);
  assert.equal(r.puntosLibresGanados, PUNTOS_LIBRES_POR_NIVEL);
  assert.equal(r.puntosLibres, 2);
  assert.deepEqual(r.mejoras.vida, { antes: 24, despues: 27 });
  assert.deepEqual(r.mejoras.fuerza, { antes: 8, despues: 9 });
  assert.deepEqual(r.mejoras.inteligencia, { antes: 11, despues: 13 });
  assert.deepEqual(r.mejoras.resistencia, { antes: 10, despues: 12 });
  assert.deepEqual(r.mejoras.agilidad, { antes: 12, despues: 14 });
  assert.deepEqual(r.mejoras.energia, { antes: 20, despues: 22 });
  assert.equal(r.xpNecesaria, xpParaSiguienteNivel(2));
  assert.deepEqual(entrada, { nivel: 1, xp: 0, especie: 'nimbu', puntosLibres: 0, puntosAsignados: {} }, 'no debe mutar la entrada');
});

prueba('otorgarXp: 362 XP → nivel 3 (+4 puntos libres) y acumula puntos existentes', () => {
  const r = otorgarXp({ nivel: 1, xp: 0, especie: 'nimbu', puntosLibres: 3, puntosAsignados: {} }, 362);
  assert.equal(r.nivel, 3);
  assert.equal(r.xp, 0);
  assert.equal(r.nivelesGanados, 2);
  assert.equal(r.puntosLibresGanados, 4);
  assert.equal(r.puntosLibres, 7);
  assert.ok(r.mejoras.vida.despues > r.mejoras.vida.antes);
});

prueba('otorgarXp: sin subir de nivel no cambia puntos ni mejoras', () => {
  const r = otorgarXp({ nivel: 1, xp: 0, especie: 'nimbu', puntosLibres: 1 }, 159);
  assert.equal(r.nivel, 1);
  assert.equal(r.xp, 159);
  assert.equal(r.nivelesGanados, 0);
  assert.equal(r.puntosLibresGanados, 0);
  assert.equal(r.puntosLibres, 1);
  assert.deepEqual(r.mejoras, {});
});

prueba('otorgarXp: tope en nivel 100 (sin XP residual, 198 puntos libres)', () => {
  const r = otorgarXp({ nivel: 1, xp: 0, especie: 'nimbu', puntosLibres: 0 }, 1e12);
  assert.equal(r.nivel, 100);
  assert.equal(r.xp, 0);
  assert.equal(r.nivelesGanados, 99);
  assert.equal(r.puntosLibresGanados, 99 * PUNTOS_LIBRES_POR_NIVEL);
  assert.equal(r.puntosLibres, 198);
  assert.equal(r.xpNecesaria, 0);
});

prueba('xpRestante y porcentajeNivel', () => {
  assert.equal(xpRestante(1, 0), 160);
  assert.equal(xpRestante(1, 159), 1);
  assert.equal(xpRestante(100, 0), 0);
  assert.equal(porcentajeNivel(1, 80), 50);
  assert.equal(porcentajeNivel(100, 0), 100);
});

prueba('tramos de escalado en sus límites', () => {
  const esperado = [
    [1, 'Inicial'], [10, 'Inicial'], [11, 'Aprendiz'], [25, 'Aprendiz'],
    [26, 'Veterano'], [45, 'Veterano'], [46, 'Experto'], [70, 'Experto'],
    [71, 'Maestro'], [90, 'Maestro'], [91, 'Leyenda'], [100, 'Leyenda'],
  ];
  for (const [nivel, nombre] of esperado) assert.equal(tramoDeNivel(nivel).nombre, nombre, `nivel ${nivel}`);
});

prueba('XP y oro por enemigo (normal y jefe)', () => {
  assert.equal(xpPorEnemigo(1), 50);
  assert.equal(xpPorEnemigo(1, { esJefe: true }), 200);
  assert.equal(oroPorEnemigo(1), 8);
  assert.equal(oroPorEnemigo(1, { esJefe: true }), 40);
});

prueba('formatearNumero y versión 0.18.0 «Progresión libre»', () => {
  assert.equal(VERSION, '0.18.0');
  assert.equal(NOMBRE_VERSION, 'Progresión libre');
  assert.equal(formatearNumero(1000), '1.000');
});

prueba('constantes de Fase 1: VALOR_PUNTO, mitigación, regeneración, esquiva y energía', () => {
  assert.equal(PUNTOS_LIBRES_POR_NIVEL, 2);
  assert.deepEqual(VALOR_PUNTO, { vida: 8, fuerza: 2, inteligencia: 2, resistencia: 2, agilidad: 2, energia: 4 });
  assert.equal(COEF_MITIGACION, 0.55);
  assert.equal(REGEN_ENERGIA_PCT, 0.05);
  assert.equal(ENERGIA_GOLPE_BASICO, 10);
  assert.equal(ENERGIA_ESQUIVA, 5);
  assert.equal(PROB_ESQUIVA_MAX, 0.3);
});

// =====================================================================
grupo('Atributos (6 estadísticas), clases, velocidad y esquiva');
// =====================================================================

prueba('Nimbu n1: seis estadísticas base, saludMax = vida × 10 y sin defensa ni arquetipo', () => {
  assert.deepEqual(NOMBRES_ATRIBUTOS, ['vida', 'fuerza', 'inteligencia', 'resistencia', 'agilidad', 'energia']);
  const n1 = calcularAtributosEfectivos({ especie: 'nimbu', nivel: 1 });
  assert.equal(n1.vida, 24);
  assert.equal(n1.fuerza, 8);
  assert.equal(n1.inteligencia, 11);
  assert.equal(n1.resistencia, 10);
  assert.equal(n1.agilidad, 12);
  assert.equal(n1.energia, 20);
  assert.equal(n1.saludMax, 240);
  assert.equal(n1.energiaMax, 20);
  assert.equal(n1.defensa, undefined);
  assert.equal(n1.arquetipoId, undefined);
  const n100 = calcularAtributosEfectivos({ especie: 'nimbu', nivel: 100 });
  assert.equal(n100.saludMax, 3610);
  assert.equal(n100.agilidad, 180);
});

prueba('VALOR_PUNTO: +2 por punto y la vida suma +10 de salud; la energía suma +4', () => {
  assert.deepEqual(VALOR_PUNTO, { vida: 1, fuerza: 2, inteligencia: 2, resistencia: 2, agilidad: 2, energia: 4 });
  const base = { vida: 24, fuerza: 8, inteligencia: 11, resistencia: 10, agilidad: 12, energia: 20 };
  const r = aplicarPuntosLibres(base, { vida: 2, fuerza: 3, inteligencia: 1, resistencia: 1, agilidad: 1, energia: 2 });
  assert.equal(r.vida, 26);
  assert.equal(r.fuerza, 14);
  assert.equal(r.inteligencia, 13);
  assert.equal(r.resistencia, 12);
  assert.equal(r.agilidad, 14);
  assert.equal(r.energia, 28);
  assert.equal(r.saludExtra, 20);
  const n = calcularAtributosEfectivos({
    especie: 'nimbu',
    nivel: 1,
    puntosAsignados: { vida: 1, fuerza: 1, inteligencia: 1, resistencia: 1, agilidad: 1, energia: 1 },
  });
  assert.equal(n.vida, 25);
  assert.equal(n.fuerza, 10);
  assert.equal(n.inteligencia, 13);
  assert.equal(n.resistencia, 12);
  assert.equal(n.agilidad, 14);
  assert.equal(n.energia, 24);
  assert.equal(n.saludMax, 250, 'vida 25 × 10');
  assert.equal(n.energiaMax, 24);
  assert.deepEqual(puntosAsignadosVacios(), { vida: 0, fuerza: 0, inteligencia: 0, resistencia: 0, agilidad: 0, energia: 0 });
  assert.deepEqual(normalizarPuntosAsignados({ vida: 2.9, fuerza: -3, inteligencia: '4', foo: 9 }), {
    vida: 2, fuerza: 0, inteligencia: 4, resistencia: 0, agilidad: 0, energia: 0,
  });
});

prueba('crecimiento por clase: curva de especie, atributos redondeados y repliegue a equilibrado', () => {
  assert.deepEqual(ORDEN_CLASES, ['tanque', 'guerrero', 'mago', 'agil', 'equilibrado']);
  assert.deepEqual(ETIQUETAS_CRECIMIENTO, ['+++', '++', '+', '−']);
  for (const id of ORDEN_CLASES) {
    assert.ok(CLASES[id].nombre, id);
    for (const clave of NOMBRES_ATRIBUTOS) {
      assert.ok(CLASES[id].crecimiento[clave] > 0, `${id}.${clave}`);
      assert.ok(CLASES[id].etiquetas[clave], `${id}.etiqueta.${clave}`);
    }
  }
  const base10 = atributosBase('nimbu', 10);
  assert.ok(Math.abs(base10.agilidad - 27.3) < 1e-9);
  assert.ok(Math.abs(base10.vida - 54.6) < 1e-9);
  const n10 = calcularAtributosEfectivos({ especie: 'nimbu', nivel: 10 });
  assert.equal(n10.vida, 55);
  assert.equal(n10.fuerza, 20);
  assert.equal(n10.inteligencia, 25);
  assert.equal(n10.resistencia, 24);
  assert.equal(n10.agilidad, 27);
  assert.equal(n10.energia, 34);
  const pedregol = calcularAtributosEfectivos({ especie: 'pedregol', nivel: 1 });
  assert.equal(pedregol.saludMax, 300);
  assert.equal(pedregol.resistencia, 16);
  assert.equal(pedregol.morfologia, 'colosal');
  assert.equal(obtenerClase('inexistente').id, 'equilibrado');
  assert.equal(obtenerEspecie('ignis').clase, 'mago');
});

prueba('velocidad por Agilidad: Vorak > Nimbu > Pedregol, sin entrenamiento ni equipo', () => {
  const vorak = calcularVelocidad({ especie: 'vorak', nivel: 1 });
  const nimbu = calcularVelocidad({ especie: 'nimbu', nivel: 1 });
  const pedregol = calcularVelocidad({ especie: 'pedregol', nivel: 1 });
  assert.equal(vorak, 13);
  assert.equal(nimbu, 12);
  assert.equal(pedregol, 4);
  assert.ok(vorak > nimbu && nimbu > pedregol);
  assert.ok(MORFOLOGIAS.muy_ligera.modificadorVelocidad === undefined, 'la morfología ya no altera la velocidad');
  assert.equal(calcularVelocidad({ especie: 'nimbu', nivel: 1, entrenamiento: 10 }), 12);
});

prueba('la ralentización reduce la velocidad al 65%', () => {
  const normal = calcularVelocidad({ especie: 'nimbu', nivel: 1 });
  const lenta = calcularVelocidad({ especie: 'nimbu', nivel: 1, estados: ['ralentizacion'] });
  assert.equal(lenta, 7.8); // 12 × 0,65 = 7,8
  assert.ok(lenta < normal);
  assert.equal(ESTADOS.ralentizacion.modVelocidad, 0.65);
  assert.equal(agilidadEfectiva({ especie: 'nimbu', nivel: 1, estados: ['ralentizacion'] }), 7.8);
});

prueba('iniciativa = velocidad + rng×3 y ordenarPorIniciativa respeta la velocidad', () => {
  const rng = rngMedio;
  const ini = calcularIniciativa({ especie: 'nimbu', nivel: 1 }, rng);
  assert.equal(ini, 13.5);
  assert.ok(ini >= 12 && ini < 15.01);
  const orden = ordenarPorIniciativa(
    [{ especie: 'pedregol', nivel: 1 }, { especie: 'vorak', nivel: 1 }, { especie: 'nimbu', nivel: 1 }],
    rng
  );
  assert.equal(orden[0].criatura.especie, 'vorak');
  assert.equal(orden[orden.length - 1].criatura.especie, 'pedregol');
});

prueba('probabilidadEsquiva: diferencia de Agilidad × 0,25 y tope 0,3', () => {
  // Vorak n10 (agi 30) frente a Pedregol n20 (agi 17): 0,25 × 13 / 17 = 0,1912.
  const vorak = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const pedregol = crearCombatiente({ especie: 'pedregol', nivel: 20 });
  const nimbu = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const muro = crearCombatiente({ especie: 'pedregol', nivel: 100 });
  const p = probabilidadEsquiva(vorak, pedregol);
  assert.ok(Math.abs(p - 0.19117647058823528) < 1e-9);
  assert.ok(Math.abs(probabilidadEsquiva(vorak, nimbu) - 0.027777777777777776) < 1e-9);
  assert.equal(probabilidadEsquiva(nimbu, vorak), 0, 'un defensor más lento no esquiva');
  assert.equal(probabilidadEsquiva(muro, nimbu), PROB_ESQUIVA_MAX, 'la esquiva se corta en 0,3');
  assert.equal(PROB_ESQUIVA_MAX, 0.3);
});

// =====================================================================
grupo('Estados de combate');
// =====================================================================

prueba('datos de estados: veneno 4%, quemadura 5%, congelación 50%, ralentización ×0,65', () => {
  assert.equal(ESTADOS.veneno.danioPorTurnoPctVida, 0.04);
  assert.equal(ESTADOS.veneno.duracionBase, 3);
  assert.equal(ESTADOS.quemadura.danioPorTurnoPctVida, 0.05);
  assert.equal(ESTADOS.congelacion.probPerderTurno, 0.5);
  assert.equal(ESTADOS.congelacion.duracionBase, 2);
  assert.equal(ESTADOS.ralentizacion.modVelocidad, 0.65);
});

prueba('veneno: daña un 4% de la vida máxima por turno y descuenta duración', () => {
  const aliado = crearCombatiente({ especie: 'nimbu', nivel: 10, estados: [{ id: 'veneno', turnos: 3 }] });
  const enemigo = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const combate = crearCombate({ aliado, enemigo });
  const saludInicial = combate.aliado.salud;
  const danioVeneno = Math.max(1, Math.round(combate.aliado.saludMax * 0.04));
  ejecutarTurno(combate, null, rngSeq([0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2]));
  assert.ok(combate.aliado.salud <= saludInicial - danioVeneno, 'debe sufrir al menos el daño del veneno');
  assert.ok(combate.registro.some((r) => r.texto.includes('daño por veneno')));
  const veneno = combate.aliado.estados.find((e) => e.id === 'veneno');
  if (veneno) assert.ok(veneno.turnos <= 2, 'la duración debe descontarse');
});

prueba('congelación: con rng bajo pierde el turno', () => {
  const aliado = crearCombatiente({
    especie: 'nimbu', nivel: 10, estados: [{ id: 'congelacion', turnos: 2 }],
  });
  const enemigo = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const combate = crearCombate({ aliado, enemigo });
  // rng 0.1: iniciativa baja, congelación < 0.5 → pierde turno; enemigo acierta.
  ejecutarTurno(combate, { tipo: 'guardia' }, rngSeq([0.1]));
  assert.ok(combate.registro.some((r) => r.texto.includes('congelado y pierde el turno')));
});

prueba('quemadura: daña un 5% de la vida máxima por turno', () => {
  const aliado = crearCombatiente({ especie: 'nimbu', nivel: 20, estados: [{ id: 'quemadura', turnos: 3 }] });
  const enemigo = crearCombatiente({ especie: 'vorak', nivel: 20 });
  const combate = crearCombate({ aliado, enemigo });
  const danioQuemadura = Math.max(1, Math.round(combate.aliado.saludMax * 0.05));
  const saludInicial = combate.aliado.salud;
  ejecutarTurno(combate, null, rngSeq([0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3]));
  assert.ok(combate.aliado.salud <= saludInicial - danioQuemadura);
  assert.ok(combate.registro.some((r) => r.texto.includes('daño por quemadura')));
});

// =====================================================================
grupo('Daño físico/especial, Resistencia, guardia, escudo y esquiva');
// =====================================================================

prueba('daño físico determinista: 21 con rng 0,5 (Nimbu n1 vs Nimbu n1, golpe básico)', () => {
  const actor = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const objetivo = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const h = obtenerHabilidad('golpe_basico');
  assert.equal(calcularDanio(actor, objetivo, h, rngMedio), 21);
  assert.deepEqual(calcularDanioDetalle(actor, objetivo, h, rngMedio), {
    danio: 21, sinMitigacion: 26, mitigado: 5, critico: false,
  });
  assert.equal(poderBaseAtaque(1, 0, rngMedio), 20);
  assert.equal(poderBaseAtaque(1, 0.5, rngMedio), 26, '20 + 4 + 2 de variación');
});

prueba('daño físico usa Fuerza y daño especial usa Inteligencia', () => {
  const actor = crearCombatiente({ especie: 'nimbu', nivel: 1 }); // fuerza 8, inteligencia 11
  const objetivo = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const fisico = { id: 'fisico_prueba', tipo: 'ataque', categoria: 'fisico', elemento: 'normal', potencia: 1, precision: 1 };
  const especial = { id: 'especial_prueba', tipo: 'ataque', categoria: 'especial', elemento: 'normal', potencia: 1, precision: 1 };
  const dFis = calcularDanioDetalle(actor, objetivo, fisico, rngMedio);
  const dEsp = calcularDanioDetalle(actor, objetivo, especial, rngMedio);
  assert.equal(dFis.danio, 21, '26 − mitigación 5 (Resistencia 10 × 0,55)');
  assert.equal(dEsp.danio, 24, '29 − mitigación 5');
  assert.ok(dEsp.danio > dFis.danio, 'con más Inteligencia que Fuerza pega más el ataque especial');
  assert.equal(esDanioEspecial(obtenerHabilidad('golpe_basico')), false);
  assert.equal(esDanioEspecial(obtenerHabilidad('pulso_bruma')), true, 'agua sin categoría → especial por regla histórica');
  assert.equal(esDanioEspecial(obtenerHabilidad('estocada_de_rubi')), false, 'categoría fisico explícita');
  assert.equal(esDanioEspecial(obtenerHabilidad('lluvia_de_esquirlas')), true, 'categoría especial explícita');
});

prueba('Resistencia única: pedregol mitiga más que nimbu (COEF_MITIGACION 0,55)', () => {
  const actor = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const blando = crearCombatiente({ especie: 'nimbu', nivel: 1 }); // resistencia 10 → 5,5 → 5
  const duro = crearCombatiente({ especie: 'pedregol', nivel: 1 }); // resistencia 16 → 8,8 → 9
  const h = obtenerHabilidad('golpe_basico');
  assert.equal(COEF_MITIGACION, 0.55);
  const dBlando = calcularDanio(actor, blando, h, rngMedio);
  const dDuro = calcularDanio(actor, duro, h, rngMedio);
  assert.ok(dDuro < dBlando, `pedregol (${dDuro}) debe recibir menos que nimbu (${dBlando})`);
  assert.equal(dBlando, 21);
  assert.equal(dDuro, 17, '26 − round(16 × 0,55) = 26 − 9');
  assert.equal(blando.defensa, undefined);
});

prueba('el daño nunca baja de 1 aunque la Resistencia sea enorme', () => {
  const actor = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const muro = crearCombatiente({ especie: 'pedregol', nivel: 100 });
  const danio = calcularDanio(actor, muro, obtenerHabilidad('golpe_basico'), rngMedio);
  assert.equal(danio, 1);
});

prueba('guardia (−50%) y velo de bruma (−25%): 21 → 11 → 16 (solo) → 8 (ambos)', () => {
  const actor = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const objetivo = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const h = obtenerHabilidad('golpe_basico');

  assert.equal(calcularDanio(actor, objetivo, h, rngMedio), 21);

  objetivo.guardia = true;
  assert.equal(calcularDanio(actor, objetivo, h, rngMedio), 11);
  objetivo.guardia = false;

  objetivo.escudoTurnos = 2;
  objetivo.escudoReduccion = 0.25;
  assert.equal(calcularDanio(actor, objetivo, h, rngMedio), 16);

  objetivo.guardia = true;
  assert.equal(calcularDanio(actor, objetivo, h, rngMedio), 8);
});

prueba('esquiva por Agilidad: anula el golpe y devuelve ENERGIA_ESQUIVA al defensor', () => {
  // Vorak n1 (agi 13) ataca a Vorak n2 (agi 15): 0,25 × 2 / 13 = 0,0385 de esquiva.
  const aliado = crearCombatiente({ especie: 'vorak', nivel: 1, esJugador: true });
  aliado.obediencia = null;
  const enemigo = crearCombatiente({ especie: 'vorak', nivel: 2 });
  enemigo.energia = 0;
  const combate = crearCombate({ aliado, enemigo });
  // Iniciativa: aliado 0,99 → 13 + 2,97 = 15,97; enemigo 0 → 15. Luego esquiva con 0.
  ejecutarTurno(combate, { tipo: 'habilidad', habilidadId: 'golpe_basico' }, rngSeq([0.99, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
  const evento = combate.registro.find((r) => r.efectos && r.efectos.tipo === 'esquiva');
  assert.ok(evento, 'debe registrarse la esquiva');
  assert.ok(evento.texto.includes('esquiva Golpe básico'));
  assert.ok(evento.texto.includes('+5 energía'));
  assert.equal(evento.efectos.cantidad, 0);
  assert.equal(evento.efectos.energia, 5);
  assert.equal(enemigo.salud, enemigo.saludMax, 'el golpe esquivado no hace daño');
  assert.equal(ENERGIA_ESQUIVA, 5);
});

prueba('la energía: accionesDisponibles marca coste y disponibilidad', () => {
  const brumel = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const acciones = accionesDisponibles(brumel);
  const pulso = acciones.find((a) => a.id === 'pulso_bruma');
  assert.equal(pulso.coste, 5);
  assert.equal(pulso.disponible, true);
  const guardia = acciones.find((a) => a.id === 'guardia');
  assert.ok(guardia && guardia.disponible === true);
  brumel.energia = 2;
  const pulsoSinEnergia = accionesDisponibles(brumel).find((a) => a.id === 'pulso_bruma');
  assert.equal(pulsoSinEnergia.disponible, false);
});

// =====================================================================
grupo('Inventario sin equipo, crafteo, tienda, drops y jefe');
// =====================================================================

prueba('inventario inicial: 50 de oro y mochila vacía', () => {
  const inv = crearInventario();
  assert.equal(inv.oro, 50);
  assert.deepEqual(inv.objetos, {});
});

prueba('consumibles, pociones y materiales se apilan hasta 999; los objetos de equipo retirados se descartan', () => {
  const inv = crearInventario();
  assert.equal(agregarObjeto(inv, 'baya_vital', 3).ok, true);
  assert.equal(agregarObjeto(inv, 'baya_vital', 2).ok, true);
  assert.equal(cantidadObjeto(inv, 'baya_vital'), 5);
  const saneado = sanearInventario({
    oro: 10,
    objetos: { casco_cuero: 5, amuleto_bruma: 1, baya_vital: 5000, inventado: 2 },
  });
  assert.deepEqual(saneado.objetos, { baya_vital: 999 });
  assert.equal(saneado.oro, 10);
  assert.equal(tipoObjeto('baya_vital'), 'consumible');
  assert.equal(tipoObjeto('pocion_evolucion_baja_agua'), 'pocion');
  assert.equal(tipoObjeto('fibra_vegetal'), 'material');
  assert.equal(tipoObjeto('casco_cuero'), null);
  const retirado = agregarObjeto(inv, 'casco_cuero', 1);
  assert.equal(retirado.ok, false);
  assert.equal(retirado.motivo, 'desconocido');
  assert.equal(cantidadObjeto(inv, 'casco_cuero'), 0);
  assert.equal(quitarObjeto(inv, 'baya_vital', 99).ok, false);
  assert.equal(quitarObjeto(inv, 'baya_vital', 5).ok, true);
  assert.equal(cantidadObjeto(inv, 'baya_vital'), 0);
});

prueba('craftear la poción de evolución baja acuática consume 10 escamas + 4 helechos', () => {
  const inv = crearInventario(0, { escama_ondrina: 10, helecho_de_rio: 4 });
  assert.equal(recetaPosible(inv, 'pocion_evolucion_baja_agua').ok, true);
  const r = craftear(inv, 'pocion_evolucion_baja_agua');
  assert.equal(r.ok, true);
  assert.equal(r.resultado, 'pocion_evolucion_baja_agua');
  assert.equal(cantidadObjeto(inv, 'pocion_evolucion_baja_agua'), 1);
  assert.equal(cantidadObjeto(inv, 'escama_ondrina'), 0);
  assert.equal(cantidadObjeto(inv, 'helecho_de_rio'), 0);
  const otraVez = craftear(inv, 'pocion_evolucion_baja_agua');
  assert.equal(otraVez.ok, false);
  assert.equal(otraVez.motivo, 'faltan_materiales');
  assert.equal(Object.keys(RECETAS).length, 6);
  for (const receta of Object.values(RECETAS)) {
    assert.ok(POCIONES[receta.resultado], `solo quedan recetas de pociones: ${receta.id}`);
    assert.equal(receta.oro, 0);
  }
  assert.equal(obtenerObjeto('casco_cuero'), null);
  assert.equal(obtenerObjeto('amuleto_bruma'), null);
});

prueba('comprar y vender respetan oro y precios; los objetos retirados no se compran', () => {
  const inv = crearInventario(50);
  const compra = comprarObjeto(inv, 'baya_vital', 1);
  assert.equal(compra.ok, true);
  assert.equal(inv.oro, 35);
  const venta = venderObjeto(inv, 'baya_vital', 1);
  assert.equal(venta.ok, true);
  assert.equal(venta.ganancia, 7);
  assert.equal(inv.oro, 42);
  const cara = comprarObjeto(inv, 'elixir_energia', 3);
  assert.equal(cara.ok, false);
  assert.equal(cara.motivo, 'sin_oro');
  const retirado = comprarObjeto(inv, 'casco_cuero', 1);
  assert.equal(retirado.ok, false);
  assert.equal(retirado.motivo, 'desconocido');
});

prueba('drops deterministas y recompensa de jefe (primera 500 oro; después 80; sin amuleto)', () => {
  const inv = crearInventario(0);
  const drops = aplicarDrops(inv, 'ignis', () => 0);
  assert.deepEqual(drops, ['ceniza_caliente', 'bruma_cristalizada']);

  const inv2 = crearInventario(0);
  const primera = recompensaJefe(inv2, 'ignis', true);
  assert.equal(primera.ok, true);
  assert.equal(primera.oro, 500);
  assert.deepEqual(primera.objetos, []);
  assert.equal(inv2.oro, 500);
  assert.equal(RECOMPENSAS_JEFE.ignis.posterior.oro, 80);

  const inv3 = crearInventario(0);
  const posterior = recompensaJefe(inv3, 'ignis', false);
  assert.equal(posterior.oro, 80);
  assert.deepEqual(posterior.objetos, []);
  assert.equal(inv3.oro, 80);
});

// =====================================================================
grupo('Partida y guardado con localStorage simulado');
// =====================================================================

prueba('crearPartidaInicial: esquema v3, Nimbu n1, 50 oro, ritmo, actividad y habilidades, día actual', () => {
  const p = crearPartidaInicial();
  assert.equal(p.esquema, ESQUEMA_PARTIDA);
  assert.equal(p.esquema, 3);
  assert.equal(p.version, VERSION);
  assert.equal(p.nimbu.especie, 'nimbu');
  assert.equal(p.nimbu.nombre, 'Nimbu');
  assert.equal(p.nimbu.nivel, 1);
  assert.equal(p.nimbu.salud, 24);
  assert.equal(p.nimbu.salud, atributosNimbu(p).saludMax);
  assert.equal(p.inventario.oro, 50);
  assert.match(p.mundo.fecha, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(p.jugador.ubicacion.fuente, 'fallback');
  assert.equal(p.jugador.ubicacion.lat, VILAMARXANT.lat);
  assert.ok(p.nimbu.ritmo && Array.isArray(p.nimbu.ritmo.horasEntrenamiento));
  assert.ok(p.nimbu.actividad && p.nimbu.actividad.hoy);
  assert.equal(p.nimbu.ritmo.horasEntrenamiento.length, 24);
  assert.deepEqual(p.nimbu.habilidades, habilidadesBase('nimbu'));
  assert.equal(p.nimbu.habilidades.length, 4);
  assert.deepEqual(p.nimbu.habilidadesAprendidas, []);
  assert.deepEqual(p.nimbu.habilidadesRechazadas, []);
  assert.deepEqual(p.nimbu.evoluciones, []);
  assert.deepEqual(p.jefesDerrotados, {});
});

prueba('guardar, cargar y respaldo rotatorio', () => {
  const almacen = almacenMock();
  const inicial = cargarOCrear(almacen);
  assert.equal(inicial.ok, true);
  assert.equal(inicial.nueva, true);

  const p = inicial.partida;
  p.inventario.oro = 123;
  const g1 = guardar(almacen, p);
  assert.equal(g1.ok, true);
  assert.equal(almacen.getItem(CLAVE_RESPALDO), null, 'primer guardado: aún no hay respaldo');

  p.inventario.oro = 456;
  guardar(almacen, p);
  const respaldo = JSON.parse(almacen.getItem(CLAVE_RESPALDO));
  assert.equal(respaldo.inventario.oro, 123, 'el respaldo guarda la partida anterior');

  const cargada = cargar(almacen);
  assert.equal(cargada.ok, true);
  assert.equal(cargada.fuente, 'principal');
  assert.equal(cargada.partida.inventario.oro, 456);
});

prueba('partida principal corrupta → se recupera del respaldo', () => {
  const almacen = almacenMock();
  const p = crearPartidaInicial();
  p.inventario.oro = 77;
  guardar(almacen, p);
  p.inventario.oro = 88;
  guardar(almacen, p); // respaldo = 77
  almacen.setItem(CLAVE_GUARDADO, '{esto no es json');
  const r = cargar(almacen);
  assert.equal(r.ok, true);
  assert.equal(r.fuente, 'respaldo');
  assert.equal(r.partida.inventario.oro, 77);
});

prueba('si todo está corrupto o vacío, cargarOCrear devuelve partida nueva', () => {
  const almacen = almacenMock();
  almacen.setItem(CLAVE_GUARDADO, 'basura');
  almacen.setItem(CLAVE_RESPALDO, 'más basura');
  const r = cargar(almacen);
  assert.equal(r.ok, false);
  assert.equal(r.partida, null);
  const nueva = cargarOCrear(almacen);
  assert.equal(nueva.nueva, true);
  assert.equal(nueva.partida.nimbu.nivel, 1);
});

prueba('migración de esquema 0 → 3 y saneado de valores fuera de rango', () => {
  const almacen = almacenMock();
  almacen.setItem(
    CLAVE_GUARDADO,
    JSON.stringify({
      esquema: 0,
      brumel: { nivel: 999, entrenamiento: 99, salud: 999999, xp: -50, puntosHabilidad: -3 },
      inventario: { oro: -10, objetos: { casco_cuero: 9, objeto_falso: 1 } },
      mundo: null,
      jefesDerrotados: null,
    })
  );
  const r = cargar(almacen);
  assert.equal(r.ok, true);
  const p = r.partida;
  assert.equal(p.esquema, 3);
  assert.equal(p.nimbu.especie, 'nimbu');
  assert.equal(p.nimbu.habilidades.length, 4);
  assert.deepEqual(p.nimbu.evoluciones, []);
  assert.ok(p.nimbu.ritmo && p.nimbu.actividad);
  assert.equal(p.nimbu.nivel, 100);
  assert.equal(p.nimbu.entrenamiento, 10);
  assert.equal(p.nimbu.salud, atributosNimbu(p).saludMax);
  assert.equal(p.nimbu.xp, 0);
  assert.equal(p.nimbu.puntosHabilidad, 0);
  assert.equal(p.inventario.oro, 0);
  assert.equal(p.inventario.objetos.casco_cuero, 1);
  assert.equal(p.inventario.objetos.objeto_falso, undefined);
  assert.match(p.mundo.fecha, /^\d{4}-\d{2}-\d{2}$/);
});

prueba('migración v1 → v3: Brumel pasa a Nimbu, conserva progreso y limpia la caché de encuentros', () => {
  const v1 = {
    esquema: 1,
    version: '0.7.0',
    brumel: { nombre: 'Brumel', nivel: 12, xp: 34, salud: 60, entrenamiento: 3 },
    inventario: { oro: 99, objetos: { baya_vital: 2 } },
    mundo: {
      fecha: '2026-12-19',
      encuentros: [{ id: 'viejo', especieId: 'brizal', lat: 39.5683, lng: -0.6217, nivel: 1 }],
      centro: { lat: 39.5683, lng: -0.6217 },
    },
  };
  const m = migrar(v1);
  assert.equal(m.ok, true);
  assert.equal(m.migradoDesde, 1);
  assert.equal(m.datos.esquema, 3);
  assert.equal(m.datos.nimbu.especie, 'nimbu');
  assert.ok(Array.isArray(m.datos.nimbu.habilidades));
  assert.deepEqual(m.datos.nimbu.evoluciones, []);
  assert.equal(m.datos.nimbu.nombre, 'Nimbu');
  assert.equal(m.datos.nimbu.nivel, 12);
  assert.equal(m.datos.brumel, undefined);
  assert.equal(m.datos.mundo.encuentros.length, 0, 'la caché de 4 criaturas alrededor se descarta');
  const p = sanearPartida(m.datos);
  assert.equal(p.nimbu.nivel, 12);
  assert.equal(p.nimbu.xp, 34);
  assert.equal(p.inventario.oro, 99);
  assert.ok(p.nimbu.ritmo && p.nimbu.actividad);
  assert.equal(p.nimbu.habilidades.length, 4);
});

prueba('migrar rechaza esquemas futuros y datos nulos', () => {
  assert.equal(migrar(null).ok, false);
  assert.equal(migrar({ esquema: 99 }).ok, false);
  assert.equal(migrar({ esquema: 99 }).motivo, 'esquema_futuro');
});

prueba('exportar / importar JSON y rechazo de texto inválido', () => {
  const p = crearPartidaInicial();
  p.nimbu.nivel = 12;
  p.nimbu.xp = 34;
  p.inventario.oro = 321;
  const texto = exportarPartida(p);
  const datos = JSON.parse(texto);
  assert.equal(datos.esquema, ESQUEMA_PARTIDA);
  assert.equal(datos.inventario.oro, 321);

  const importada = importarPartida(texto);
  assert.equal(importada.ok, true);
  assert.equal(importada.partida.nimbu.nivel, 12);
  assert.equal(importada.partida.inventario.oro, 321);

  assert.deepEqual(importarPartida('no es json'), { ok: false, motivo: 'json_invalido' });
  assert.equal(importarPartida('').ok, false);
  assert.equal(importarPartida('"solo texto"').ok, false);
});

prueba('borrarPartida y resumenAlmacen', () => {
  const almacen = almacenMock();
  guardar(almacen, crearPartidaInicial());
  guardar(almacen, crearPartidaInicial());
  const antes = resumenAlmacen(almacen);
  assert.equal(antes.principal.existe, true);
  assert.equal(antes.respaldo.existe, true);
  borrarPartida(almacen);
  const despues = resumenAlmacen(almacen);
  assert.equal(despues.principal.existe, false);
  assert.equal(despues.respaldo.existe, false);
  assert.equal(cargar(almacen).ok, false);
});

prueba('sanearPartida nunca lanza y devuelve una partida utilizable', () => {
  for (const roto of [null, undefined, 42, 'texto', [], { brumel: 'x', jugador: 5, inventario: [] }]) {
    const p = sanearPartida(roto);
    assert.equal(p.nimbu.nivel >= 1, true);
    assert.equal(typeof p.inventario.oro, 'number');
    assert.ok(Array.isArray(p.mundo.encuentros));
    assert.ok(p.nimbu.ritmo && p.nimbu.actividad);
  }
});

// =====================================================================
grupo('Obediencia de Brumel');
// =====================================================================

prueba('obediencia inicial: dimensiones 50/50/45/35/20 y efectiva 44', () => {
  const dims = obedienciaInicial();
  assert.deepEqual(dims, { confianza: 50, disciplina: 50, vinculo: 45, independencia: 35, estres: 20 });
  assert.equal(obedienciaEfectiva(dims), 44);
});

prueba('la obediencia no es confianza: confianza alta con estrés alto rinde menos', () => {
  const tranquilo = normalizarObediencia({ confianza: 80, disciplina: 80, vinculo: 80, estres: 0 });
  const estresado = normalizarObediencia({ confianza: 80, disciplina: 80, vinculo: 80, estres: 100 });
  assert.ok(obedienciaEfectiva(tranquilo) > obedienciaEfectiva(estresado));
  assert.equal(obedienciaEfectiva(tranquilo), 80);
  assert.equal(obedienciaEfectiva(estresado), 40);
});

prueba('probabilidad de obedecer: orden normal vs repetida (la independencia penaliza)', () => {
  const dims = obedienciaInicial();
  assert.ok(Math.abs(probabilidadObedecer(dims) - 0.44) < 1e-9);
  const repetida = probabilidadObedecer(dims, { ordenRepetida: true });
  assert.ok(repetida < 0.44);
  assert.ok(Math.abs(repetida - (0.44 - 0.08 * 0.35)) < 1e-9);
  assert.equal(probabilidadObedecer({ confianza: 0, disciplina: 0, vinculo: 0, estres: 100 }), 0.05);
  assert.equal(probabilidadObedecer({ confianza: 100, disciplina: 100, vinculo: 100, estres: 0 }), 0.98);
});

prueba('evaluarOrden: obedece, duda o actúa por su cuenta según el rng', () => {
  const dims = obedienciaInicial();
  assert.equal(evaluarOrden(dims, () => 0.0).estado, 'obedece');
  assert.equal(evaluarOrden(dims, () => 0.43).estado, 'obedece');
  assert.equal(evaluarOrden(dims, rngSeq([0.99, 0.99])).estado, 'duda');
  assert.equal(evaluarOrden(dims, rngSeq([0.99, 0.0])).estado, 'autonomo');
  assert.equal(evaluarOrden(dims, rngSeq([0.99, 0.99])).obedece, false);
});

prueba('aplicarCambiosObediencia respeta límites 0..100', () => {
  const dims = aplicarCambiosObediencia(obedienciaInicial(), { confianza: 100, disciplina: -100, rara: 50 });
  assert.equal(dims.confianza, 100);
  assert.equal(dims.disciplina, 0);
  assert.equal(dims.rara, undefined);
});

prueba('en combate: obediencia máxima ejecuta la orden; obediencia nula duda', () => {
  const alta = crearCombatiente({
    especie: 'nimbu', nivel: 10, esJugador: true,
    obediencia: { confianza: 100, disciplina: 100, vinculo: 100, independencia: 0, estres: 0 },
  });
  const enemigo1 = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const c1 = crearCombate({ aliado: alta, enemigo: enemigo1 });
  const orden = { tipo: 'habilidad', habilidadId: 'golpe_basico' };
  ejecutarTurno(c1, orden, () => 0.0);
  assert.equal(c1.ultimaAccionAliado, orden, 'con obediencia alta debe ejecutar la orden');
  assert.ok(c1.registro.some((r) => r.texto.includes('sigue la orden')));

  const nula = crearCombatiente({
    especie: 'nimbu', nivel: 10, esJugador: true,
    obediencia: { confianza: 0, disciplina: 0, vinculo: 0, independencia: 0, estres: 0 },
  });
  const enemigo2 = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const c2 = crearCombate({ aliado: nula, enemigo: enemigo2 });
  ejecutarTurno(c2, orden, () => 0.99);
  assert.equal(c2.ultimaAccionAliado.tipo, 'duda');
  assert.ok(c2.registro.some((r) => r.texto.includes('duda y pierde el turno')));
});

// =====================================================================
grupo('Jefe Ignis (nivel 85 y fases)');
// =====================================================================

prueba('Ignis: nivel fijo 85, salud 1208, arquetipo agresivo', () => {
  const esp = obtenerEspecie('ignis');
  assert.equal(esp.jefe, true);
  assert.equal(esp.nivelFijo, true);
  assert.equal(esp.fases.length, 3);
  const ignis = crearCombatiente({ especie: 'ignis' });
  assert.equal(ignis.nivel, 85);
  assert.equal(ignis.saludMax, 1208);
  assert.equal(ignis.salud, 1208);
  assert.equal(ignis.arquetipo, 'agresivo');
});

prueba('fases por porcentaje de vida: Fuego constante / Furia creciente / Última ascua', () => {
  const ignis = crearCombatiente({ especie: 'ignis' });
  assert.equal(faseJefe(ignis).descripcion, 'Fuego constante');
  ignis.salud = Math.floor(ignis.saludMax * 0.6);
  assert.equal(faseJefe(ignis).descripcion, 'Furia creciente');
  ignis.salud = Math.floor(ignis.saludMax * 0.2);
  assert.equal(faseJefe(ignis).descripcion, 'Última ascua');
  const brumel = crearCombatiente({ especie: 'nimbu', nivel: 50 });
  assert.equal(faseJefe(brumel), null);
});

prueba('la fase multiplica el daño de Ignis (×1,15 y ×1,3)', () => {
  const objetivo = crearCombatiente({ especie: 'nimbu', nivel: 85 });
  const h = obtenerHabilidad('golpe_basico');
  const ignis = crearCombatiente({ especie: 'ignis' });
  const d1 = calcularDanio(ignis, objetivo, h, rngMedio);
  ignis.salud = Math.floor(ignis.saludMax * 0.6);
  const d2 = calcularDanio(ignis, objetivo, h, rngMedio);
  ignis.salud = Math.floor(ignis.saludMax * 0.2);
  const d3 = calcularDanio(ignis, objetivo, h, rngMedio);
  assert.ok(d2 > d1 && d3 > d2, `daños por fase: ${d1} < ${d2} < ${d3}`);
  // El arquetipo modula el daño (Ignis es agresivo ×1,48) y la fase escala antes de la mitigación.
  const factorArquetipo = obtenerArquetipo(ignis.arquetipo).danio;
  const ataque = (poderBaseAtaque(85, 0, rngMedio) + Math.round(ignis.atributos.fuerza * 0.8)) * factorArquetipo;
  const mitigacion = objetivo.atributos.defensa * 0.55 + objetivo.atributos.resistencia * 0.25;
  assert.equal(d1, Math.max(1, Math.round(ataque - mitigacion)));
  assert.equal(d2, Math.max(1, Math.round(ataque * 1.15 - mitigacion)));
  assert.equal(d3, Math.max(1, Math.round(ataque * 1.3 - mitigacion)));
});

prueba('el combate anuncia el cambio de fase de Ignis al bajar del 66%', () => {
  const aliado = crearCombatiente({ especie: 'nimbu', nivel: 90, esJugador: true });
  const enemigo = crearCombatiente({ especie: 'ignis' });
  const combate = crearCombate({ aliado, enemigo });
  assert.equal(combate.faseEnemigo, 'Fuego constante');
  combate.enemigo.salud = Math.floor(combate.enemigo.saludMax * 0.6);
  combate.aliado.salud = combate.aliado.saludMax; // garantiza que el combate siga vivo
  ejecutarTurno(combate, { tipo: 'guardia' }, rngSeq([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]));
  assert.ok(
    combate.registro.some((r) => r.texto.includes('entra en «Furia creciente»')),
    'debe registrar la transición de fase'
  );
});

prueba('simularCombate termina con un resultado válido', () => {
  const combate = simularCombate({
    aliado: { especie: 'nimbu', nivel: 85, entrenamiento: 10 },
    enemigo: { especie: 'ignis' },
    rng: crearRng(12345),
  });
  assert.equal(combate.terminado, true);
  assert.ok(['victoria', 'derrota', 'huida', 'agotamiento'].includes(combate.resultado));
  assert.ok(combate.turno >= 1 && combate.turno <= 100);
});

// =====================================================================
grupo('IA conductual de Brumel');
// =====================================================================

prueba('memoria inicial y tope de 320 eventos', () => {
  const m = crearMemoriaBrumel();
  assert.equal(m.eventos.length, 0);
  assert.equal(m.personalidad, 'En formación');
  assert.equal(m.afinidad, 50);
  for (let i = 0; i < 400; i++) registrarEvento(m, 'orden_ataque');
  assert.equal(m.eventos.length, 320);
  assert.equal(m.contadores.orden_ataque, 400);
});

prueba('una acción aislada no cambia la personalidad; 3 guardias → Guardián', () => {
  const m = crearMemoriaBrumel();
  registrarEvento(m, 'orden_guardia');
  const a1 = analizarPatrones(m);
  assert.ok(a1.tendencias.proteccion > 0);
  assert.equal(determinarPersonalidad(a1.tendencias, a1.conteo), 'En formación');

  registrarEvento(m, 'orden_guardia');
  registrarEvento(m, 'orden_guardia');
  const a3 = analizarPatrones(m);
  assert.equal(a3.tendencias.proteccion, 60);
  assert.equal(a3.tendencias.paciencia, 40);
  assert.equal(determinarPersonalidad(a3.tendencias, a3.conteo), 'Guardián');
});

prueba('aplicarAprendizaje sube confianza y vínculo con 3 guardias consolidadas', () => {
  const m = crearMemoriaBrumel();
  for (let i = 0; i < 3; i++) registrarEvento(m, 'orden_guardia');
  const dims = obedienciaInicial();
  const r = aplicarAprendizaje(dims, m);
  assert.equal(r.personalidad, 'Guardián');
  assert.equal(r.obediencia.confianza, dims.confianza + 1);
  assert.equal(r.obediencia.vinculo, dims.vinculo + 1);
  assert.deepEqual(r.cambios, { confianza: 1, vinculo: 1 });
  assert.ok(r.afinidad > 50);
  assert.equal(m.personalidad, 'Guardián');
});

prueba('resumenMemoria expone total, tendencias, personalidad y afinidad', () => {
  const m = crearMemoriaBrumel();
  registrarEvento(m, 'combate_ganado');
  const r = resumenMemoria(m);
  assert.equal(r.totalEventos, 1);
  assert.equal(r.personalidad, 'En formación');
  assert.equal(typeof r.afinidad, 'number');
  assert.equal(r.tendencias.constancia, 100);
});

// =====================================================================
grupo('Ritmo vital y entrenamiento físico por GPS');
// =====================================================================

prueba('ritmo: 3 muestras a horas estables → hábito aprendido y bonos/penalización', () => {
  const dia = (hora, fecha = 19) => new Date(2026, 11, fecha, hora, 0, 0);
  let r = crearRitmoInicial();
  assert.equal(bonoPorHora(r, dia(7)).multiplicador, 1, 'sin hábitos aún no hay bono');
  assert.equal(resumenRitmo(r).aprendiendo, true);

  for (let d = 16; d <= 18; d++) r = registrarDespertar(r, dia(7, d));
  for (let d = 16; d <= 18; d++) r = registrarEntrenamiento(r, dia(8, d));
  for (let d = 16; d <= 18; d++) r = registrarDescanso(r, dia(22, d));

  const res = resumenRitmo(r);
  assert.equal(res.aprendiendo, false);
  assert.equal(res.despertar.hora, 7);
  assert.equal(res.entrenamiento.hora, 8);
  assert.equal(res.sueno.hora, 22);

  // A las 7: despertar (×1,05) y entrenamiento a ±1 h (×1,10) → 1,155 ≈ 1,16.
  const fuerte = bonoPorHora(r, dia(7));
  assert.equal(fuerte.estado, 'fuerte');
  assert.equal(fuerte.multiplicador, 1.16);
  assert.ok(fuerte.factores.some((f) => f.tipo === 'despertar'));
  assert.ok(fuerte.factores.some((f) => f.tipo === 'entrenamiento'));

  // A las 22: hora habitual de dormir → más débil (×0,85).
  const debil = bonoPorHora(r, dia(22));
  assert.equal(debil.estado, 'debil');
  assert.equal(debil.multiplicador, 0.85);

  // A media tarde, ritmo normal.
  const normal = bonoPorHora(r, dia(15));
  assert.equal(normal.estado, 'normal');
  assert.equal(normal.multiplicador, 1);
});

prueba('entrenamiento: la sesión empieza a 1 XP/50 m, correr rinde ×1,5 y se filtran ruido/saltos/imprecisión', () => {
  const lat0 = 39.5683;
  const lng0 = -0.6217;
  const t0 = new Date(2026, 11, 19, 9, 0, 0).getTime();
  const opciones = { fechaHoy: '2026-12-19' };
  let act = crearActividadInicial('2026-12-19');

  const primera = procesarPaso(act, { lat: lat0, lng: lng0, precisionM: 10, t: t0 }, opciones);
  assert.equal(primera.ok, false);
  assert.equal(primera.motivo, 'primera');
  act = primera.actividad;

  let t = t0;
  let lat = lat0;
  let xpCaminando = 0;
  let ultimo = null;
  let primerMovimiento = null;
  for (let i = 0; i < 7; i++) {
    t += 2000;
    lat += 3 / 111320; // 3 m cada 2 s = 1,5 m/s (caminar)
    ultimo = procesarPaso(act, { lat, lng: lng0, precisionM: 12, t }, opciones);
    assert.equal(ultimo.ok, true, `paso ${i}: ${ultimo.motivo}`);
    assert.equal(ultimo.modo, 'caminar');
    act = ultimo.actividad;
    xpCaminando += ultimo.xpGanada;
    if (primerMovimiento === null) primerMovimiento = ultimo.primerMovimientoDelDia;
  }
  assert.equal(METROS_POR_XP, 50);
  assert.equal(xpCaminando, 0, '21 m / 50 m = 0,42 XP al inicio de sesión (×1)');
  assert.ok(Math.abs(act.hoy.caminados - 21) < 0.3, `caminados ${act.hoy.caminados}`);
  assert.equal(primerMovimiento, true, 'solo el primer paso válido del día marca la sesión');

  let xpCorriendo = 0;
  for (let i = 0; i < 8; i++) {
    t += 2000;
    lat += 6 / 111320; // 6 m cada 2 s = 3 m/s (correr)
    const paso = procesarPaso(act, { lat, lng: lng0, precisionM: 12, t }, opciones);
    assert.equal(paso.ok, true, `carrera ${i}: ${paso.motivo}`);
    assert.equal(paso.modo, 'correr');
    act = paso.actividad;
    xpCorriendo += paso.xpGanada;
  }
  assert.ok(xpCorriendo >= 1, 'correr 48 m (×1,5) debe dar al menos 1 XP');
  assert.ok(act.hoy.corridos > 47.5, `corridos ${act.hoy.corridos}`);

  const ruido = procesarPaso(act, { lat: lat + 1 / 111320, lng: lng0, precisionM: 10, t: t + 2000 }, opciones);
  assert.equal(ruido.ok, false);
  assert.equal(ruido.motivo, 'ruido');

  const imprecisa = procesarPaso(act, { lat: lat + 10 / 111320, lng: lng0, precisionM: 120, t: t + 4000 }, opciones);
  assert.equal(imprecisa.ok, false);
  assert.equal(imprecisa.motivo, 'imprecisa');

  const salto = procesarPaso(act, { lat: lat + 100 / 111320, lng: lng0, precisionM: 10, t: t + 6000 }, opciones);
  assert.equal(salto.ok, false);
  assert.equal(salto.motivo, 'salto');

  const resumen = resumenEntrenamiento(act, '2026-12-19');
  assert.ok(resumen.hoy.metros > 44, `metros hoy ${resumen.hoy.metros}`);
  assert.equal(resumen.hoy.xp, xpCaminando + xpCorriendo);
  assert.ok(resumen.total.metros > 44);
  // Al cambiar de día, los contadores de hoy vuelven a cero pero se conserva el total.
  const manana = resumenEntrenamiento(act, '2026-12-20');
  assert.equal(manana.hoy.metros, 0);
  assert.equal(manana.total.metros, resumen.total.metros);
});

prueba('entrenamiento por sesión: la XP por metro sube hasta ×30 a los 10 km y se reinicia al descansar o cambiar de día', () => {
  const lat0 = 39.5683;
  const lng0 = -0.6217;
  let t = new Date(2026, 11, 19, 9, 0, 0).getTime();
  const opciones = { fechaHoy: '2026-12-19' };
  let act = crearActividadInicial('2026-12-19');
  let lat = lat0;
  const inicio = procesarPaso(act, { lat, lng: lng0, precisionM: 8, t }, opciones);
  act = inicio.actividad;

  let xpPrimerosKm = 0;
  let xpUltimosKm = 0;
  let mult5km = 0;
  let ultimo = null;
  for (let i = 1; i <= 1000; i++) {
    t += 5000;
    lat += 10 / 111320; // 10 m cada 5 s = 2 m/s (caminar)
    ultimo = procesarPaso(act, { lat, lng: lng0, precisionM: 8, t }, opciones);
    assert.equal(ultimo.ok, true, `paso ${i}: ${ultimo.motivo}`);
    act = ultimo.actividad;
    const metrosAntes = ultimo.metrosSesion - ultimo.distanciaM;
    if (metrosAntes < 1000) xpPrimerosKm += ultimo.xpGanada;
    if (metrosAntes >= 9000) xpUltimosKm += ultimo.xpGanada;
    if (i === 500) mult5km = ultimo.multiplicadorSesion;
  }
  assert.ok(Math.abs(mult5km - 15.5) < 0.2, `multiplicador a 5 km: ${mult5km}`);
  assert.ok(ultimo.multiplicadorSesion > 29.9, `multiplicador a 10 km: ${ultimo.multiplicadorSesion}`);
  assert.ok(xpUltimosKm > xpPrimerosKm * 8, `últimos km ${xpUltimosKm} vs primeros ${xpPrimerosKm}`);
  assert.ok(Math.abs(act.hoy.xp - 3100) < 80, `XP a los 10 km: ${act.hoy.xp}`);
  assert.ok(act.hoy.xp >= 3000, '10 km en una sesión permiten alcanzar el nivel 10 (3.040 XP)');

  // 31 min sin movimiento válido reinician la sesión: el multiplicador vuelve a ×1.
  const tPausa = t + 31 * 60 * 1000;
  let latP = lat + 10 / 111320;
  const reanuda = procesarPaso(act, { lat: latP, lng: lng0, precisionM: 8, t: tPausa }, opciones);
  assert.equal(reanuda.ok, false);
  assert.equal(reanuda.motivo, 'pausa');
  t = tPausa + 5000;
  latP += 10 / 111320;
  const trasPausa = procesarPaso(reanuda.actividad, { lat: latP, lng: lng0, precisionM: 8, t }, opciones);
  assert.equal(trasPausa.ok, true, `tras pausa: ${trasPausa.motivo}`);
  assert.equal(trasPausa.sesionReiniciada, true);
  assert.ok(trasPausa.metrosSesion < 20, `sesión reiniciada: ${trasPausa.metrosSesion} m`);
  assert.ok(trasPausa.multiplicadorSesion <= 1.1, `vuelve a ×1: ${trasPausa.multiplicadorSesion}`);

  // Al cambiar de día la sesión también empieza de cero.
  const otroDia = procesarPaso(
    trasPausa.actividad,
    { lat: latP + 10 / 111320, lng: lng0, precisionM: 8, t: t + 5000 },
    { fechaHoy: '2026-12-20' }
  );
  assert.equal(otroDia.ok, true, `otro día: ${otroDia.motivo}`);
  assert.ok(otroDia.metrosSesion <= 10.1, `sesión nueva: ${otroDia.metrosSesion} m`);
  assert.ok(otroDia.multiplicadorSesion <= 1.1, `multiplicador reiniciado: ${otroDia.multiplicadorSesion}`);
  assert.equal(otroDia.primerMovimientoDelDia, true);
});

prueba('proximidad: interacción solo a menos de 20 m', () => {
  assert.equal(DISTANCIA_INTERACCION_M, 20);
  const lat = 39.5683;
  const lng = -0.6217;
  assert.equal(estaCercaDe(lat, lng, lat + 19.5 / 111320, lng), true);
  assert.equal(estaCercaDe(lat, lng, lat + 20.5 / 111320, lng), false);
  assert.equal(estaCercaDe(lat, lng, lat, lng), true);
});

// =====================================================================
grupo('Encuentros del mundo (deterministas por fecha)');
// =====================================================================

prueba('28 encuentros repartidos por hábitats reales dentro de Vilamarxant', () => {
  const g = generarEncuentrosDelDia('2026-12-19', BASE, { nivelJugador: 5 });
  assert.equal(g.fecha, '2026-12-19');
  assert.equal(g.encuentros.length, NUM_ENCUENTROS);
  assert.equal(NUM_ENCUENTROS, 28);
  assert.deepEqual(g.reparto, repartoPorHabitat(NUM_ENCUENTROS));
  assert.equal(
    Object.values(g.reparto).reduce((s, n) => s + n, 0),
    NUM_ENCUENTROS,
    'el reparto suma el total de encuentros'
  );
  assert.ok(g.reparto.agua > 0 && g.reparto.montana > 0 && g.reparto.pradera > 0);

  const porHabitat = {};
  for (const e of g.encuentros) {
    assert.equal(enVilamarxant(e.lat, e.lng), true, `${e.especieId} fuera de Vilamarxant`);
    const zona = obtenerZona(e.zonaId);
    assert.ok(zona, `zona ${e.zonaId} inexistente`);
    assert.equal(zona.habitat, e.habitat);
    assert.ok(
      ESPECIES_POR_HABITAT[e.habitat] && ESPECIES_POR_HABITAT[e.habitat].some(([id]) => id === e.especieId),
      `${e.especieId} no pertenece al hábitat ${e.habitat}`
    );
    assert.ok(e.nivel >= 4 && e.nivel <= 7, `nivel ${e.nivel} dentro de -1..+2`);
    assert.equal(e.derrotado, false);
    assert.equal(e.esJefe, false);
    assert.ok(e.zonaNombre && e.nombre);
    porHabitat[e.habitat] = (porHabitat[e.habitat] || 0) + 1;
  }
  for (const [habitat, cantidad] of Object.entries(g.reparto)) {
    assert.equal(porHabitat[habitat] || 0, cantidad, `reparto de ${habitat}`);
  }
  // Las criaturas ya no se limitan al radio de 70 m alrededor del jugador.
  assert.ok(
    g.encuentros.some((e) => distanciaMetros(BASE.lat, BASE.lng, e.lat, e.lng) > RADIO_ENCUENTROS_M),
    'debe haber criaturas fuera del antiguo radio de 70 m'
  );
});

prueba('misma fecha y posición → mismos encuentros; otra fecha → otros', () => {
  const a = generarEncuentrosDelDia('2026-12-19', BASE, { nivelJugador: 3 });
  const b = generarEncuentrosDelDia('2026-12-19', BASE, { nivelJugador: 3 });
  assert.deepEqual(a.encuentros, b.encuentros);
  assert.equal(a.semilla, b.semilla);
  const c = generarEncuentrosDelDia('2026-12-20', BASE, { nivelJugador: 3 });
  assert.notDeepEqual(a.encuentros, c.encuentros);
});

prueba('fecha inválida o ubicación inválida lanzan error', () => {
  assert.throws(() => generarEncuentrosDelDia('19/12/2026', BASE));
  assert.throws(() => generarEncuentrosDelDia('2026-12-19', { lat: 'x', lng: 0 }));
});

prueba('puntos especiales: Ignis sigue fijo (~228 m) y el nido es dinámico (no fijo)', () => {
  // Sin nido del jugador solo está Ignis: el nido ya no es un punto fijo.
  const sinNido = obtenerPuntosEspeciales();
  assert.equal(sinNido.length, 1);
  assert.equal(sinNido.some((p) => p.tipo === 'nido'), false, 'el nido no debe ser fijo');
  const ignis = sinNido.find((p) => p.tipo === 'jefe');
  assert.equal(ignis.id, 'jefe_ignis');
  assert.equal(ignis.especieId, 'ignis');
  assert.equal(ignis.nivel, 85);
  assert.equal(ignis.esJefe, true);
  const d = distanciaMetros(VILAMARXANT.lat, VILAMARXANT.lng, ignis.lat, ignis.lng);
  assert.ok(Math.abs(d - 227.8) < 2, `distancia ${d}`);
  assert.equal(PUNTOS_ESPECIALES.length, 1);
  assert.equal(PUNTOS_ESPECIALES.some((p) => p.tipo === 'nido'), false);
});

prueba('crearNido y normalizarNido: nido válido con fecha, inválido → null', () => {
  const nido = crearNido({ lat: 39.5675, lng: -0.6231, precisionM: 12, fuente: 'gps' }, '2026-12-20');
  assert.deepEqual(nido, { lat: 39.5675, lng: -0.6231, fechaIso: '2026-12-20' });
  assert.equal(crearNido(null), null);
  assert.equal(crearNido({ lat: 'x', lng: 0 }), null);
  assert.equal(crearNido({ lat: 200, lng: 0 }).lat, 90, 'latitud acotada');
  assert.equal(crearNido({ lat: 10, lng: 400 }).lng, 180, 'longitud acotada');
  assert.match(crearNido({ lat: 1, lng: 2 }).fechaIso, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(crearNido({ lat: 1, lng: 2 }, 123).fechaIso, null);

  assert.equal(normalizarNido(null), null);
  assert.equal(normalizarNido('nido'), null);
  assert.equal(normalizarNido({ lat: NaN, lng: 1 }), null);
  assert.equal(normalizarNido({ lat: 1, lng: 'x' }), null);
  assert.deepEqual(normalizarNido({ lat: 39.5, lng: -0.62, fechaIso: '2026-12-19', extra: 1 }), {
    lat: 39.5,
    lng: -0.62,
    fechaIso: '2026-12-19',
  });
  assert.equal(normalizarNido({ lat: 39.5, lng: -0.62 }).fechaIso, null);

  // Partida nueva: nido null; sanearPartida conserva un nido válido y descarta uno roto.
  const p = crearPartidaInicial();
  assert.equal(p.nido, null);
  const conNido = sanearPartida({ ...p, nido: { lat: 39.57, lng: -0.62, fechaIso: '2026-12-20' } });
  assert.deepEqual(conNido.nido, { lat: 39.57, lng: -0.62, fechaIso: '2026-12-20' });
  assert.equal(sanearPartida({ ...p, nido: { lat: 'x', lng: 1 } }).nido, null);
});

prueba('puntoNido: convierte el nido del jugador en punto de juego o null', () => {
  assert.equal(puntoNido(null), null);
  assert.equal(puntoNido({ lat: 'x', lng: 0 }), null);
  const nido = { lat: 39.5675, lng: -0.6231, fechaIso: '2026-12-20' };
  const punto = puntoNido(nido);
  assert.equal(punto.id, 'nido_nimbu');
  assert.equal(punto.tipo, 'nido');
  assert.equal(punto.nombre, 'Nido de Nimbu');
  assert.equal(punto.lat, nido.lat);
  assert.equal(punto.lng, nido.lng);
  assert.equal(punto.fechaIso, '2026-12-20');
  assert.equal(puntoNido({ lat: 39.5, lng: -0.62 }).fechaIso, null);
});

prueba('obtenerPuntosEspeciales(nido): nido del jugador + Ignis sin exponer objetos internos', () => {
  const nido = { lat: 39.5675, lng: -0.6231, fechaIso: '2026-12-20' };
  const puntos = obtenerPuntosEspeciales(nido);
  assert.equal(puntos.length, 2);
  assert.equal(puntos[0].tipo, 'nido');
  assert.equal(puntos[0].lat, nido.lat);
  assert.equal(puntos[0].lng, nido.lng);
  assert.equal(puntos[1].tipo, 'jefe');
  assert.equal(puntos[1].especieId, 'ignis');
  // Las copias devueltas no mutan ni el nido ni el catálogo fijo.
  puntos[0].lat = 0;
  puntos[1].nombre = 'cambiado';
  assert.equal(obtenerPuntosEspeciales(nido)[0].lat, nido.lat);
  assert.equal(PUNTOS_ESPECIALES[0].nombre, 'Ignis');
  // Un nido inválido no añade punto.
  assert.equal(obtenerPuntosEspeciales({ lat: 'x', lng: 1 }).length, 1);
});

prueba('servicios del mapa: tienda y centro médico reales de Vilamarxant con precio de curación', () => {
  const servicios = obtenerServicios();
  assert.equal(servicios.length, 2);
  assert.equal(SERVICIOS_MAPA.length, 2);
  const tienda = servicios.find((p) => p.tipo === 'tienda');
  const medico = servicios.find((p) => p.tipo === 'medico');
  assert.ok(tienda && medico, 'deben existir tienda y centro médico');
  assert.equal(tienda.id, 'tienda_vilamarxant');
  assert.equal(medico.id, 'centro_medico');
  const dTienda = distanciaMetros(VILAMARXANT.lat, VILAMARXANT.lng, tienda.lat, tienda.lng);
  const dMedico = distanciaMetros(VILAMARXANT.lat, VILAMARXANT.lng, medico.lat, medico.lng);
  assert.ok(dTienda > 100 && dTienda < 600, `distancia tienda ${dTienda}`);
  assert.ok(dMedico > 100 && dMedico < 300, `distancia centro médico ${dMedico}`);
  assert.equal(PRECIO_CURACION, 20);
  // Las copias devueltas no exponen el array interno.
  servicios[0].nombre = 'cambiado';
  assert.notEqual(obtenerServicios()[0].nombre, 'cambiado');
});

prueba('caché del mundo: regenera al cambiar de día y conserva derrotados del mismo día', () => {
  const vacio = { fecha: '', encuentros: [], centro: null };
  const r1 = actualizarEncuentrosDelMundo(vacio, '2026-12-19', BASE, { nivelJugador: 2 });
  assert.equal(r1.regenerado, true);
  assert.equal(r1.mundo.encuentros.length, NUM_ENCUENTROS);
  assert.equal(r1.mundo.centro.lat, BASE.lat);
  assert.equal(r1.mundo.centro.lng, BASE.lng);

  const r2 = actualizarEncuentrosDelMundo(r1.mundo, '2026-12-19', BASE, { nivelJugador: 2 });
  assert.equal(r2.regenerado, false);
  assert.equal(r2.mundo, r1.mundo);

  const id = r1.mundo.encuentros[0].id;
  const marcado = marcarEncuentro(r1.mundo, id, 'derrotado', true);
  assert.equal(marcado.derrotado, true);
  assert.equal(marcarEncuentro(r1.mundo, id, 'campo_invalido', true), null);
  assert.equal(marcarEncuentro(r1.mundo, 'no_existe', 'visto', true), null);

  const r3 = actualizarEncuentrosDelMundo(r1.mundo, '2026-12-20', BASE, { nivelJugador: 2 });
  assert.equal(r3.regenerado, true);
  assert.ok(r3.mundo.encuentros.every((e) => e.derrotado === false), 'nuevo día, encuentros frescos');
});

// =====================================================================
grupo('Criaturas de prueba (combate sin caminar)');
// =====================================================================

prueba('criaturas de prueba: 4 de nivel bajo alrededor del jugador y a menos de 20 m', () => {
  const base = { lat: 39.5697, lng: -0.6234 };
  const lista = generarEncuentrosDePrueba({ lat: base.lat, lng: base.lng, fecha: '2026-12-19' });
  assert.equal(lista.length, CRIATURAS_PRUEBA.length);
  assert.equal(lista.length, 4);
  const ids = new Set();
  for (const e of lista) {
    assert.equal(e.prueba, true);
    assert.equal(e.esJefe, false);
    assert.equal(e.derrotado, false);
    assert.ok(e.nivel >= 1 && e.nivel <= 2, `nivel bajo: ${e.nivel}`);
    assert.ok(obtenerEspecie(e.especieId), `especie conocida: ${e.especieId}`);
    assert.ok(
      estaCercaDe(base.lat, base.lng, e.lat, e.lng, DISTANCIA_INTERACCION_M),
      `${e.nombre} debe estar a menos de ${DISTANCIA_INTERACCION_M} m`
    );
    assert.equal(e.zonaId, 'zona_prueba');
    ids.add(e.id);
  }
  assert.equal(ids.size, 4, 'ids únicos');
  assert.throws(() => generarEncuentrosDePrueba({ lat: 'x', lng: 0 }));
  assert.throws(() => generarEncuentrosDePrueba());
});

prueba('criaturas de prueba: ids estables por día y se quitan sin tocar las normales', () => {
  const base = { lat: VILAMARXANT.lat, lng: VILAMARXANT.lng };
  const a = generarEncuentrosDePrueba({ lat: base.lat, lng: base.lng, fecha: '2026-12-19' });
  const b = generarEncuentrosDePrueba({ lat: base.lat, lng: base.lng, fecha: '2026-12-19' });
  assert.deepEqual(a.map((e) => e.id), b.map((e) => e.id));
  const otroDia = generarEncuentrosDePrueba({ lat: base.lat, lng: base.lng, fecha: '2026-12-20' });
  assert.notEqual(otroDia[0].id, a[0].id);
  const normal = {
    id: 'normal_1',
    especieId: 'vorak',
    nombre: 'Vorak',
    lat: base.lat,
    lng: base.lng,
    nivel: 1,
    prueba: false,
  };
  assert.deepEqual(quitarEncuentrosDePrueba([normal, ...a]), [normal]);
  assert.deepEqual(quitarEncuentrosDePrueba(null), []);
});

prueba('criaturas de prueba: sanearPartida conserva la marca prueba y el nivel bajo', () => {
  const lista = generarEncuentrosDePrueba({ lat: VILAMARXANT.lat, lng: VILAMARXANT.lng, fecha: '2026-12-19' });
  const partida = crearPartidaInicial();
  partida.mundo.encuentros = lista;
  const saneada = sanearPartida(JSON.parse(JSON.stringify(partida)));
  assert.equal(saneada.mundo.encuentros.length, 4);
  assert.ok(saneada.mundo.encuentros.every((e) => e.prueba === true));
  assert.ok(saneada.mundo.encuentros.every((e) => e.nivel >= 1 && e.nivel <= 2));
});

prueba('criaturas de prueba: principal.js y la vista de ajustes están conectados', () => {
  const principal = readFileSync(new URL('../js/principal.js', import.meta.url), 'utf8');
  assert.match(principal, /function spawnearCriaturasPrueba\(\)/);
  assert.match(principal, /function limpiarCriaturasPrueba\(\)/);
  assert.match(principal, /spawnearPrueba: spawnearCriaturasPrueba/);
  assert.match(principal, /limpiarPrueba: limpiarCriaturasPrueba/);
  assert.match(principal, /generarEncuentrosDePrueba\(\{/);
  const ajustes = readFileSync(new URL('../js/interfaz/vista_ajustes.js', import.meta.url), 'utf8');
  assert.match(ajustes, /id="boton-spawn-prueba"/);
  assert.match(ajustes, /id="boton-limpiar-prueba"/);
  assert.match(ajustes, /ctx\.spawnearPrueba\(\)/);
  assert.match(ajustes, /ctx\.limpiarPrueba\(\)/);
});

// =====================================================================
grupo('Evolución de Nimbu y aprendizaje de habilidades');
// =====================================================================

prueba('Nimbu inicial: 4 habilidades base, sin ofertas pendientes y evolución al nivel 10', () => {
  const p = crearPartidaInicial();
  const b = p.nimbu;
  assert.deepEqual(b.habilidades, habilidadesBase('nimbu'));
  assert.equal(b.habilidades.length, 4);
  assert.equal(ofertaHabilidad(b), null, 'al nivel 1 no hay oferta');
  const req = requisitosEvolucion(b.especie, b.nivel);
  assert.equal(req.nivel, 10);
  assert.equal(req.hacia, 'nimbu_evo');
  assert.equal(req.pocion, 'pocion_evolucion_baja_agua');
  assert.equal(req.nivelCumplido, false);
  assert.equal(req.nivelRestante, 9);
  const siguiente = obtenerEvolucion('nimbu_evo');
  assert.equal(siguiente.hacia, 'nimbu_evo2');
  assert.equal(siguiente.nivel, 30);
  assert.equal(siguiente.pocion, 'pocion_evolucion_alta_agua');
  assert.equal(obtenerEvolucion('nimbu_evo_final'), null, 'la forma final no vuelve a evolucionar');
  assert.equal(EVOLUCIONES.nimbu.id, 'evolucion_nimbu_baja');
});

prueba('catálogo de aprendizaje: ofertas cada 10 niveles y todas las habilidades existen', () => {
  assert.equal(CADA_NIVELES_APRENDIZAJE, 10);
  for (const [elemento, lista] of Object.entries(APRENDIZAJE_POR_ELEMENTO)) {
    let anterior = 0;
    for (const entrada of lista) {
      assert.ok(obtenerHabilidad(entrada.habilidad), `${elemento}: ${entrada.habilidad} no existe`);
      assert.equal(entrada.nivel % CADA_NIVELES_APRENDIZAJE, 0, `${elemento}/${entrada.habilidad}`);
      assert.ok(entrada.nivel > anterior, `${elemento}: niveles crecientes`);
      anterior = entrada.nivel;
    }
  }
  const agua = aprendizajeDeEspecie('nimbu');
  assert.equal(agua.length, 6);
  assert.equal(agua[0].habilidad, 'burbuja');
  assert.equal(agua[0].nivel, 10);
  assert.equal(agua[5].habilidad, 'ola_de_marea');
  assert.equal(agua[5].nivel, 60);
});

prueba('oferta al nivel 10: Nimbu pregunta por Burbuja y la aprende (pasa a 5)', () => {
  const p = crearPartidaInicial();
  const b = p.nimbu;
  b.nivel = 10;
  const oferta = ofertaHabilidad(b);
  assert.ok(oferta);
  assert.equal(oferta.habilidad, 'burbuja');
  assert.equal(oferta.nivel, 10);
  assert.match(oferta.def.descripcion, /burbuja/i);
  const r = aprenderHabilidad(b, 'burbuja');
  assert.equal(r.ok, true);
  assert.equal(r.reemplazada, null);
  assert.equal(b.habilidades.length, 5);
  assert.ok(b.habilidades.includes('burbuja'));
  assert.deepEqual(b.habilidadesAprendidas, ['burbuja']);
  assert.equal(ofertaHabilidad(b), null, 'la siguiente es de nivel 20');
  b.nivel = 20;
  assert.equal(ofertaHabilidad(b).habilidad, 'torrente');
});

prueba('rechazar una oferta: no se vuelve a ofrecer y pasa a la siguiente', () => {
  const p = crearPartidaInicial();
  const b = p.nimbu;
  b.nivel = 20;
  assert.equal(ofertaHabilidad(b).habilidad, 'burbuja');
  const r = rechazarHabilidad(b, 'burbuja');
  assert.equal(r.ok, true);
  assert.deepEqual(b.habilidadesRechazadas, ['burbuja']);
  assert.equal(ofertaHabilidad(b).habilidad, 'torrente', 'sigue con la oferta de nivel 20');
  assert.equal(b.habilidades.length, 4);
});

prueba('máximo 5 habilidades: sin reemplazo falla; con reemplazo olvida una y aprende la nueva', () => {
  const p = crearPartidaInicial();
  const b = p.nimbu;
  b.nivel = 20;
  assert.equal(aprenderHabilidad(b, 'burbuja').ok, true);
  assert.equal(b.habilidades.length, MAX_HABILIDADES);
  const oferta = ofertaHabilidad(b);
  assert.equal(oferta.habilidad, 'torrente');
  const completo = aprenderHabilidad(b, 'torrente');
  assert.equal(completo.ok, false);
  assert.equal(completo.motivo, 'completo');
  assert.equal(b.habilidades.length, 5);
  const invalido = aprenderHabilidad(b, 'torrente', 'inventada');
  assert.equal(invalido.ok, false);
  assert.equal(invalido.motivo, 'reemplazo_invalido');
  const r = aprenderHabilidad(b, 'torrente', 'golpe_basico');
  assert.equal(r.ok, true);
  assert.equal(r.reemplazada, 'golpe_basico');
  assert.equal(b.habilidades.length, 5);
  assert.ok(b.habilidades.includes('torrente'));
  assert.ok(!b.habilidades.includes('golpe_basico'));
  assert.deepEqual(b.habilidadesAprendidas, ['burbuja', 'torrente']);
});

prueba('normalizarHabilidades limita a 5, quita duplicados y descarta ids desconocidos', () => {
  const lista = normalizarHabilidades('nimbu', [
    'burbuja', 'burbuja', 'inventada', 'torrente', 'marea_protectora', 'canto_de_lluvia', 'tsunami', 'ola_de_marea',
  ]);
  assert.equal(lista.length, 5);
  assert.deepEqual(lista, ['burbuja', 'torrente', 'marea_protectora', 'canto_de_lluvia', 'tsunami']);
  assert.deepEqual(normalizarHabilidades('nimbu', []), habilidadesBase('nimbu'));
});

prueba('evolución de Nimbu: exige nivel 10 y poción fabricada con 10 escamas + 4 helechos', () => {
  const p = crearPartidaInicial();
  const b = p.nimbu;
  const inv = p.inventario;
  const sinNivel = puedeEvolucionar(b, inv);
  assert.equal(sinNivel.ok, false);
  assert.equal(sinNivel.motivo, 'nivel_insuficiente');
  b.nivel = 10;
  const sinPocion = puedeEvolucionar(b, inv);
  assert.equal(sinPocion.ok, false);
  assert.equal(sinPocion.motivo, 'sin_pocion');

  const receta = RECETAS.pocion_evolucion_baja_agua;
  assert.ok(receta);
  assert.deepEqual(receta.materiales, { escama_ondrina: 10, helecho_de_rio: 4 });
  assert.equal(recetaPosible(inv, 'pocion_evolucion_baja_agua').ok, false);
  agregarObjeto(inv, 'escama_ondrina', 9);
  agregarObjeto(inv, 'helecho_de_rio', 4);
  assert.equal(recetaPosible(inv, 'pocion_evolucion_baja_agua').ok, false, 'faltan escamas');
  agregarObjeto(inv, 'escama_ondrina', 1);
  assert.equal(recetaPosible(inv, 'pocion_evolucion_baja_agua').ok, true);
  const fabricada = craftear(inv, 'pocion_evolucion_baja_agua');
  assert.equal(fabricada.ok, true);
  assert.equal(cantidadObjeto(inv, 'pocion_evolucion_baja_agua'), 1);
  assert.equal(cantidadObjeto(inv, 'escama_ondrina'), 0);
  assert.equal(cantidadObjeto(inv, 'helecho_de_rio'), 0);
  assert.equal(tipoObjeto('pocion_evolucion_baja_agua'), 'pocion');
  assert.equal(obtenerObjeto('pocion_evolucion_baja_agua').nombre, 'Poción de evolución baja acuática');

  const antes = atributosNimbu(p);
  assert.equal(puedeEvolucionar(b, inv).ok, true);
  const r = evolucionar(b, inv);
  assert.equal(r.ok, true);
  assert.equal(r.desde, 'nimbu');
  assert.equal(r.hacia, 'nimbu_evo');
  assert.equal(b.especie, 'nimbu_evo');
  assert.deepEqual(b.evoluciones, ['evolucion_nimbu_baja']);
  assert.equal(cantidadObjeto(inv, 'pocion_evolucion_baja_agua'), 0, 'la poción se consume');
  const despues = atributosNimbu(p);
  assert.ok(despues.saludMax > antes.saludMax, 'la forma radiante tiene más salud');
  assert.ok(despues.fuerza > antes.fuerza, 'la forma radiante pega más fuerte');
  const trasPrimera = puedeEvolucionar(b, inv);
  assert.equal(trasPrimera.ok, false);
  assert.equal(trasPrimera.motivo, 'nivel_insuficiente', 'la siguiente evolución llega al nivel 30');
  assert.equal(trasPrimera.evolucion.hacia, 'nimbu_evo2');
  assert.equal(trasPrimera.evolucion.nivel, 30);
});

prueba('cadena completa: nivel 30 → Nimbu abisal y nivel 60 → Nimbu glacial', () => {
  const p = crearPartidaInicial();
  const b = p.nimbu;
  const inv = p.inventario;

  // nimbu → nimbu_evo (nivel 10, poción baja)
  b.nivel = 10;
  agregarObjeto(inv, 'pocion_evolucion_baja_agua', 1);
  let antes = atributosNimbu(p);
  let r = evolucionar(b, inv);
  assert.equal(r.ok, true);
  assert.equal(r.evolucion.id, 'evolucion_nimbu_baja');
  assert.equal(r.hacia, 'nimbu_evo');
  assert.ok(atributosNimbu(p).saludMax > antes.saludMax);

  // nimbu_evo → nimbu_evo2: exige nivel 30 y la poción alta (20 escamas + 8 helechos)
  assert.equal(requisitosEvolucion('nimbu_evo', 29).nivelRestante, 1);
  const reqAlta = requisitosEvolucion('nimbu_evo', 30);
  assert.equal(reqAlta.hacia, 'nimbu_evo2');
  assert.equal(reqAlta.nivel, 30);
  assert.equal(reqAlta.pocion, 'pocion_evolucion_alta_agua');
  assert.equal(reqAlta.especieDestino.nombre, 'Nimbu abisal');
  assert.equal(puedeEvolucionar(b, inv).motivo, 'nivel_insuficiente');
  b.nivel = 30;
  assert.equal(puedeEvolucionar(b, inv).motivo, 'sin_pocion');
  assert.deepEqual(RECETAS.pocion_evolucion_alta_agua.materiales, { escama_ondrina: 20, helecho_de_rio: 8 });
  agregarObjeto(inv, 'escama_ondrina', 20);
  agregarObjeto(inv, 'helecho_de_rio', 8);
  assert.equal(craftear(inv, 'pocion_evolucion_alta_agua').ok, true);
  antes = atributosNimbu(p);
  r = evolucionar(b, inv);
  assert.equal(r.ok, true);
  assert.equal(r.evolucion.id, 'evolucion_nimbu_alta');
  assert.equal(r.hacia, 'nimbu_evo2');
  assert.equal(b.especie, 'nimbu_evo2');
  assert.ok(atributosNimbu(p).saludMax > antes.saludMax);
  assert.equal(cantidadObjeto(inv, 'pocion_evolucion_alta_agua'), 0);

  // nimbu_evo2 → nimbu_evo_final: exige nivel 60 y la poción final (30 + 12 + 4 musgo)
  const reqFinal = requisitosEvolucion('nimbu_evo2', 60);
  assert.equal(reqFinal.hacia, 'nimbu_evo_final');
  assert.equal(reqFinal.nivel, 60);
  assert.equal(reqFinal.pocion, 'pocion_evolucion_final_agua');
  assert.equal(reqFinal.especieDestino.nombre, 'Nimbu glacial');
  assert.equal(reqFinal.especieDestino.esEvolucionFinal, true);
  assert.equal(puedeEvolucionar(b, inv).motivo, 'nivel_insuficiente');
  b.nivel = 60;
  assert.equal(puedeEvolucionar(b, inv).motivo, 'sin_pocion');
  assert.deepEqual(RECETAS.pocion_evolucion_final_agua.materiales, {
    escama_ondrina: 30,
    helecho_de_rio: 12,
    musgo_luminoso: 4,
  });
  agregarObjeto(inv, 'escama_ondrina', 30);
  agregarObjeto(inv, 'helecho_de_rio', 12);
  agregarObjeto(inv, 'musgo_luminoso', 4);
  assert.equal(craftear(inv, 'pocion_evolucion_final_agua').ok, true);
  antes = atributosNimbu(p);
  r = evolucionar(b, inv);
  assert.equal(r.ok, true);
  assert.equal(r.evolucion.id, 'evolucion_nimbu_final');
  assert.equal(r.hacia, 'nimbu_evo_final');
  assert.equal(b.especie, 'nimbu_evo_final');
  assert.ok(atributosNimbu(p).saludMax > antes.saludMax);
  assert.deepEqual(b.evoluciones, ['evolucion_nimbu_baja', 'evolucion_nimbu_alta', 'evolucion_nimbu_final']);
  assert.equal(cantidadObjeto(inv, 'pocion_evolucion_final_agua'), 0);

  // La forma final ya no vuelve a evolucionar.
  assert.equal(obtenerEvolucion('nimbu_evo_final'), null);
  const fin = puedeEvolucionar(b, inv);
  assert.equal(fin.ok, false);
  assert.equal(fin.motivo, 'sin_evolucion');
});

prueba('pociones de evolución alta y final de agua: catálogo, receta y crafteo', () => {
  const alta = obtenerObjeto('pocion_evolucion_alta_agua');
  assert.ok(alta);
  assert.equal(alta.nombre, 'Poción de evolución alta acuática');
  assert.equal(alta.etapa, 'alta');
  assert.equal(alta.tipoCriatura, 'acuatico');
  const final = obtenerObjeto('pocion_evolucion_final_agua');
  assert.ok(final);
  assert.equal(final.nombre, 'Poción de evolución final acuática');
  assert.equal(final.etapa, 'final');
  assert.equal(final.tipoCriatura, 'acuatico');

  const inv = crearPartidaInicial().inventario;
  assert.deepEqual(RECETAS.pocion_evolucion_alta_agua.materiales, { escama_ondrina: 20, helecho_de_rio: 8 });
  assert.deepEqual(RECETAS.pocion_evolucion_final_agua.materiales, {
    escama_ondrina: 30,
    helecho_de_rio: 12,
    musgo_luminoso: 4,
  });
  assert.equal(recetaPosible(inv, 'pocion_evolucion_alta_agua').ok, false);
  agregarObjeto(inv, 'escama_ondrina', 19);
  agregarObjeto(inv, 'helecho_de_rio', 8);
  assert.equal(recetaPosible(inv, 'pocion_evolucion_alta_agua').ok, false, 'faltan escamas');
  agregarObjeto(inv, 'escama_ondrina', 1);
  assert.equal(craftear(inv, 'pocion_evolucion_alta_agua').ok, true);
  assert.equal(cantidadObjeto(inv, 'pocion_evolucion_alta_agua'), 1);

  agregarObjeto(inv, 'escama_ondrina', 30);
  agregarObjeto(inv, 'helecho_de_rio', 12);
  agregarObjeto(inv, 'musgo_luminoso', 3);
  assert.equal(recetaPosible(inv, 'pocion_evolucion_final_agua').ok, false, 'falta musgo');
  agregarObjeto(inv, 'musgo_luminoso', 1);
  assert.equal(craftear(inv, 'pocion_evolucion_final_agua').ok, true);
  assert.equal(cantidadObjeto(inv, 'pocion_evolucion_final_agua'), 1);
  assert.equal(cantidadObjeto(inv, 'escama_ondrina'), 0);
  assert.equal(cantidadObjeto(inv, 'helecho_de_rio'), 0);
  assert.equal(cantidadObjeto(inv, 'musgo_luminoso'), 0);

  const iconos = readFileSync(new URL('../js/interfaz/iconos.js', import.meta.url), 'utf8');
  assert.match(iconos, /pocion_evolucion_alta_agua:/);
  assert.match(iconos, /pocion_evolucion_final_agua:/);
});

prueba('evolucionar conserva nivel, XP, equipo y habilidades aprendidas', () => {
  const p = crearPartidaInicial();
  const b = p.nimbu;
  const inv = p.inventario;
  b.nivel = 10;
  b.xp = 77;
  assert.equal(aprenderHabilidad(b, 'burbuja').ok, true);
  agregarObjeto(inv, 'casco_cuero', 1);
  assert.equal(equipar(inv, b.equipo, 'casco_cuero').ok, true);
  agregarObjeto(inv, 'pocion_evolucion_baja_agua', 1);
  const r = evolucionar(b, inv);
  assert.equal(r.ok, true);
  assert.equal(b.nivel, 10);
  assert.equal(b.xp, 77);
  assert.equal(b.equipo.cabeza, 'casco_cuero');
  assert.equal(b.habilidades.length, 5);
  assert.ok(b.habilidades.includes('burbuja'));
  assert.ok(b.habilidades.includes('golpe_basico'));
  // Sanea la partida ya evolucionada: conserva especie, habilidades y evolución.
  const saneada = sanearPartida(JSON.parse(JSON.stringify(p)));
  assert.equal(saneada.nimbu.especie, 'nimbu_evo');
  assert.equal(saneada.nimbu.nivel, 10);
  assert.ok(saneada.nimbu.habilidades.includes('burbuja'));
  assert.deepEqual(saneada.nimbu.evoluciones, ['evolucion_nimbu_baja']);
  assert.equal(saneada.nimbu.equipo.cabeza, 'casco_cuero');
});

prueba('combate: el combatiente usa sus habilidades propias (aprendidas) y no las de la especie', () => {
  const propias = ['golpe_basico', 'velo_bruma', 'chorro', 'burbuja', 'torrente'];
  const aliado = crearCombatiente({ especie: 'nimbu', nivel: 10, habilidades: propias });
  assert.deepEqual(aliado.habilidades, propias);
  const ids = accionesDisponibles(aliado).map((a) => a.id);
  assert.ok(ids.includes('burbuja'));
  assert.ok(ids.includes('torrente'));
  assert.ok(!ids.includes('pulso_bruma'), 'la habilidad sustituida ya no está disponible');
  assert.ok(ids.includes('guardia'));
  const base = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  assert.deepEqual(base.habilidades, habilidadesBase('nimbu'));
  const evolucionado = crearCombatiente({ especie: 'nimbu_evo', nivel: 10, habilidades: propias });
  assert.equal(evolucionado.especie, 'nimbu_evo');
  assert.deepEqual(evolucionado.habilidades, propias);
});

prueba('guardado v3: especie evolucionada y habilidades sobreviven guardar y cargar', () => {
  const almacen = almacenMock();
  const p = crearPartidaInicial();
  p.nimbu.nivel = 10;
  aprenderHabilidad(p.nimbu, 'burbuja');
  agregarObjeto(p.inventario, 'pocion_evolucion_baja_agua', 1);
  assert.equal(evolucionar(p.nimbu, p.inventario).ok, true);
  p.nimbu.salud = atributosNimbu(p).saludMax;
  const g = guardar(almacen, p);
  assert.equal(g.ok, true);
  const r = cargar(almacen);
  assert.equal(r.ok, true);
  const n = r.partida.nimbu;
  assert.equal(r.partida.esquema, 3);
  assert.equal(n.especie, 'nimbu_evo');
  assert.equal(n.habilidades.length, 5);
  assert.ok(n.habilidades.includes('burbuja'));
  assert.deepEqual(n.evoluciones, ['evolucion_nimbu_baja']);
  assert.equal(cantidadObjeto(r.partida.inventario, 'pocion_evolucion_baja_agua'), 0);
});

prueba('migración v2 → v3: conserva especie y añade habilidades, registros y evoluciones', () => {
  const v2 = {
    esquema: 2,
    version: '0.7.0',
    nimbu: {
      especie: 'nimbu_evo',
      nombre: 'Nimbu',
      nivel: 10,
      xp: 20,
      salud: 50,
      entrenamiento: 1,
      equipo: {},
    },
    inventario: { oro: 50, objetos: {} },
    mundo: null,
  };
  const m = migrar(v2);
  assert.equal(m.ok, true);
  assert.equal(m.migradoDesde, 2);
  assert.equal(m.datos.esquema, 3);
  assert.equal(m.datos.nimbu.especie, 'nimbu_evo');
  assert.deepEqual(m.datos.nimbu.habilidadesAprendidas, []);
  assert.deepEqual(m.datos.nimbu.habilidadesRechazadas, []);
  assert.deepEqual(m.datos.nimbu.evoluciones, []);
  const p = sanearPartida(m.datos);
  assert.equal(p.esquema, 3);
  assert.equal(p.nimbu.especie, 'nimbu_evo');
  assert.deepEqual(p.nimbu.habilidades, habilidadesBase('nimbu_evo'));
  assert.ok(p.nimbu.salud <= atributosNimbu(p).saludMax);
  const v2nimbu = migrar({ esquema: 2, nimbu: { nombre: 'Nimbu', nivel: 3 }, inventario: { oro: 5, objetos: {} } });
  const pn = sanearPartida(v2nimbu.datos);
  assert.equal(pn.nimbu.especie, 'nimbu');
  assert.equal(pn.nimbu.habilidades.length, 4);
});

prueba('especie de compañero inválida en el guardado cae a Nimbu', () => {
  const p = crearPartidaInicial();
  p.nimbu.especie = 'ignis';
  p.nimbu.nombre = 'Nimbu';
  const s = sanearPartida(p);
  assert.equal(s.nimbu.especie, 'nimbu');
  assert.equal(s.nimbu.nombre, 'Nimbu');
  const p2 = crearPartidaInicial();
  p2.nimbu.especie = 'nimbu_evo';
  p2.nimbu.nombre = 'Chispa';
  const s2 = sanearPartida(p2);
  assert.equal(s2.nimbu.especie, 'nimbu_evo');
  assert.equal(s2.nimbu.nombre, 'Chispa', 'el mote personalizado se conserva');
});

prueba('assets de Nimbu radiante: manifiesto v2 (26 animaciones, 287 PNG), retrato y avatar', () => {
  const base = new URL('../assets/criaturas/nimbu_evo/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8'));
  assert.equal(manifest.version, 2);
  const animaciones = Object.keys(manifest.animations);
  assert.equal(animaciones.length, 26);
  let frames = 0;
  for (const nombre of animaciones) {
    const anim = manifest.animations[nombre];
    assert.ok(Array.isArray(anim.frames) && anim.frames.length > 0, `${nombre} sin frames`);
    for (const frame of anim.frames) {
      frames += 1;
      assert.ok(existsSync(new URL(frame.file, base)), `falta ${frame.file}`);
    }
  }
  assert.equal(frames, 287);
  for (const archivo of ['retrato.webp', 'retrato_feliz.webp', 'avatar.webp']) {
    assert.ok(existsSync(new URL(archivo, base)), `falta ${archivo}`);
  }
  const evo = obtenerEspecie('nimbu_evo');
  assert.equal(evo.esEvolucion, true);
  assert.equal(evo.companero, true);
  assert.equal(new URL(`../${evo.sprite}`, import.meta.url).pathname.endsWith('/assets/criaturas/nimbu_evo/manifest.json'), true);
  assert.ok(existsSync(new URL(`../${evo.retrato}`, import.meta.url)));
  assert.ok(existsSync(new URL(`../${evo.retratoFeliz}`, import.meta.url)));
  assert.ok(existsSync(new URL(`../${evo.avatar}`, import.meta.url)));
  assert.equal(evo.retratoRespaldo, 'assets/criaturas/nimbu/retrato.webp');
  assert.equal(evo.avatarRespaldo, 'assets/criaturas/nimbu/avatar.webp');
});

prueba('assets de Nimbu abisal y Nimbu glacial: manifiestos, 287 PNG, retratos y cadena creciente', () => {
  const esperados = [
    ['nimbu_evo2', 2, 'Nimbu abisal', 30, 'nimbu_evo'],
    ['nimbu_evo_final', 3, 'Nimbu glacial', 60, 'nimbu_evo2'],
  ];
  for (const [id, version, nombre, nivelBase, evolucionaDe] of esperados) {
    const base = new URL(`../assets/criaturas/${id}/`, import.meta.url);
    const manifest = JSON.parse(readFileSync(new URL('manifest.json', base), 'utf8'));
    assert.equal(manifest.version, version, `${id}: versión del manifiesto`);
    const animaciones = Object.keys(manifest.animations);
    assert.equal(animaciones.length, 26, `${id}: animaciones`);
    let frames = 0;
    for (const clave of animaciones) {
      const anim = manifest.animations[clave];
      assert.ok(Array.isArray(anim.frames) && anim.frames.length > 0, `${id}/${clave} sin frames`);
      for (const frame of anim.frames) {
        frames += 1;
        assert.ok(existsSync(new URL(frame.file, base)), `falta ${id}/${frame.file}`);
      }
    }
    assert.equal(frames, 287, `${id}: PNG`);
    for (const archivo of ['retrato.webp', 'retrato_feliz.webp', 'avatar.webp']) {
      assert.ok(existsSync(new URL(archivo, base)), `falta ${id}/${archivo}`);
    }
    const especie = obtenerEspecie(id);
    assert.equal(especie.nombre, nombre);
    assert.equal(especie.nivelBase, nivelBase);
    assert.equal(especie.esEvolucion, true);
    assert.equal(especie.companero, true);
    assert.equal(especie.evolucionaDe, evolucionaDe);
    assert.equal(especie.sprite, `assets/criaturas/${id}/manifest.json`);
    assert.equal(especie.retrato, `assets/criaturas/${id}/retrato.webp`);
    assert.equal(especie.retratoFeliz, `assets/criaturas/${id}/retrato_feliz.webp`);
    assert.equal(especie.avatar, `assets/criaturas/${id}/avatar.webp`);
    assert.ok(existsSync(new URL(`../${especie.retrato}`, import.meta.url)));
    assert.ok(existsSync(new URL(`../${especie.retratoFeliz}`, import.meta.url)));
    assert.ok(existsSync(new URL(`../${especie.avatar}`, import.meta.url)));
  }
  const evo2 = obtenerEspecie('nimbu_evo2');
  assert.equal(evo2.retratoRespaldo, 'assets/criaturas/nimbu_evo/retrato.webp');
  assert.equal(evo2.avatarRespaldo, 'assets/criaturas/nimbu_evo/avatar.webp');
  assert.equal(evo2.esEvolucionFinal, undefined);
  const final = obtenerEspecie('nimbu_evo_final');
  assert.equal(final.esEvolucionFinal, true);
  assert.equal(final.retratoRespaldo, 'assets/criaturas/nimbu_evo2/retrato.webp');
  assert.equal(final.avatarRespaldo, 'assets/criaturas/nimbu_evo2/avatar.webp');

  // Estadísticas y crecimiento estrictamente crecientes en toda la cadena.
  const cadena = ['nimbu', 'nimbu_evo', 'nimbu_evo2', 'nimbu_evo_final'].map((id) => obtenerEspecie(id));
  for (let i = 1; i < cadena.length; i++) {
    for (const clave of Object.keys(cadena[0].base)) {
      assert.ok(cadena[i].base[clave] > cadena[i - 1].base[clave], `${cadena[i].id}.base.${clave} debe crecer`);
      assert.ok(
        cadena[i].crecimiento[clave] > cadena[i - 1].crecimiento[clave],
        `${cadena[i].id}.crecimiento.${clave} debe crecer`
      );
    }
  }
});

prueba('evolución: un vídeo por salto, rutas, archivos presentes y CSS a pantalla completa', () => {
  assert.equal(EVOLUCIONES.nimbu.video, 'assets/animaciones/evolucion_nimbu.mp4');
  assert.equal(EVOLUCIONES.nimbu_evo.video, 'assets/animaciones/evolucion_nimbu_evo2.mp4');
  assert.equal(EVOLUCIONES.nimbu_evo2.video, 'assets/animaciones/evolucion_nimbu_final.mp4');
  assert.equal(RUTA_VIDEO_EVOLUCION, 'assets/animaciones/evolucion_nimbu.mp4');
  assert.equal(rutaVideoEvolucion('evolucion_nimbu_baja'), 'assets/animaciones/evolucion_nimbu.mp4');
  assert.equal(rutaVideoEvolucion('evolucion_nimbu_alta'), 'assets/animaciones/evolucion_nimbu_evo2.mp4');
  assert.equal(rutaVideoEvolucion('evolucion_nimbu_final'), 'assets/animaciones/evolucion_nimbu_final.mp4');
  assert.equal(rutaVideoEvolucion('inventada'), RUTA_VIDEO_EVOLUCION);
  assert.equal(rutaVideoEvolucion(), RUTA_VIDEO_EVOLUCION);
  assert.equal(obtenerEvolucionPorId('evolucion_nimbu_baja').hacia, 'nimbu_evo');
  assert.equal(obtenerEvolucionPorId('evolucion_nimbu_alta').hacia, 'nimbu_evo2');
  assert.equal(obtenerEvolucionPorId('evolucion_nimbu_final').hacia, 'nimbu_evo_final');
  assert.equal(obtenerEvolucionPorId('no_existe'), null);
  for (const ruta of [EVOLUCIONES.nimbu.video, EVOLUCIONES.nimbu_evo.video, EVOLUCIONES.nimbu_evo2.video]) {
    const archivo = new URL(`../${ruta}`, import.meta.url);
    assert.ok(existsSync(archivo), `falta ${ruta}`);
    assert.ok(statSync(archivo).size > 100000, `${ruta} es demasiado pequeño`);
  }
  const css = readFileSync(new URL('../css/estilo.css', import.meta.url), 'utf8');
  assert.match(css, /\.evolucion-video\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0;[^}]*object-fit:\s*contain;/s);
  const videoJs = readFileSync(new URL('../js/interfaz/evolucion_video.js', import.meta.url), 'utf8');
  assert.match(videoJs, /video\.setAttribute\('src', ruta\)/);
  assert.match(videoJs, /video\.load\(\)/);
  assert.match(videoJs, /requestFullscreen/);
});

prueba('admin: evolucionarYa recorre la cadena, devuelve evolución y especie y avisa en la forma final', () => {
  const p = crearPartidaInicial();
  const r1 = adminMotor.evolucionarYa(p);
  assert.equal(r1.ok, true);
  assert.equal(r1.hacia, 'nimbu_evo');
  assert.equal(r1.evolucion.id, 'evolucion_nimbu_baja');
  assert.equal(r1.evolucion.video, 'assets/animaciones/evolucion_nimbu.mp4');
  assert.equal(r1.especie.id, 'nimbu_evo');

  const r2 = adminMotor.evolucionarYa(p);
  assert.equal(r2.ok, true);
  assert.equal(r2.hacia, 'nimbu_evo2');
  assert.equal(r2.evolucion.id, 'evolucion_nimbu_alta');
  assert.equal(r2.evolucion.video, 'assets/animaciones/evolucion_nimbu_evo2.mp4');
  assert.equal(r2.especie.id, 'nimbu_evo2');
  assert.equal(p.nimbu.especie, 'nimbu_evo2');
  assert.equal(p.nimbu.nivel, 30);

  const r3 = adminMotor.evolucionarYa(p);
  assert.equal(r3.ok, true);
  assert.equal(r3.hacia, 'nimbu_evo_final');
  assert.equal(r3.evolucion.id, 'evolucion_nimbu_final');
  assert.equal(r3.evolucion.video, 'assets/animaciones/evolucion_nimbu_final.mp4');
  assert.equal(r3.especie.id, 'nimbu_evo_final');
  assert.equal(r3.especie.esEvolucionFinal, true);
  assert.equal(p.nimbu.especie, 'nimbu_evo_final');
  assert.equal(p.nimbu.nivel, 60);
  assert.equal(p.nimbu.salud, atributosNimbu(p).saludMax);

  const r4 = adminMotor.evolucionarYa(p);
  assert.equal(r4.ok, false);
  assert.match(r4.mensaje, /ya está en su forma final/);
  assert.equal(p.nimbu.especie, 'nimbu_evo_final');

  const principal = readFileSync(new URL('../js/principal.js', import.meta.url), 'utf8');
  assert.match(principal, /resultado\.evolucion && resultado\.evolucion\.video/);
  assert.match(principal, /reproducirEvolucionVideo\(\{ video, titulo \}\)/);
  const ficha = readFileSync(new URL('../js/interfaz/vista_ficha.js', import.meta.url), 'utf8');
  assert.match(ficha, /esEvolucionFinal \? 'forma final' : 'forma evolucionada'/);
  assert.match(ficha, /ya está en su \$\{forma\}/);
});

// ---------- Motor de animación y poses de combate ----------

const MANIFIESTO_NIMBU_EVO = JSON.parse(
  readFileSync(new URL('../assets/criaturas/nimbu_evo/manifest.json', import.meta.url), 'utf8')
);
const MANIFIESTO_NIMBU = JSON.parse(
  readFileSync(new URL('../assets/criaturas/nimbu/manifest.json', import.meta.url), 'utf8')
);

prueba('animación: obtenerAnimacion y duracionAnimacion leen el manifiesto', () => {
  assert.equal(obtenerAnimacion(null, 'x'), null);
  assert.equal(obtenerAnimacion(MANIFIESTO_NIMBU_EVO, 'no/existe'), null);
  assert.equal(obtenerAnimacion({ animations: { vacia: { frames: [] } } }, 'vacia'), null);
  const idle = obtenerAnimacion(MANIFIESTO_NIMBU_EVO, 'battle/back/idle');
  assert.ok(idle);
  assert.equal(duracionAnimacion(idle), 1200);
  assert.equal(duracionAnimacion(obtenerAnimacion(MANIFIESTO_NIMBU_EVO, 'battle/back/attack')), 900);
  assert.equal(duracionAnimacion(obtenerAnimacion(MANIFIESTO_NIMBU_EVO, 'battle/back/faint')), 990);
  assert.equal(duracionAnimacion(null), 0);
});

prueba('animación: cuadroEnTiempo avanza, hace bucle y marca el final', () => {
  const idle = obtenerAnimacion(MANIFIESTO_NIMBU_EVO, 'battle/back/idle');
  let cuadro = cuadroEnTiempo(idle, 0);
  assert.equal(cuadro.indice, 0);
  assert.equal(cuadro.terminada, false);
  cuadro = cuadroEnTiempo(idle, 150);
  assert.equal(cuadro.indice, 1);
  assert.equal(cuadro.inicioMs, 100);
  assert.equal(cuadro.finMs, 200);
  cuadro = cuadroEnTiempo(idle, 1200 + 150);
  assert.equal(cuadro.indice, 1, 'en bucle el tiempo se envuelve');
  const attack = obtenerAnimacion(MANIFIESTO_NIMBU_EVO, 'battle/back/attack');
  cuadro = cuadroEnTiempo(attack, 900 + 50);
  assert.equal(cuadro.indice, attack.frames.length - 1);
  assert.equal(cuadro.terminada, true);
  assert.equal(cuadro.tiempoLocal, 900);
  assert.equal(cuadroEnTiempo(idle, -40).indice, 0, 'tiempo negativo se queda en 0');
  assert.equal(cuadroEnTiempo(null, 10), null);
});

prueba('animación: animacionTrasTerminar respeta bucle, next y pose final', () => {
  assert.equal(animacionTrasTerminar(MANIFIESTO_NIMBU_EVO, 'battle/back/idle'), 'battle/back/idle');
  assert.equal(animacionTrasTerminar(MANIFIESTO_NIMBU_EVO, 'battle/back/attack'), 'battle/back/idle');
  assert.equal(animacionTrasTerminar(MANIFIESTO_NIMBU_EVO, 'battle/back/hurt'), 'battle/back/idle');
  assert.equal(animacionTrasTerminar(MANIFIESTO_NIMBU_EVO, 'battle/back/faint'), null);
  assert.equal(animacionTrasTerminar(MANIFIESTO_NIMBU_EVO, 'no/existe'), null);
});

prueba('animación: posicionCuadro y geometriaVista colocan el lienzo por offset', () => {
  const frame = obtenerAnimacion(MANIFIESTO_NIMBU_EVO, 'battle/back/idle').frames[0];
  const pos = posicionCuadro(frame, LIENZO_ANIMACION);
  assert.ok(Math.abs(pos.leftPct - (81 / 512) * 100) < 1e-9);
  assert.ok(Math.abs(pos.topPct - (50 / 512) * 100) < 1e-9);
  assert.ok(Math.abs(pos.widthPct - (350 / 512) * 100) < 1e-9);
  assert.ok(Math.abs(pos.heightPct - (410 / 512) * 100) < 1e-9);
  assert.equal(posicionCuadro({ offset: [0, 0] }), null);
  assert.equal(posicionCuadro(null), null);
  const geo = geometriaVista('ficha');
  assert.equal(geo.vista, VISTAS_ANIMACION.ficha);
  assert.ok(Math.abs(geo.aspectRatio - 378 / 420) < 1e-9);
  assert.ok(Math.abs(geo.lienzo.leftPct - (-68 / 378) * 100) < 1e-9);
  assert.ok(Math.abs(geo.lienzo.topPct - (-42 / 420) * 100) < 1e-9);
  assert.ok(Math.abs(geo.lienzo.widthPct - (512 / 378) * 100) < 1e-9);
  assert.ok(Math.abs(geo.lienzo.heightPct - (512 / 420) * 100) < 1e-9);
  assert.equal(geometriaVista({ x: 0, y: 0, w: 256, h: 256 }).lienzo.widthPct, 200);
  assert.equal(normalizarVista('desconocida'), VISTAS_ANIMACION.completo);
  assert.equal(normalizarVista({ x: 0, y: 0, w: 0, h: 10 }), VISTAS_ANIMACION.completo);
});

prueba('animación: rutaFrame resuelve las rutas relativas al manifiesto', () => {
  assert.equal(
    rutaFrame('assets/criaturas/nimbu_evo/manifest.json', 'sprites/battle/back/idle/000.png'),
    'assets/criaturas/nimbu_evo/sprites/battle/back/idle/000.png'
  );
  assert.equal(
    rutaFrame('assets/criaturas/nimbu_evo/manifest.json', './sprites/a.png'),
    'assets/criaturas/nimbu_evo/sprites/a.png'
  );
  assert.equal(rutaFrame('', 'x.png'), 'x.png');
});

prueba('animación: los manifiestos incluyen las poses de combate que usa la vista', () => {
  for (const pose of ['idle', 'attack', 'guard', 'hurt', 'faint', 'victory']) {
    assert.ok(obtenerAnimacion(MANIFIESTO_NIMBU_EVO, `battle/back/${pose}`), `nimbu_evo sin battle/back/${pose}`);
    assert.ok(obtenerAnimacion(MANIFIESTO_NIMBU_EVO, `battle/front/${pose}`), `nimbu_evo sin battle/front/${pose}`);
    assert.ok(obtenerAnimacion(MANIFIESTO_NIMBU, `battle/back/${pose}`), `nimbu sin battle/back/${pose}`);
  }
  assert.equal(VISTAS_ANIMACION.combateAliado.w, 420);
  assert.equal(VISTAS_ANIMACION.combateEnemigo.w, 446);
});

prueba('animación de combate: ataque, daño, guardia, escudo y consumibles', () => {
  const base = {
    nombreAliado: 'Nimbu',
    nombreEnemigo: 'Vorak',
    nombresObjetos: ['Baya vital', 'Elixir de energía'],
  };
  let plan = accionesCombateAnimacion(
    [{ texto: 'Nimbu usa Chorro inflige 12 de daño a Vorak (20/40).' }],
    base
  );
  assert.deepEqual(plan, { aliado: ['attack'], enemigo: ['hurt'], mantener: false });
  plan = accionesCombateAnimacion(
    [{ texto: 'Vorak usa Latigazo inflige 7 de daño a Nimbu (30/50).' }],
    base
  );
  assert.deepEqual(plan, { aliado: ['hurt'], enemigo: ['attack'], mantener: false });
  plan = accionesCombateAnimacion([{ texto: 'Nimbu se protege (daño recibido reducido este turno).' }], base);
  assert.deepEqual(plan.aliado, ['guard']);
  plan = accionesCombateAnimacion([{ texto: 'Nimbu usa Velo bruma (−40% de daño durante 3 turnos).' }], base);
  assert.deepEqual(plan.aliado, ['guard']);
  plan = accionesCombateAnimacion([{ texto: 'Nimbu usa Baya vital: +35 salud.' }], base);
  assert.deepEqual(plan, { aliado: [], enemigo: [], mantener: false });
});

prueba('animación de combate: fallo, estado, veneno y poses repetidas', () => {
  const base = {
    nombreAliado: 'Nimbu',
    nombreEnemigo: 'Vorak',
    nombresObjetos: ['Baya vital'],
  };
  let plan = accionesCombateAnimacion(
    [
      { texto: 'Nimbu usa Chorro... ¡y falla!' },
      { texto: 'Vorak usa Esporas: Nimbu sufre ralentizacion.' },
      { texto: 'Nimbu sufre 3 de daño por veneno (10/50).' },
      { texto: 'Nimbu sufre 3 de daño por veneno (7/50).' },
    ],
    base
  );
  assert.deepEqual(plan.aliado, ['attack', 'hurt']);
  assert.deepEqual(plan.enemigo, ['attack']);
  plan = accionesCombateAnimacion(
    [
      { texto: 'Nimbu usa Chorro inflige 9 de daño a Vorak (11/40).' },
      { texto: 'Vorak sufre 2 de daño por quemadura (9/40).' },
    ],
    base
  );
  assert.deepEqual(plan.enemigo, ['hurt']);
  plan = accionesCombateAnimacion(
    [
      { texto: '¡Comienza el combate: Nimbu (nvl 1) contra Vorak (nvl 1)!' },
      { texto: 'Nimbu actúa por su cuenta.' },
      { texto: 'Nimbu duda y pierde el turno.' },
      {},
      null,
    ],
    base
  );
  assert.deepEqual(plan, { aliado: [], enemigo: [], mantener: false });
});

prueba('animación de combate: victoria, victoria pírrica, derrota y huida', () => {
  const base = { nombreAliado: 'Nimbu', nombreEnemigo: 'Vorak' };
  let plan = accionesCombateAnimacion([], {
    ...base,
    terminado: true,
    resultado: 'victoria',
    aliadoVivo: true,
    enemigoVivo: false,
  });
  assert.deepEqual(plan, { aliado: ['victory'], enemigo: ['hurt', 'faint'], mantener: true });
  plan = accionesCombateAnimacion([], {
    ...base,
    terminado: true,
    resultado: 'victoria',
    aliadoVivo: false,
    enemigoVivo: false,
  });
  assert.deepEqual(plan, { aliado: ['faint'], enemigo: ['hurt', 'faint'], mantener: true });
  plan = accionesCombateAnimacion([], {
    ...base,
    terminado: true,
    resultado: 'derrota',
    aliadoVivo: false,
    enemigoVivo: true,
  });
  assert.deepEqual(plan, { aliado: ['hurt', 'faint'], enemigo: ['victory'], mantener: true });
  plan = accionesCombateAnimacion([], {
    ...base,
    terminado: true,
    resultado: 'huida',
    aliadoVivo: true,
    enemigoVivo: true,
  });
  assert.deepEqual(plan, { aliado: [], enemigo: [], mantener: false });
});

// =====================================================================
// Música de fondo
// =====================================================================

grupo('Música de fondo');

function audioMusicaFalso(ruta) {
  return {
    ruta,
    loop: false,
    preload: '',
    volume: 1,
    currentTime: 0,
    paused: true,
    reproducciones: 0,
    pausas: 0,
    rechazar: false,
    play() {
      this.reproducciones += 1;
      if (this.rechazar) {
        const error = new Error('NotAllowedError');
        return {
          then() {
            return {
              catch(manejador) {
                manejador(error);
                return { catch() {} };
              },
            };
          },
        };
      }
      this.paused = false;
      return undefined;
    },
    pause() {
      this.pausas += 1;
      this.paused = true;
    },
  };
}

function eventosMusicaFalsos() {
  const oyentes = new Map();
  return {
    addEventListener(tipo, fn) {
      if (!oyentes.has(tipo)) oyentes.set(tipo, new Set());
      oyentes.get(tipo).add(fn);
    },
    removeEventListener(tipo, fn) {
      if (oyentes.has(tipo)) oyentes.get(tipo).delete(fn);
    },
    disparar(tipo) {
      for (const fn of [...(oyentes.get(tipo) || [])]) fn();
    },
    total() {
      let n = 0;
      for (const conjunto of oyentes.values()) n += conjunto.size;
      return n;
    },
  };
}

function entornoMusica({ rechazar = false } = {}) {
  const audios = [];
  const eventos = eventosMusicaFalsos();
  const control = iniciarMusicaFondo({
    crearAudio: (ruta) => {
      const audio = audioMusicaFalso(ruta);
      audio.rechazar = rechazar;
      audios.push(audio);
      return audio;
    },
    destinoEventos: eventos,
    duracionFundido: 0,
  });
  return { control, audios, eventos, normal: audios[0], combate: audios[1] };
}

prueba('música: pistas, volúmenes y archivos MP3 presentes', () => {
  assert.equal(RUTA_MUSICA, 'assets/audio/the_abandoned_pet.mp3');
  assert.equal(RUTA_MUSICA_COMBATE, 'assets/audio/gentle_urgency.mp3');
  assert.ok(VOLUMEN_MUSICA > 0 && VOLUMEN_MUSICA <= 0.2);
  assert.ok(VOLUMEN_COMBATE >= VOLUMEN_MUSICA && VOLUMEN_COMBATE <= 0.3);
  for (const ruta of [RUTA_MUSICA, RUTA_MUSICA_COMBATE]) {
    const completa = new URL(`../${ruta}`, import.meta.url);
    assert.ok(existsSync(completa), `falta ${ruta}`);
    assert.ok(statSync(completa).size > 1_000_000, `${ruta} es demasiado pequeño`);
  }
});

prueba('música: sin Audio devuelve un control inerte seguro', () => {
  const control = iniciarMusicaFondo();
  assert.equal(control.activa, false);
  assert.equal(control.bloqueada, true);
  assert.equal(control.modo, 'normal');
  control.ponerModo('combate');
  assert.equal(control.modo, 'combate');
  control.parar();
  control.ponerVolumen(0.5);
});

prueba('música: crea las dos pistas en bucle y arranca The Abandoned Pet', () => {
  const { control, audios, eventos, normal, combate } = entornoMusica();
  assert.equal(audios.length, 2);
  assert.equal(normal.ruta, RUTA_MUSICA);
  assert.equal(combate.ruta, RUTA_MUSICA_COMBATE);
  assert.equal(normal.loop, true);
  assert.equal(combate.loop, true);
  assert.equal(normal.preload, 'auto');
  assert.equal(normal.volume, VOLUMEN_MUSICA);
  assert.equal(combate.volume, VOLUMEN_COMBATE);
  assert.equal(normal.reproducciones, 1);
  assert.equal(combate.reproducciones, 0);
  assert.equal(normal.paused, false);
  assert.equal(combate.paused, true);
  assert.equal(control.modo, 'normal');
  assert.equal(control.activa, true);
  assert.equal(control.bloqueada, false);
  assert.equal(eventos.total(), 0);
});

prueba('música: si el navegador bloquea el autoplay arranca con el primer gesto', () => {
  const { control, normal, eventos } = entornoMusica({ rechazar: true });
  assert.equal(control.activa, false);
  assert.equal(control.bloqueada, true);
  assert.equal(normal.paused, true);
  assert.equal(eventos.total(), 3);
  normal.rechazar = false;
  eventos.disparar('pointerdown');
  assert.equal(normal.reproducciones, 2);
  assert.equal(normal.paused, false);
  assert.equal(control.activa, true);
  assert.equal(control.bloqueada, false);
  assert.equal(eventos.total(), 0);
});

prueba('música: el combate pone Gentle Urgency y al cerrar vuelve a The Abandoned Pet', () => {
  const { control, normal, combate, eventos } = entornoMusica();
  control.ponerModo('combate');
  assert.equal(control.modo, 'combate');
  assert.equal(control.activa, true);
  assert.equal(normal.paused, true);
  assert.equal(normal.volume, 0);
  assert.equal(combate.paused, false);
  assert.equal(combate.volume, VOLUMEN_COMBATE);
  assert.equal(combate.reproducciones, 1);
  combate.currentTime = 12;
  control.ponerModo('normal');
  assert.equal(control.modo, 'normal');
  assert.equal(control.activa, true);
  assert.equal(combate.paused, true);
  assert.equal(combate.volume, 0);
  assert.equal(normal.paused, false);
  assert.equal(normal.volume, VOLUMEN_MUSICA);
  assert.equal(normal.reproducciones, 2);
  assert.equal(eventos.total(), 0);
  control.ponerModo('combate');
  assert.equal(combate.currentTime, 0);
  assert.equal(combate.reproducciones, 2);
  assert.equal(normal.paused, true);
});

prueba('música: bloqueada cambia de pista y al desbloquearse suena la del modo activo', () => {
  const { control, normal, combate, eventos } = entornoMusica({ rechazar: true });
  control.ponerModo('combate');
  assert.equal(control.modo, 'combate');
  assert.equal(control.activa, false);
  assert.equal(control.bloqueada, true);
  assert.equal(normal.paused, true);
  assert.equal(combate.paused, true);
  assert.equal(eventos.total(), 3);
  normal.rechazar = false;
  combate.rechazar = false;
  eventos.disparar('keydown');
  assert.equal(normal.paused, true);
  assert.equal(combate.paused, false);
  assert.equal(combate.volume, VOLUMEN_COMBATE);
  assert.equal(control.activa, true);
  assert.equal(eventos.total(), 0);
});

prueba('música: parar pausa ambas pistas, quita escuchas y bloquea cambios', () => {
  const { control, normal, combate, eventos } = entornoMusica({ rechazar: true });
  control.parar();
  assert.equal(eventos.total(), 0);
  assert.equal(normal.paused, true);
  assert.equal(combate.paused, true);
  assert.equal(control.activa, false);
  control.ponerModo('combate');
  assert.equal(control.modo, 'normal');
  assert.equal(combate.reproducciones, 0);
});

prueba('música: alternar rápido deja solo la pista del modo activo sonando', () => {
  const { control, normal, combate } = entornoMusica();
  control.ponerModo('combate');
  control.ponerModo('normal');
  control.ponerModo('combate');
  control.ponerModo('normal');
  assert.equal(control.modo, 'normal');
  assert.equal(normal.paused, false);
  assert.equal(combate.paused, true);
  assert.equal(normal.volume, VOLUMEN_MUSICA);
  assert.equal(combate.volume, 0);
});

prueba('música: ponerVolumen limita el volumen entre 0 y 1', () => {
  const { control, normal } = entornoMusica();
  control.ponerVolumen(0.3);
  assert.equal(normal.volume, 0.3);
  control.ponerVolumen(5);
  assert.equal(normal.volume, 1);
  control.ponerVolumen(-2);
  assert.equal(normal.volume, 0);
});

prueba('música: principal.js cambia de pista al abrir/cerrar combate y al cerrar sesión', () => {
  const codigo = readFileSync(new URL('../js/principal.js', import.meta.url), 'utf8');
  assert.match(codigo, /musicaFondo = iniciarMusicaFondo\(\)/);
  assert.match(
    codigo,
    /combateControl = abrirCombate[\s\S]{0,400}if \(musicaFondo\) musicaFondo\.ponerModo\('combate'\)/,
  );
  assert.match(
    codigo,
    /function cerrarCombate\(\) \{\s*if \(musicaFondo\) musicaFondo\.ponerModo\('normal'\)/,
  );
  const salir = codigo.slice(codigo.indexOf('async function nubeSalir'), codigo.indexOf('// Historial de eventos'));
  assert.match(salir, /if \(musicaFondo\) musicaFondo\.ponerModo\('normal'\)/);
});

prueba('mapa: calles nativas hasta zoom 19, tope 20 y sin barra de atribución', () => {
  const codigo = readFileSync(new URL('../js/mundo/mapa.js', import.meta.url), 'utf8');
  assert.match(codigo, /attributionControl: false/);
  assert.match(codigo, /World_Street_Map\/MapServer\/tile\/\{z\}\/\{y\}\/\{x\}/);
  assert.match(codigo, /maxNativeZoom: 19/);
  assert.match(codigo, /maxZoom: 20/);
  assert.doesNotMatch(codigo, /Light_Gray/);
  assert.doesNotMatch(codigo, /attribution:/);
  const css = readFileSync(new URL('../css/estilo.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /leaflet-control-attribution/);
  // Estética anime pastel: teselas suavizadas a grises claritos y beige pastel
  // muy claro con giro cálido, sin quemar luces (brillo <= 1) y sin volver al
  // gris plano.
  assert.match(
    css,
    /\.leaflet-tile-pane\s*\{\s*filter:\s*grayscale\(0?\.\d+\)\s+sepia\(0?\.\d+\)\s+saturate\(0?\.\d+\)\s+hue-rotate\(\d+deg\)\s+brightness\(0?\.\d+\)/
  );
  assert.doesNotMatch(css, /\.leaflet-tile-pane\s*\{[^}]*filter:\s*grayscale\(1\)/);
  assert.match(css, /#mapa \{[^}]*background:\s*#f6f1e7/);
});

prueba('combate: en la derrota se ve la animación y el resumen espera al botón Salir', () => {
  const codigo = readFileSync(new URL('../js/interfaz/vista_combate.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/estilo.css', import.meta.url), 'utf8');
  // La derrota no pinta el resultado de golpe: panel con aviso y botón Salir.
  assert.match(
    codigo,
    /function esperaSalidaDerrota\(\)\s*\{\s*return !!combate\.terminado && combate\.resultado === 'derrota' && !salidaConfirmada;/
  );
  assert.match(codigo, /inferior = esperaSalidaDerrota\(\) \? pintaDerrotaPendiente\(\) : pintaResultado\(\);/);
  assert.doesNotMatch(codigo, /if \(combate\.terminado\) \{\s*inferior = pintaResultado\(\);/);
  assert.match(codigo, /id="combate-salir" class="boton-salir-combate" type="button" data-accion-salida="1"/);
  // Pulsar Salir confirma la salida y entonces sí se pinta el resumen.
  assert.match(codigo, /closest\('\[data-accion-salida\]'\)/);
  assert.match(codigo, /if \(esperaSalidaDerrota\(\)\) \{\s*salidaConfirmada = true;\s*render\(\);\s*\}/);
  // El panel y el botón siguen la estética de la app y laten muy despacio.
  assert.match(css, /\.panel-derrota \{[^}]*display: flex;/);
  assert.match(css, /\.boton-salir-combate \{[^}]*border-radius: 999px;[^}]*animation: salirPulso 2\.8s ease-in-out infinite;/);
  assert.match(css, /@keyframes salirPulso \{[^@]*50% \{[^}]*box-shadow:[^}]*rgba\(255, 236, 160, 0\.62\)/);
});

prueba('admin: niveles, evolución, objetos, oro y reinicio de Nimbu', () => {
  const p = crearPartidaInicial();
  assert.equal(p.nimbu.nivel, 1);
  assert.equal(adminMotor.subirNivel(p, 9).ok, true);
  assert.equal(p.nimbu.nivel, 10);
  assert.equal(p.nimbu.puntosHabilidad, 9);
  assert.ok(p.nimbu.salud <= atributosNimbu(p).saludMax);
  assert.equal(adminMotor.evolucionarYa(p).ok, true);
  assert.equal(p.nimbu.especie, 'nimbu_evo');
  assert.equal(p.nimbu.salud, atributosNimbu(p).saludMax);
  const oroAntes = p.inventario.oro;
  assert.equal(adminMotor.darOro(p, 1000).ok, true);
  assert.equal(p.inventario.oro, oroAntes + 1000);
  adminMotor.darCatalogo(p, 'materiales', 10);
  for (const id of Object.keys(MATERIALES)) assert.ok((p.inventario.objetos[id] || 0) >= 10, id);
  adminMotor.darObjeto(p, 'baya_vital', 3);
  assert.ok((p.inventario.objetos.baya_vital || 0) >= 3);
  adminMotor.dejarAlBorde(p);
  assert.equal(p.nimbu.salud, 1);
  adminMotor.curarNimbu(p);
  assert.equal(p.nimbu.salud, atributosNimbu(p).saludMax);
  adminMotor.entrenarAlMaximo(p);
  assert.ok(p.nimbu.entrenamiento > 0);
  adminMotor.resetearNimbu(p);
  assert.equal(p.nimbu.nivel, 1);
  assert.equal(p.nimbu.especie, 'nimbu');
  adminMotor.ponerNivel(p, 500);
  assert.equal(p.nimbu.nivel, 100);
  assert.equal(adminMotor.subirNivel(p, 1).ok, false);
});

// =====================================================================
grupo('Criaturas 0.14.0, elementos, estados y habilidades');
// =====================================================================

prueba('catálogo 0.14.0: 9 elementos, 10 estados y 58 habilidades', () => {
  assert.deepEqual(ELEMENTOS, ['normal', 'planta', 'agua', 'roca', 'fuego', 'bruma', 'sombra', 'cristal', 'veneno']);
  assert.equal(ELEMENTOS.length, 9);
  assert.equal(Object.keys(ESTADOS).length, 10);
  for (const id of ['corrosion', 'evasion_reducida', 'sonda', 'ansia_abismo', 'enfado', 'agotado']) {
    assert.ok(ESTADOS[id], `falta estado ${id}`);
  }
  assert.equal(ESTADOS.corrosion.modDefensa, 0.7);
  assert.equal(ESTADOS.evasion_reducida.precisionBonusRival, 0.2);
  assert.equal(ESTADOS.sonda.precisionBonusRival, 0.1);
  assert.equal(ESTADOS.ansia_abismo.modDanio, 1.3);
  assert.equal(ESTADOS.ansia_abismo.roboVida, 0.25);
  assert.equal(ESTADOS.enfado.modDanio, 1.15);
  assert.equal(ESTADOS.agotado.modVelocidad, 0.5);
  assert.equal(Object.keys(HABILIDADES).length, 58);
  for (const id of [
    'saliva_corrosiva', 'laceracion', 'cargar_a_ciegas', 'ansia_del_abismo',
    'charco_de_consuelo', 'puchero_presurizado', 'punos_de_pataleta', 'marea_de_berrinche',
    'bigotes_de_sonda', 'estocada_de_rubi', 'refraccion_abisal', 'lluvia_de_esquirlas',
  ]) {
    assert.ok(obtenerHabilidad(id), `falta habilidad ${id}`);
  }
});

prueba('vorak, mopi y nerumi sustituyen a brizal, ondrino y cervalto', () => {
  for (const id of ['brizal', 'ondrino', 'cervalto']) {
    assert.equal(obtenerEspecie(id), null, `${id} debería estar retirada`);
  }
  for (const id of ['vorak', 'mopi', 'nerumi']) {
    const e = obtenerEspecie(id);
    assert.ok(e, `falta ${id}`);
    assert.ok(e.avatar && e.retrato && e.combate, `${id} sin avatar/retrato/combate`);
    assert.equal(existsSync(`assets/criaturas/${id}/avatar.webp`), true);
    assert.equal(existsSync(`assets/criaturas/${id}/retrato.webp`), true);
    assert.equal(existsSync(`assets/criaturas/${id}/combate.webp`), true);
    assert.ok(Array.isArray(e.zonasRespawn) && e.zonasRespawn.length > 0, `${id} sin zonasRespawn`);
    assert.ok(e.frecuencia && FRECUENCIAS[e.frecuencia.dia] && FRECUENCIAS[e.frecuencia.noche], `${id} sin frecuencia`);
  }
  assert.deepEqual(ENCUENTROS_PRUEBA, ['vorak', 'rocadrilo', 'mopi', 'nerumi']);
  assert.deepEqual(CRIATURAS_PRUEBA.map((c) => c.especieId), ['vorak', 'rocadrilo', 'mopi', 'nerumi']);
});

prueba('hábitats y zonas nuevas: especies por hábitat, pesos intactos y zonas de residencia', () => {
  assert.equal(ZONAS_HABITAT.length, 35);
  const nuevas = {
    barranco_de_la_sombra: 'pradera',
    masia_de_la_pea: 'pradera',
    ribera_acequia_mayor: 'agua',
    balsa_del_azud: 'agua',
    senda_rodanas: 'montana',
    pedrera_del_viento: 'montana',
  };
  for (const [id, habitat] of Object.entries(nuevas)) {
    const z = obtenerZona(id);
    assert.ok(z, `falta zona ${id}`);
    assert.equal(z.habitat, habitat);
  }
  const ids = (h) => ESPECIES_POR_HABITAT[h].map(([id]) => id);
  assert.deepEqual(ids('agua'), ['mopi', 'rocadrilo']);
  assert.deepEqual(ids('montana'), ['nerumi', 'pedregol', 'rocadrilo']);
  assert.deepEqual(ids('pradera'), ['vorak', 'nerumi']);
  assert.deepEqual(ids('bruma'), ['vorak']);
  assert.deepEqual({ ...PESOS_HABITAT }, { agua: 0.22, montana: 0.28, roca: 0.1, pradera: 0.34, fuego: 0.06 });
  for (const id of ['vorak', 'mopi', 'nerumi']) {
    const e = obtenerEspecie(id);
    for (const zid of e.zonasRespawn) {
      const z = obtenerZona(zid);
      assert.ok(z, `${id}: zona ${zid} inexistente`);
      assert.equal(z.habitat, e.habitat, `${id}: ${zid} no es de ${e.habitat}`);
    }
  }
});

prueba('frecuencia día/noche: factores y etiquetas por especie', () => {
  const vorak = obtenerEspecie('vorak');
  assert.equal(factorFrecuencia(vorak, 'dia'), 0.55);
  assert.equal(factorFrecuencia(vorak, 'noche'), 1.6);
  assert.equal(etiquetaFrecuencia(vorak, 'dia'), 'Baja');
  assert.equal(etiquetaFrecuencia(vorak, 'noche'), 'Alta');
  const mopi = obtenerEspecie('mopi');
  assert.equal(factorFrecuencia(mopi, 'dia'), 1.6);
  assert.equal(factorFrecuencia(mopi, 'noche'), 1.25);
  assert.equal(factorFrecuencia({}, 'dia'), 1);
  assert.equal(etiquetaFrecuencia(null, 'noche'), 'Media');
});

prueba('drops y materiales nuevos: diente de Vorak (18), piel pútrida (22), gotas evolutivas (30), cristal profundo (28)', () => {
  assert.equal(MATERIALES.diente_vorak.precio, 18);
  assert.equal(MATERIALES.piel_putrida.precio, 22);
  assert.equal(MATERIALES.gotas_evolutivas.precio, 30);
  assert.equal(MATERIALES.cristal_profundo.precio, 28);
  assert.deepEqual(DROPS.vorak, [
    { objeto: 'diente_vorak', probabilidad: 0.5 },
    { objeto: 'piel_putrida', probabilidad: 0.35 },
  ]);
  assert.deepEqual(DROPS.mopi, [{ objeto: 'gotas_evolutivas', probabilidad: 1 }]);
  assert.deepEqual(DROPS.nerumi, [{ objeto: 'cristal_profundo', probabilidad: 0.45 }]);
  const inv = crearInventario();
  assert.deepEqual(aplicarDrops(inv, 'vorak', () => 0.1), ['diente_vorak', 'piel_putrida']);
  assert.equal(cantidadObjeto(inv, 'diente_vorak'), 1);
  assert.deepEqual(aplicarDrops(crearInventario(), 'vorak', () => 0.99), []);
  assert.deepEqual(aplicarDrops(crearInventario(), 'mopi', () => 0.99), ['gotas_evolutivas']);
});

// =====================================================================
grupo('Ciclo día/noche y caché de encuentros');
// =====================================================================

prueba('periodoActual: día 07:00–21:59 y noche 22:00–06:59', () => {
  assert.equal(periodoActual(6), 'noche');
  assert.equal(periodoActual(7), 'dia');
  assert.equal(periodoActual(21), 'dia');
  assert.equal(periodoActual(22), 'noche');
  assert.equal(periodoActual(23), 'noche');
  assert.equal(periodoActual(0), 'noche');
  assert.equal(normalizarPeriodo('noche'), 'noche');
  assert.equal(normalizarPeriodo('otra'), 'dia');
  assert.equal(normalizarPeriodo(undefined), 'dia');
});

prueba('encuentros de día y noche: semilla _noche distinta y zonas de residencia respetadas', () => {
  const dia = generarEncuentrosDelDia('2026-12-19', BASE, { nivelJugador: 5 });
  const dia2 = generarEncuentrosDelDia('2026-12-19', BASE, { nivelJugador: 5, periodo: 'dia' });
  const noche = generarEncuentrosDelDia('2026-12-19', BASE, { nivelJugador: 5, periodo: 'noche' });
  assert.equal(dia.periodo, 'dia');
  assert.equal(noche.periodo, 'noche');
  assert.deepEqual(dia.encuentros, dia2.encuentros);
  assert.equal(dia.semilla, dia2.semilla);
  assert.notEqual(dia.semilla, noche.semilla);
  assert.notDeepEqual(dia.encuentros, noche.encuentros);
  assert.ok(noche.encuentros.every((e) => e.periodo === 'noche'));
  assert.ok(dia.encuentros.every((e) => e.periodo === 'dia'));
  for (const generacion of [dia, noche]) {
    for (const e of generacion.encuentros) {
      const especie = obtenerEspecie(e.especieId);
      assert.ok(especie, `${e.especieId} inexistente`);
      const zona = obtenerZona(e.zonaId);
      assert.ok(zona, `${e.zonaId} inexistente`);
      assert.equal(zona.habitat, e.habitat);
      // zonasRespawn restringe las zonas dentro de los hábitats donde la especie
      // tiene residencia (Nerumi en montaña). En hábitats secundarios sin zona de
      // residencia (Nerumi en pradera, igual que Cervalto en 0.13) se usan las
      // zonas de ese hábitat.
      const residenciaEnHabitat = (especie.zonasRespawn || []).filter((id) => {
        const z = obtenerZona(id);
        return z && z.habitat === e.habitat;
      });
      if (residenciaEnHabitat.length) {
        assert.ok(especie.zonasRespawn.includes(e.zonaId), `${e.especieId} en zona fuera de residencia ${e.zonaId}`);
      }
    }
  }
});

prueba('elegirEspecieDeHabitat respeta el hábitat y sus pesos', () => {
  assert.equal(elegirEspecieDeHabitat(() => 0, 'bruma', 'dia'), 'vorak');
  assert.equal(elegirEspecieDeHabitat(() => 0, 'bruma', 'noche'), 'vorak');
  assert.equal(elegirEspecieDeHabitat(() => 0, 'agua', 'dia'), 'mopi');
  assert.equal(elegirEspecieDeHabitat(() => 0.99, 'agua', 'dia'), 'rocadrilo');
  assert.equal(elegirEspecieDeHabitat(() => 0, 'montana', 'dia'), 'nerumi');
  assert.equal(elegirEspecieDeHabitat(() => 0.99, 'montana', 'dia'), 'rocadrilo');
  assert.equal(elegirEspecieDeHabitat(() => 0, 'pradera', 'dia'), 'vorak');
  assert.equal(elegirEspecieDeHabitat(() => 0, 'inexistente', 'dia'), null);
});

prueba('caché del mundo día/noche: regenera al cambiar de periodo y conserva visto/derrotado por id', () => {
  const dia = actualizarEncuentrosDelMundo({ fecha: '', encuentros: [], centro: null }, '2026-12-19', BASE, { nivelJugador: 5, periodo: 'dia' });
  assert.equal(dia.regenerado, true);
  assert.equal(dia.mundo.periodo, 'dia');
  const misma = actualizarEncuentrosDelMundo(dia.mundo, '2026-12-19', BASE, { nivelJugador: 5, periodo: 'dia' });
  assert.equal(misma.regenerado, false);
  assert.equal(misma.mundo, dia.mundo);
  const nocheGen = generarEncuentrosDelDia('2026-12-19', BASE, { nivelJugador: 5, periodo: 'noche' });
  const objetivo = nocheGen.encuentros[0];
  const cache = { ...dia.mundo, encuentros: [...dia.mundo.encuentros, { ...objetivo, visto: true, derrotado: true, periodo: 'dia' }] };
  const cambio = actualizarEncuentrosDelMundo(cache, '2026-12-19', BASE, { nivelJugador: 5, periodo: 'noche' });
  assert.equal(cambio.regenerado, true);
  assert.equal(cambio.mundo.periodo, 'noche');
  const conservado = cambio.mundo.encuentros.find((e) => e.id === objetivo.id);
  assert.ok(conservado);
  assert.equal(conservado.visto, true);
  assert.equal(conservado.derrotado, true);
  const noche2 = actualizarEncuentrosDelMundo(cambio.mundo, '2026-12-19', BASE, { nivelJugador: 5, periodo: 'noche' });
  assert.equal(noche2.regenerado, false);
});

prueba('regresión 0.14.0: caché vieja con brizal/ondrino/cervalto se regenera con especies actuales', () => {
  const vieja = {
    fecha: '2026-12-19',
    encuentros: [
      { id: '2026-12-19_01_brizal', especieId: 'brizal', nombre: 'Brizal', lat: 39.57, lng: -0.62, nivel: 3 },
      { id: '2026-12-19_02_ondrino', especieId: 'ondrino', nombre: 'Ondrino', lat: 39.57, lng: -0.62, nivel: 3 },
    ],
    centro: null,
  };
  const r = actualizarEncuentrosDelMundo(vieja, '2026-12-19', BASE, { nivelJugador: 5, periodo: 'dia' });
  assert.equal(r.regenerado, true, 'una caché sin periodo y con especies retiradas no es válida');
  assert.equal(r.mundo.encuentros.length, NUM_ENCUENTROS);
  assert.ok(r.mundo.encuentros.every((e) => obtenerEspecie(e.especieId)), 'todas las especies existen');
  assert.ok(r.mundo.encuentros.every((e) => !['brizal', 'ondrino', 'cervalto'].includes(e.especieId)));
  const sinPeriodo = {
    fecha: '2026-12-19',
    encuentros: [{ id: 'x', especieId: 'rocadrilo', nombre: 'Rocadrilo', lat: 39.57, lng: -0.62, nivel: 3 }],
    centro: null,
  };
  assert.equal(actualizarEncuentrosDelMundo(sinPeriodo, '2026-12-19', BASE, { nivelJugador: 5 }).regenerado, true);
});

prueba('saneo de partida: descarta encuentros de especies retiradas y fija el nombre canónico', () => {
  const p = sanearPartida({
    mundo: {
      periodo: 'noche',
      encuentros: [
        { id: 'x1', especieId: 'brizal', nombre: 'Brizal', lat: 39.57, lng: -0.62, nivel: 2, periodo: 'dia' },
        { id: 'x2', especieId: 'rocadrilo', nombre: 'Nombre falso', lat: 39.57, lng: -0.62, nivel: 2, periodo: 'dia' },
      ],
    },
  });
  assert.equal(p.mundo.periodo, 'noche');
  assert.equal(p.mundo.encuentros.length, 1);
  assert.equal(p.mundo.encuentros[0].especieId, 'rocadrilo');
  assert.equal(p.mundo.encuentros[0].nombre, 'Rocadrilo');
  assert.equal(p.mundo.encuentros[0].periodo, 'dia');
});

// =====================================================================
grupo('Mecánicas nuevas de combate (0.14.0)');
// =====================================================================

prueba('Refracción Abisal: escudo 25% y reflejo del 35% solo ante daño especial', () => {
  const nerumi = crearCombatiente({ especie: 'nerumi', nivel: 20, esJugador: true });
  const combate = crearCombate({ aliado: nerumi, enemigo: crearCombatiente({ especie: 'nimbu', nivel: 5 }) });
  ejecutarTurno(combate, { tipo: 'habilidad', habilidadId: 'refraccion_abisal' }, () => 0.5);
  assert.equal(nerumi.escudoReduccion, 0.25);
  assert.equal(nerumi.escudoRefleja, 0.35);
  assert.ok(nerumi.escudoTurnos >= 1 && nerumi.escudoTurnos <= 2);
  assert.ok(combate.registro.some((r) => r.texto.includes('refleja un 35% del daño especial')));

  const ner2 = crearCombatiente({ especie: 'nerumi', nivel: 20, esJugador: true });
  const eneEsp = crearCombatiente({ especie: 'mopi', nivel: 20, habilidades: ['golpe_basico', 'puchero_presurizado'] });
  const c2 = crearCombate({ aliado: ner2, enemigo: eneEsp });
  ner2.escudoTurnos = 2; ner2.escudoReduccion = 0.25; ner2.escudoRefleja = 0.35;
  ejecutarTurno(c2, { tipo: 'guardia' }, () => 0.5);
  assert.equal(esDanioEspecial(obtenerHabilidad('puchero_presurizado')), true);
  assert.ok(c2.registro.some((r) => r.texto.includes('La refracción de Nerumi inflige')), 'debe reflejar el daño especial');

  const ner3 = crearCombatiente({ especie: 'nerumi', nivel: 20, esJugador: true });
  const eneFis = crearCombatiente({ especie: 'mopi', nivel: 20, habilidades: ['golpe_basico'] });
  const c3 = crearCombate({ aliado: ner3, enemigo: eneFis });
  ner3.escudoTurnos = 2; ner3.escudoReduccion = 0.25; ner3.escudoRefleja = 0.35;
  ejecutarTurno(c3, { tipo: 'guardia' }, () => 0.5);
  assert.ok(!c3.registro.some((r) => r.texto.includes('La refracción de Nerumi inflige')), 'el golpe físico no se refleja');
});

prueba('Estocada de Rubí: ignora 35% de defensa y la mitad de guardia/escudo', () => {
  const ner = crearCombatiente({ especie: 'nerumi', nivel: 10 });
  const objetivo = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  const hb = obtenerHabilidad('golpe_basico');
  const est = obtenerHabilidad('estocada_de_rubi');
  assert.equal(calcularDanio(ner, objetivo, hb, rngMedio), 70);
  assert.equal(calcularDanio(ner, objetivo, est, rngMedio), 107);
  const conGuardia = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  conGuardia.guardia = true;
  assert.equal(calcularDanio(ner, conGuardia, hb, rngMedio), 35);
  assert.equal(calcularDanio(ner, conGuardia, est, rngMedio), 80);
  const conEscudo = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  conEscudo.escudoTurnos = 2; conEscudo.escudoReduccion = 0.25;
  assert.equal(calcularDanio(ner, conEscudo, hb, rngMedio), 53);
  assert.equal(calcularDanio(ner, conEscudo, est, rngMedio), 94);
});

prueba('Corrosión reduce la defensa al 70% y aumenta el daño recibido', () => {
  const atacante = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const sano = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  const corroido = crearCombatiente({ especie: 'nimbu', nivel: 10, estados: [{ id: 'corrosion', turnos: 3 }] });
  assert.equal(calcularDanio(atacante, sano, obtenerHabilidad('golpe_basico'), rngMedio), 22);
  assert.equal(calcularDanio(atacante, corroido, obtenerHabilidad('golpe_basico'), rngMedio), 28);
  assert.equal(obtenerHabilidad('saliva_corrosiva').aplicaEstado.id, 'corrosion');
  assert.equal(obtenerHabilidad('saliva_corrosiva').aplicaEstado.probabilidad, 0.85);
});

prueba('Laceración: crítico x1,5 con 15% base y +25% si el rival tiene un estado negativo', () => {
  const vorak = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const sano = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  const envenenado = crearCombatiente({ especie: 'nimbu', nivel: 10, estados: [{ id: 'veneno', turnos: 2 }] });
  const lac = obtenerHabilidad('laceracion');
  assert.equal(lac.critico.probabilidad, 0.15);
  assert.equal(lac.critico.multiplicador, 1.5);
  assert.equal(lac.critico.bonusEstadoNegativo, 0.25);
  assert.equal(calcularDanio(vorak, sano, lac, rngSeq([0.5, 0.5, 0.3])), 28);
  assert.equal(calcularDanio(vorak, envenenado, lac, rngSeq([0.5, 0.5, 0.3])), 42);
  assert.equal(calcularDanio(vorak, sano, lac, rngSeq([0.5, 0.5, 0.1])), 42);
  const enfadado = crearCombatiente({ especie: 'nimbu', nivel: 10, estados: [{ id: 'enfado', turnos: 2 }] });
  assert.equal(calcularDanio(vorak, enfadado, lac, rngSeq([0.5, 0.5, 0.3])), 28, 'una mejora no es estado negativo');
});

prueba('Puños de Pataleta: dos golpes, +25% con más del 70% de salud y +25% con Enfado', () => {
  const objetivo = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  const punos = obtenerHabilidad('punos_de_pataleta');
  assert.equal(punos.golpes, 2);
  assert.deepEqual(punos.bonusVidaAlta, { umbral: 0.7, multiplicador: 1.25 });
  assert.deepEqual(punos.bonusEstado, { id: 'enfado', multiplicador: 1.25 });
  const sano = crearCombatiente({ especie: 'mopi', nivel: 10 });
  const sanoEnfadado = crearCombatiente({ especie: 'mopi', nivel: 10, estados: [{ id: 'enfado', turnos: 2 }] });
  const herido = crearCombatiente({ especie: 'mopi', nivel: 10 });
  herido.salud = Math.floor(herido.saludMax * 0.5);
  const heridoEnfadado = crearCombatiente({ especie: 'mopi', nivel: 10, estados: [{ id: 'enfado', turnos: 2 }] });
  heridoEnfadado.salud = Math.floor(heridoEnfadado.saludMax * 0.5);
  assert.equal(calcularDanio(sano, objetivo, punos, rngMedio), 15);
  assert.equal(calcularDanio(sanoEnfadado, objetivo, punos, rngMedio), 21);
  assert.equal(calcularDanio(herido, objetivo, punos, rngMedio), 12);
  assert.equal(calcularDanio(heridoEnfadado, objetivo, punos, rngMedio), 17);
  const mopi = crearCombatiente({ especie: 'mopi', nivel: 10, esJugador: true });
  const combate = crearCombate({ aliado: mopi, enemigo: crearCombatiente({ especie: 'nimbu', nivel: 10 }) });
  ejecutarTurno(combate, { tipo: 'habilidad', habilidadId: 'punos_de_pataleta' }, rngMedio);
  const golpes = combate.registro.filter((r) => r.texto.includes('Puños de Pataleta (golpe'));
  assert.equal(golpes.length, 2);
  assert.ok(golpes[0].texto.includes('golpe 1/2'));
  assert.ok(golpes[1].texto.includes('golpe 2/2'));
});

prueba('Lluvia de Esquirlas: golpea de 2 a 3 veces según rng', () => {
  const lluvia = obtenerHabilidad('lluvia_de_esquirlas');
  assert.deepEqual(lluvia.golpes, { min: 2, max: 3 });
  const contar = (valor) => {
    const ner = crearCombatiente({ especie: 'nerumi', nivel: 10, esJugador: true, habilidades: ['golpe_basico', 'lluvia_de_esquirlas'] });
    const combate = crearCombate({ aliado: ner, enemigo: crearCombatiente({ especie: 'nimbu', nivel: 30 }) });
    ejecutarTurno(combate, { tipo: 'habilidad', habilidadId: 'lluvia_de_esquirlas' }, () => valor);
    return combate.registro.filter((r) => r.texto.includes('Lluvia de Esquirlas (golpe')).length;
  };
  assert.equal(contar(0.2), 2);
  assert.equal(contar(0.6), 3);
});

prueba('Charco de Consuelo cura un 20% y quita quemadura; Marea de Berrinche deja Enfado y Agotado', () => {
  const mopi = crearCombatiente({ especie: 'mopi', nivel: 20, esJugador: true, estados: [{ id: 'quemadura', turnos: 3 }] });
  mopi.salud = 10;
  const combate = crearCombate({ aliado: mopi, enemigo: crearCombatiente({ especie: 'nimbu', nivel: 1 }) });
  const esperado = 10 + Math.round(mopi.saludMax * 0.2);
  ejecutarTurno(combate, { tipo: 'habilidad', habilidadId: 'charco_de_consuelo' }, () => 0.99);
  assert.equal(mopi.salud, esperado);
  assert.ok(!mopi.estados.some((e) => e.id === 'quemadura'));
  assert.ok(combate.registro.some((r) => r.texto.includes('Charco de Consuelo: +') && r.texto.includes('elimina quemadura')));

  const mopi2 = crearCombatiente({ especie: 'mopi', nivel: 10, esJugador: true });
  const c2 = crearCombate({ aliado: mopi2, enemigo: crearCombatiente({ especie: 'nimbu', nivel: 10 }) });
  ejecutarTurno(c2, { tipo: 'habilidad', habilidadId: 'marea_de_berrinche' }, () => 0.5);
  const ids = mopi2.estados.map((e) => e.id);
  assert.ok(ids.includes('enfado'));
  assert.ok(ids.includes('agotado'));
  const sano = crearCombatiente({ especie: 'mopi', nivel: 10 });
  const agotado = crearCombatiente({ especie: 'mopi', nivel: 10, estados: [{ id: 'agotado', turnos: 2 }] });
  assert.ok(calcularVelocidad(agotado) < calcularVelocidad(sano));
});

prueba('Ansia del Abismo: +30% de daño y roba un 25% de salud en el siguiente golpe físico', () => {
  const vorak = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const objetivo = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  const hb = obtenerHabilidad('golpe_basico');
  assert.equal(calcularDanio(vorak, objetivo, hb, rngMedio), 22);
  const conAnsia = crearCombatiente({ especie: 'vorak', nivel: 10, estados: [{ id: 'ansia_abismo', turnos: 3 }] });
  assert.equal(calcularDanio(conAnsia, objetivo, hb, rngMedio), 28);

  const actor = crearCombatiente({ especie: 'vorak', nivel: 20, esJugador: true });
  actor.salud = Math.floor(actor.saludMax / 2);
  actor.estados.push({ id: 'ansia_abismo', turnos: 3 });
  const combate = crearCombate({ aliado: actor, enemigo: crearCombatiente({ especie: 'nimbu', nivel: 1 }) });
  const antes = actor.salud;
  ejecutarTurno(combate, { tipo: 'habilidad', habilidadId: 'golpe_basico' }, () => 0.5);
  assert.ok(actor.salud > antes, 'debe recuperar salud con el golpe físico');
  assert.ok(combate.registro.some((r) => r.texto.includes('drena') && r.texto.includes('Ansia del Abismo')));
  assert.ok(!actor.estados.some((e) => e.id === 'ansia_abismo'), 'Ansia se consume tras el golpe físico');

  const actor2 = crearCombatiente({ especie: 'vorak', nivel: 20, esJugador: true, habilidades: ['golpe_basico', 'puchero_presurizado'] });
  actor2.salud = Math.floor(actor2.saludMax / 2);
  actor2.estados.push({ id: 'ansia_abismo', turnos: 3 });
  const combate2 = crearCombate({ aliado: actor2, enemigo: crearCombatiente({ especie: 'nimbu', nivel: 30 }) });
  ejecutarTurno(combate2, { tipo: 'habilidad', habilidadId: 'puchero_presurizado' }, () => 0.5);
  assert.ok(actor2.estados.some((e) => e.id === 'ansia_abismo'), 'Ansia no se consume con ataque especial');
  assert.ok(!combate2.registro.some((r) => r.texto.includes('drena')), 'no debe drenar con ataque especial');
  const h = obtenerHabilidad('ansia_del_abismo');
  assert.equal(h.tipo, 'soporte');
  assert.equal(h.efecto.estadoId, 'ansia_abismo');
});

prueba('precisión efectiva: Evasión reducida (+20%), Sonda (+10%) y Cargar a Ciegas se autoaplica el estado', () => {
  const actor = crearCombatiente({ especie: 'vorak', nivel: 10 });
  const sano = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  const evadido = crearCombatiente({ especie: 'nimbu', nivel: 10, estados: [{ id: 'evasion_reducida', turnos: 2 }] });
  const sonda = crearCombatiente({ especie: 'nimbu', nivel: 10, estados: [{ id: 'sonda', turnos: 2 }] });
  const cargar = obtenerHabilidad('cargar_a_ciegas');
  const hb = obtenerHabilidad('golpe_basico');
  assert.equal(precisionEfectiva(actor, sano, cargar), 0.75);
  assert.equal(precisionEfectiva(actor, evadido, cargar), 0.95);
  assert.equal(precisionEfectiva(actor, sonda, cargar), 0.85);
  assert.equal(precisionEfectiva(actor, sonda, hb), 1);
  const vorak = crearCombatiente({ especie: 'vorak', nivel: 10, esJugador: true });
  const combate = crearCombate({ aliado: vorak, enemigo: crearCombatiente({ especie: 'nimbu', nivel: 10 }) });
  ejecutarTurno(combate, { tipo: 'habilidad', habilidadId: 'cargar_a_ciegas' }, () => 0.5);
  assert.ok(vorak.estados.some((e) => e.id === 'evasion_reducida'));
});

prueba('decisionIA: cura bajo el 60%, no repite escudo/estado y usa golpe básico sin energía', () => {
  const nimbu = crearCombatiente({ especie: 'nimbu', nivel: 10 });
  const mopi = crearCombatiente({ especie: 'mopi', nivel: 10 });
  mopi.salud = Math.floor(mopi.saludMax * 0.5);
  assert.deepEqual(decisionIA(mopi, nimbu, rngMedio), { tipo: 'habilidad', habilidadId: 'charco_de_consuelo' });
  assert.deepEqual(decisionIA(crearCombatiente({ especie: 'mopi', nivel: 10 }), nimbu, rngMedio), { tipo: 'habilidad', habilidadId: 'marea_de_berrinche' });
  assert.deepEqual(decisionIA(crearCombatiente({ especie: 'nerumi', nivel: 10 }), nimbu, rngMedio), { tipo: 'habilidad', habilidadId: 'estocada_de_rubi' });
  const nerumiConEscudo = crearCombatiente({ especie: 'nerumi', nivel: 10 });
  nerumiConEscudo.escudoTurnos = 2;
  nerumiConEscudo.escudoReduccion = 0.25;
  assert.deepEqual(decisionIA(nerumiConEscudo, nimbu, rngMedio), { tipo: 'habilidad', habilidadId: 'estocada_de_rubi' });
  const corroido = crearCombatiente({ especie: 'nimbu', nivel: 10, estados: [{ id: 'corrosion', turnos: 2 }] });
  assert.equal(decisionIA(crearCombatiente({ especie: 'vorak', nivel: 10 }), corroido, rngMedio).habilidadId, 'cargar_a_ciegas');
  const sinEnergia = crearCombatiente({ especie: 'vorak', nivel: 10 });
  sinEnergia.energia = 0;
  assert.deepEqual(decisionIA(sinEnergia, nimbu, rngMedio), { tipo: 'habilidad', habilidadId: 'golpe_basico' });
});

// =====================================================================
grupo('Interfaz 0.14.0: avatares, retratos y estilos nuevos');
// =====================================================================

prueba('iconos: avatar, retrato y combate con respaldo y emoji final', () => {
  const vorak = obtenerEspecie('vorak');
  const avatar = avatarCriaturaHtml(vorak, { clase: 'pin-avatar', alt: 'Vorak' });
  assert.match(avatar, /src="assets\/criaturas\/vorak\/avatar\.webp"/);
  assert.match(avatar, /media-criatura-emoji" aria-hidden="true" hidden>👹</);
  const retrato = retratoCriaturaHtml(vorak);
  assert.match(retrato, /src="assets\/criaturas\/vorak\/retrato\.webp"/);
  const combate = retratoCombateHtml(vorak);
  assert.match(combate, /src="assets\/criaturas\/vorak\/combate\.webp"/);
  assert.match(combate, /data-respaldo="assets\/criaturas\/vorak\/retrato\.webp"/);
  const evo = avatarCriaturaHtml(obtenerEspecie('nimbu_evo'));
  assert.match(evo, /data-respaldo="assets\/criaturas\/nimbu\/avatar\.webp"/);
  const rocadrilo = avatarCriaturaHtml(obtenerEspecie('rocadrilo'));
  assert.match(rocadrilo, /🐊/);
  assert.doesNotMatch(rocadrilo, /<img/);
  const sinImagenes = avatarCriaturaHtml({ nombre: 'X', icono: '🐾' });
  assert.doesNotMatch(sinImagenes, /<img/);
  assert.match(sinImagenes, /🐾/);
});

prueba('vistas y CSS 0.14.0: avatar/retrato en mapa, combate.webp en arena y estilos de elementos/estados nuevos', () => {
  const mapa = readFileSync('js/mundo/mapa.js', 'utf8');
  const vistaMapa = readFileSync('js/interfaz/vista_mapa.js', 'utf8');
  const vistaCombate = readFileSync('js/interfaz/vista_combate.js', 'utf8');
  const css = readFileSync('css/estilo.css', 'utf8');
  assert.match(mapa, /avatarPinHtml/);
  assert.match(mapa, /avatarRespaldo/);
  assert.match(vistaMapa, /avatarCriaturaHtml\(/);
  assert.match(vistaMapa, /retratoCriaturaHtml\(/);
  assert.match(vistaMapa, /zonasRespawn/);
  assert.match(vistaMapa, /carta-frecuencia/);
  assert.match(vistaCombate, /retratoCombateHtml\(/);
  assert.match(vistaCombate, /combate-fondo-imagen/);
  assert.match(vistaCombate, /FONDO_COMBATE_IMAGEN/);
  assert.ok(existsSync('assets/fondos/fondo_combate_parches_ajustados.png'), 'existe la imagen de fondo de combate');
  assert.match(css, /\.combate-fondo-imagen/);
  for (const selector of [
    '.media-criatura', '.carta-el-cristal', '.avatar-el-cristal', '.carta-el-veneno', '.avatar-el-veneno',
    '.combate-escena-cristal', '.combate-escena-veneno',
    '.chip-estado.corrosion', '.chip-estado.evasion_reducida', '.chip-estado.sonda',
    '.chip-estado.ansia_abismo', '.chip-estado.enfado', '.chip-estado.agotado',
  ]) {
    assert.ok(css.includes(selector), `falta ${selector} en css/estilo.css`);
  }
  for (const id of ['cristal', 'veneno']) assert.ok(ICONOS_ELEMENTO[id], `icono elemento ${id}`);
  for (const id of ['corrosion', 'evasion_reducida', 'sonda', 'ansia_abismo', 'enfado', 'agotado']) {
    assert.ok(ICONOS_ESTADO[id], `icono estado ${id}`);
  }
});

// =====================================================================
grupo('Cierre 0.15.0: nido dinámico, sesión, tarjetas de poder y encuadre de combate');
// =====================================================================

prueba('ficha 0.15.0: textos de sesión (20 XP/km, ×30 a 10 km, correr +50 %, reinicio 30 min) y nido dinámico', () => {
  const ficha = readFileSync(new URL('../js/interfaz/vista_ficha.js', import.meta.url), 'utf8');
  const principal = readFileSync(new URL('../js/principal.js', import.meta.url), 'utf8');

  const act = crearActividadInicial('2026-12-20');
  const res = resumenEntrenamiento(act, '2026-12-20');
  assert.equal(res.sesion.activa, false);
  assert.equal(res.sesion.multiplicador, 1);
  assert.equal(res.sesion.multiplicadorMaximo, 30);
  assert.equal(res.sesion.kmParaMaximo, 10);
  assert.equal(res.sesion.xpPorKm, 20);

  assert.match(ficha, /chip chip-sesion">🔥 Sesión:/);
  assert.match(
    ficha,
    /\$\{formatoDistancia\(sesion\.metros\)\} · ×\$\{sesion\.multiplicador\} · \$\{formatearNumero\(sesion\.xpPorKm\)\} XP\/km/
  );
  assert.match(ficha, /1 XP cada 50 m \(20 XP\/km\)/);
  assert.match(ficha, /×\$\{sesion\.multiplicadorMaximo\} a los \$\{sesion\.kmParaMaximo\} km \(≈ 3\.100 XP\)/);
  assert.match(ficha, /Correr da un 50 % más y la sesión se reinicia tras 30 min/);

  // Nido dinámico en la ficha: distancia al nido y botones Establecer / Mudar.
  assert.match(ficha, /ctx\.partida\.nido/);
  assert.match(ficha, /distanciaMetros\(ubic\.lat, ubic\.lng, nido\.lat, nido\.lng\)/);
  assert.match(ficha, /boton-establecer-nido/);
  assert.match(ficha, /boton-mudar-nido/);
  assert.match(ficha, /ctx\.establecerNido\(\)/);

  // En principal.js: descanso sobre el nido del jugador y una mudanza por día.
  assert.match(principal, /function descansar\(\)/);
  assert.match(principal, /obtenerPuntosEspeciales\(partida\.nido\)/);
  assert.match(principal, /existente && existente\.fechaIso === hoy/);
  assert.match(principal, /partida\.nido = nuevo/);
  assert.match(principal, /const ctx = \{[\s\S]*?establecerNido,[\s\S]*?\};/);
});

prueba('CSS de combate: encuadre de sprites sobre la imagen y Mopi reducido un poco', () => {
  const css = readFileSync('css/estilo.css', 'utf8');
  const vistaCombate = readFileSync('js/interfaz/vista_combate.js', 'utf8');

  // Posición de los sprites sobre los círculos de fondo_combate_parches_ajustados.png.
  assert.match(
    css,
    /\.sprite-enemigo\s*\{\s*right:\s*21%;\s*top:\s*calc\(27% - 75px\);\s*font-size:\s*clamp\(64px, 15vw, 104px\);\s*\}/
  );
  assert.match(
    css,
    /\.sprite-aliado\s*\{\s*left:\s*18%;\s*bottom:\s*calc\(8% \+ 25px\);\s*font-size:\s*clamp\(72px, 17vw, 116px\);\s*animation-delay:\s*-1\.2s;\s*\}/
  );

  // La vista marca cada sprite con su especie para poder ajustar solo Mopi.
  assert.match(
    vistaCombate,
    /class="combate-sprite sprite-enemigo" data-sprite="enemigo" data-especie="\$\{escaparHtml\(\s*enemigo\.especie\s*\)\}"/
  );
  assert.match(
    vistaCombate,
    /class="combate-sprite sprite-aliado" data-sprite="aliado" data-especie="\$\{escaparHtml\(\s*aliado\.especie\s*\)\}"/
  );

  // Solo la ilustración de Mopi se reduce (~12 %): clamp 88–144 px frente a 100–164 px.
  const bloqueMopi = css.slice(css.indexOf('.sprite-enemigo[data-especie="mopi"]'));
  assert.ok(bloqueMopi.length > 0 && bloqueMopi.length < css.length, 'existe el bloque CSS de Mopi');
  assert.match(bloqueMopi, /\.sprite-enemigo\[data-especie="mopi"\] \.sprite-retrato/);
  assert.match(bloqueMopi, /width:\s*clamp\(88px,\s*18\.5vw,\s*144px\)/);
  assert.match(bloqueMopi, /\.sprite-enemigo\[data-especie="mopi"\] \.media-criatura-emoji/);

  // El resto de criaturas conserva su tamaño.
  assert.match(css, /\.sprite-aliado \.sprite-retrato,[\s\S]*?width:\s*clamp\(108px, 23vw, 176px\)/);
  assert.match(css, /\.sprite-enemigo \.sprite-retrato,[\s\S]*?width:\s*clamp\(100px, 21vw, 164px\)/);
});

prueba('combate 0.15.0: datosCartaPoder con poder, precisión, coste de energía y tipo', () => {
  const golpe = datosCartaPoder({ id: 'golpe_basico', nombre: 'Golpe básico', tipo: 'ataque', coste: 0, disponible: true });
  assert.equal(golpe.poder, '1');
  assert.equal(golpe.precision, '95%');
  assert.equal(golpe.coste, 0);
  assert.equal(golpe.tipo, 'ataque');
  assert.equal(golpe.etiquetaTipo, 'Normal');
  assert.equal(golpe.disponible, true);

  const pulso = datosCartaPoder({ id: 'pulso_bruma', nombre: 'Pulso acuático', tipo: 'ataque', coste: 5, disponible: false });
  assert.equal(pulso.poder, '1.2');
  assert.equal(pulso.precision, '90%');
  assert.equal(pulso.coste, 5);
  assert.equal(pulso.etiquetaTipo, 'Agua');
  assert.equal(pulso.disponible, false);

  const guardia = datosCartaPoder({ id: 'guardia', nombre: 'Guardia', tipo: 'guardia', coste: 0, disponible: true });
  assert.equal(guardia.poder, '—');
  assert.equal(guardia.precision, '100%');
  assert.equal(guardia.coste, 0);
  assert.equal(guardia.etiquetaTipo, 'Defensa');

  const esporas = datosCartaPoder({ id: 'esporas', nombre: 'Esporas', tipo: 'estado', coste: 5, disponible: true });
  assert.equal(esporas.poder, '—');
  assert.equal(esporas.precision, '85%');
  assert.equal(esporas.etiquetaTipo, 'Control');

  const velo = datosCartaPoder({ id: 'velo_bruma', nombre: 'Velo de bruma', tipo: 'soporte', coste: 6, disponible: true });
  assert.equal(velo.poder, '—');
  assert.equal(velo.precision, '100%');
  assert.equal(velo.etiquetaTipo, 'Apoyo');

  // Sin habilidad conocida la carta no rompe: muestra — y el coste de la acción.
  const desconocida = datosCartaPoder({ id: 'inexistente', nombre: 'X', tipo: 'ataque', coste: 3, disponible: true });
  assert.equal(desconocida.poder, '—');
  assert.equal(desconocida.precision, '—');
  assert.equal(desconocida.coste, 3);
  assert.equal(desconocida.etiquetaTipo, 'Normal');

  // Todas las acciones disponibles de todas las especies producen cartas completas.
  for (const id of Object.keys(ESPECIES)) {
    const combatiente = crearCombatiente({ especie: id, nivel: 5 });
    for (const accion of accionesDisponibles(combatiente)) {
      const carta = datosCartaPoder(accion);
      assert.ok(carta.etiquetaTipo, `${id}/${accion.id} sin tipo`);
      assert.match(carta.poder, /^(\d+(\.\d+)?|—)$/, `${id}/${accion.id} poder ${carta.poder}`);
      assert.match(carta.precision, /^(\d+%|—)$/, `${id}/${accion.id} precisión ${carta.precision}`);
      assert.ok(Number.isFinite(carta.coste) && carta.coste >= 0, `${id}/${accion.id} coste ${carta.coste}`);
    }
  }
});

prueba('combate 0.15.0: la vista pinta tarjetas de poder y el CSS las estiliza', () => {
  const codigo = readFileSync(new URL('../js/interfaz/vista_combate.js', import.meta.url), 'utf8');
  const css = readFileSync('css/estilo.css', 'utf8');
  assert.match(codigo, /datosCartaPoder\(a, h, combate\.aliado\)/);
  assert.match(codigo, /carta-mov carta-poder mov-/);
  assert.match(codigo, /class="mov-poderes"/);
  assert.match(codigo, /💥 Poder<\/span><b>/);
  assert.match(codigo, /🎯 Precisión<\/span><b>/);
  assert.match(codigo, /⚡ Coste<\/span><b>/);
  assert.match(codigo, /Tipo<\/span><b>/);
  assert.match(codigo, /mov-poder-tipo-\$\{escaparHtml\(/);
  assert.match(codigo, /class="mov-aviso">⚡ Sin energía suficiente<\/span>/);
  for (const selector of [
    '.carta-poder .mov-poderes',
    '.mov-poder {',
    '.mov-poder-etiqueta {',
    '.mov-poder-tipo-guardia b',
    '.mov-poder-tipo-soporte b',
    '.mov-poder-tipo-estado b',
    '.mov-poder-tipo-ataque b',
    '.mov-aviso {',
  ]) {
    assert.ok(css.includes(selector), `falta ${selector} en css/estilo.css`);
  }
});

prueba('pin de Mopi en el mapa: usa el retrato completo (sin recorte) dentro de la burbuja', () => {
  const mapa = readFileSync('js/mundo/mapa.js', 'utf8');
  const iconos = readFileSync('js/interfaz/iconos.js', 'utf8');
  const vistaMapa = readFileSync('js/interfaz/vista_mapa.js', 'utf8');
  const especies = readFileSync('js/datos/especies.js', 'utf8');
  const css = readFileSync('css/estilo.css', 'utf8');

  // avatar.webp de Mopi es un primer plano de la cara que toca los bordes del
  // archivo: su pin usa avatarPin con retrato.webp (la criatura completa).
  assert.match(especies, /avatarPin:\s*'assets\/criaturas\/mopi\/retrato\.webp'/);
  assert.ok(mapa.includes('especie.avatarPin || especie.avatar || especie.avatarRespaldo'));
  assert.ok(iconos.includes('opciones.pin'));
  assert.ok(vistaMapa.includes("avatarCriaturaHtml(especie, { clase: 'pin-avatar', alt: nombre, pin: true })"));
  // Los pines llevan data-especie para poder ajustar en CSS solo el de Mopi.
  assert.ok(mapa.includes('function crearPin({ emoji, contenidoHtml, nombre, detalle, clase, especieId = \'\' })'));
  assert.ok(mapa.includes('data-especie="${escaparHtml(especieId)}"'));
  // Ya no se reduce ni desplaza la imagen: el retrato cabe entero en el círculo.
  assert.ok(!css.includes('.pin-mapa[data-especie="mopi"] .pin-burbuja .media-criatura-img'));
  // El resto de criaturas conserva su avatar a tamaño completo.
  assert.ok(
    css.includes('.pin-burbuja .media-criatura-img { width: 36px; height: 36px; object-fit: cover; object-position: 50% 35%; border-radius: 50%; pointer-events: none; }')
  );
});

// =====================================================================
grupo('Cierre 0.16.0: efectos de combate, pronóstico y números flotantes');
// =====================================================================

prueba('combate 0.16.0: calcularDanioDetalle desglosa daño y mitigación y calcularDanio lo envuelve', () => {
  const actor = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const objetivo = crearCombatiente({ especie: 'nimbu', nivel: 1 });
  const h = obtenerHabilidad('golpe_basico');

  const base = calcularDanioDetalle(actor, objetivo, h, rngMedio);
  assert.deepEqual(base, { danio: 18, sinMitigacion: 26, mitigado: 8, critico: false });
  assert.equal(calcularDanio(actor, objetivo, h, rngMedio), base.danio);
  assert.equal(base.danio + base.mitigado, base.sinMitigacion);

  objetivo.guardia = true;
  const guardia = calcularDanioDetalle(actor, objetivo, h, rngMedio);
  assert.equal(guardia.danio, 9);
  assert.equal(guardia.sinMitigacion, 26);
  assert.equal(guardia.mitigado, 17);
  objetivo.guardia = false;

  objetivo.escudoTurnos = 2;
  objetivo.escudoReduccion = 0.25;
  const escudo = calcularDanioDetalle(actor, objetivo, h, rngMedio);
  assert.equal(escudo.danio, 14);
  assert.equal(escudo.mitigado, 12);

  // Laceración con rng [0,5, 0,5, 0,01]: base 20, variación 1 y crítico ×1,5.
  const critico = calcularDanioDetalle(
    actor,
    crearCombatiente({ especie: 'nimbu', nivel: 1 }),
    obtenerHabilidad('laceracion'),
    rngSeq([0.5, 0.5, 0.01])
  );
  assert.deepEqual(critico, { danio: 33, sinMitigacion: 45, mitigado: 12, critico: true });
});

prueba('combate 0.16.0: pronosticoHabilidad es puro y cubre ataque, guardia, escudo, curación, mejora y estado', () => {
  const actor = crearCombatiente({ especie: 'nimbu', nivel: 5 });
  const antes = JSON.stringify(actor);

  assert.deepEqual(pronosticoHabilidad(actor, obtenerHabilidad('golpe_basico')), {
    tipo: 'ataque',
    danioAprox: 38,
    curacionPct: null,
    curacionAprox: null,
    reduccionPct: null,
    turnos: null,
    reflejaPct: null,
    mejoraEstado: null,
  });
  assert.equal(pronosticoHabilidad(actor, obtenerHabilidad('punos_de_pataleta')).danioAprox, 58);

  const guardia = pronosticoHabilidad(null, obtenerHabilidad('guardia'));
  assert.equal(guardia.tipo, 'guardia');
  assert.equal(guardia.reduccionPct, 50);
  assert.equal(guardia.turnos, 1);

  const velo = pronosticoHabilidad(actor, obtenerHabilidad('velo_bruma'));
  assert.equal(velo.reduccionPct, 25);
  assert.equal(velo.turnos, 2);
  assert.equal(velo.reflejaPct, 0);

  const refraccion = pronosticoHabilidad(actor, obtenerHabilidad('refraccion_abisal'));
  assert.equal(refraccion.reduccionPct, 25);
  assert.equal(refraccion.turnos, 2);
  assert.equal(refraccion.reflejaPct, 35);

  const charco = pronosticoHabilidad(actor, obtenerHabilidad('charco_de_consuelo'));
  assert.equal(charco.curacionPct, 20);
  assert.equal(charco.curacionAprox, 16); // 20 % de 78 de salud máxima
  assert.equal(pronosticoHabilidad(actor, obtenerHabilidad('charco_de_consuelo'), 50).curacionAprox, 10);

  const ansia = pronosticoHabilidad(actor, obtenerHabilidad('ansia_del_abismo'));
  assert.equal(ansia.mejoraEstado, 'ansia_abismo');
  assert.equal(ansia.turnos, 3);

  const esporas = pronosticoHabilidad(actor, obtenerHabilidad('esporas'));
  assert.equal(esporas.tipo, 'estado');
  assert.equal(esporas.turnos, 3);
  assert.equal(esporas.danioAprox, null);

  const nulo = pronosticoHabilidad(actor, null);
  assert.equal(nulo.tipo, 'ataque');
  assert.equal(nulo.danioAprox, null);
  assert.equal(JSON.stringify(actor), antes, 'el pronóstico no muta al actor');
});

prueba('combate 0.16.0: datosCartaPoder estima el efecto visible según la habilidad y el actor', () => {
  const actor = crearCombatiente({ especie: 'nimbu', nivel: 5 });
  const accion = (id) => {
    const h = obtenerHabilidad(id);
    return { id, nombre: h.nombre, tipo: h.tipo, coste: h.costeEnergia, disponible: true };
  };

  const golpe = datosCartaPoder(accion('golpe_basico'), null, actor);
  assert.equal(golpe.efecto, '≈38 daño');
  assert.equal(golpe.efectoIcono, '💥');
  assert.equal(golpe.efectoTipo, 'ataque');

  const multi = datosCartaPoder(accion('punos_de_pataleta'), null, actor);
  assert.equal(multi.efecto, '≈58 daño · ×2');
  assert.equal(multi.efectoTipo, 'ataque');

  const guardia = datosCartaPoder(accion('guardia'), null, actor);
  assert.equal(guardia.efecto, '−50% daño');
  assert.equal(guardia.efectoIcono, '🛡️');
  assert.equal(guardia.efectoTipo, 'defensa');

  const velo = datosCartaPoder(accion('velo_bruma'), null, actor);
  assert.equal(velo.efecto, '−25% daño · 2 turnos');
  assert.equal(velo.efectoIcono, '🌫️');
  assert.equal(velo.efectoTipo, 'soporte');

  const refraccion = datosCartaPoder(accion('refraccion_abisal'), null, actor);
  assert.equal(refraccion.efecto, '−25% daño · 2 turnos · refleja 35%');

  const charco = datosCartaPoder(accion('charco_de_consuelo'), null, actor);
  assert.equal(charco.efecto, '+20% salud · ≈16 HP');
  assert.equal(charco.efectoIcono, '💚');

  const ansia = datosCartaPoder(accion('ansia_del_abismo'), null, actor);
  assert.equal(ansia.efecto, 'Ansia del Abismo · 3 turnos');
  assert.equal(ansia.efectoIcono, '✨');

  const esporas = datosCartaPoder(accion('esporas'), null, actor);
  assert.equal(esporas.efecto, 'Ralentización 70% · 3 turnos');
  assert.equal(esporas.efectoIcono, '🌀');
  assert.equal(esporas.efectoTipo, 'estado');

  // Sin actor no hay daño estimado, pero la carta sigue siendo válida.
  const sinActor = datosCartaPoder(accion('golpe_basico'));
  assert.equal(sinActor.efecto, '—');
  assert.equal(sinActor.efectoTipo, 'ataque');
});

prueba('combate 0.16.0: datosEfectoConsumible describe salud, energía y estados curados', () => {
  assert.deepEqual(datosEfectoConsumible('baya_vital'), { texto: '+35 salud', icono: '💚' });
  assert.deepEqual(datosEfectoConsumible('elixir_energia'), { texto: '+25 energía', icono: '⚡' });
  assert.deepEqual(datosEfectoConsumible('antidoto'), { texto: 'elimina veneno', icono: '✨' });
  assert.deepEqual(datosEfectoConsumible('pomada_quemaduras'), { texto: 'elimina quemadura', icono: '✨' });
  assert.deepEqual(datosEfectoConsumible('inexistente'), { texto: '', icono: '✨' });

  for (const id of Object.keys(CONSUMIBLES)) {
    const efecto = datosEfectoConsumible(id);
    assert.ok(efecto.texto.length > 0, `el consumible ${id} no tiene texto de efecto`);
    assert.match(efecto.icono, /^\S+$/);
  }
});

prueba('combate 0.16.0: numerosFlotantesCombate agrupa los efectos estructurados por lado y tipo', () => {
  const base = { nombreAliado: 'Nimbu', nombreEnemigo: 'Vorak' };
  const numeros = numerosFlotantesCombate(
    [
      { texto: 'a', efectos: { tipo: 'danio', objetivo: 'Vorak', cantidad: 12, mitigado: 4 } },
      { texto: 'b', efectos: { tipo: 'danio', objetivo: 'Vorak', cantidad: 8, mitigado: 2 } },
      { texto: 'c', efectos: { tipo: 'danio', objetivo: 'Vorak', cantidad: 30, critico: true } },
      { texto: 'd', efectos: { tipo: 'danio', objetivo: 'Nimbu', cantidad: 7 } },
      { texto: 'e', efectos: { tipo: 'curacion', objetivo: 'Nimbu', cantidad: 10 } },
      { texto: 'f', efectos: { tipo: 'energia', objetivo: 'Nimbu', cantidad: 6 } },
      { texto: 'g', efectos: { tipo: 'defensa', objetivo: 'Nimbu', reduccion: 0.25, turnos: 2, refleja: 0.35 } },
      { texto: 'h', efectos: { tipo: 'defensa', objetivo: 'Nimbu', reduccion: 0.5 } },
    ],
    base
  );
  assert.deepEqual(numeros, [
    { lado: 'enemigo', tipo: 'danio', texto: '−20', valor: 20 },
    { lado: 'enemigo', tipo: 'mitigado', texto: '−6 mitigado', valor: 6 },
    { lado: 'enemigo', tipo: 'critico', texto: '¡30!', valor: 30 },
    { lado: 'aliado', tipo: 'danio', texto: '−7', valor: 7 },
    { lado: 'aliado', tipo: 'curacion', texto: '+10 HP', valor: 10 },
    { lado: 'aliado', tipo: 'energia', texto: '+6 energía', valor: 6 },
    { lado: 'aliado', tipo: 'defensa', texto: '−25% daño · 2 turnos · refleja 35%', valor: 25 },
  ]);

  // Lista de efectos por línea: suma lo válido e ignora ceros y objetivos ajenos.
  const mixtos = numerosFlotantesCombate(
    [
      {
        texto: 'x',
        efectos: [
          { tipo: 'danio', objetivo: 'Vorak', cantidad: 0 },
          { tipo: 'energia', objetivo: 'Vorak', cantidad: 4 },
          { tipo: 'danio', objetivo: 'Otro', cantidad: 9 },
        ],
      },
    ],
    base
  );
  assert.deepEqual(mixtos, [{ lado: 'enemigo', tipo: 'energia', texto: '+4 energía', valor: 4 }]);

  assert.deepEqual(numerosFlotantesCombate([], base), []);
  assert.deepEqual(numerosFlotantesCombate(null, base), []);
  assert.deepEqual(numerosFlotantesCombate([{}, null, { texto: '' }], base), []);
});

prueba('combate 0.16.0: numerosFlotantesCombate deduce del texto daño, crítico, guardia, curación y energía', () => {
  const base = { nombreAliado: 'Nimbu', nombreEnemigo: 'Vorak' };
  const numeros = numerosFlotantesCombate(
    [
      { texto: '¡Golpe crítico! Nimbu con Laceración.' },
      { texto: 'Nimbu usa Laceración inflige 12 de daño a Vorak (20/40).' },
      { texto: 'Vorak sufre 3 de daño por veneno (17/40).' },
      { texto: 'Nimbu se protege (daño recibido reducido este turno).' },
      { texto: 'Nimbu usa Baya vital: +35 salud.' },
      { texto: 'Nimbu usa Elixir de energía: +25 energía.' },
      { texto: 'Nimbu drena 5 de salud con Ansia del Abismo.' },
    ],
    base
  );
  assert.deepEqual(numeros, [
    { lado: 'enemigo', tipo: 'critico', texto: '¡12!', valor: 12 },
    { lado: 'enemigo', tipo: 'danio', texto: '−3', valor: 3 },
    { lado: 'aliado', tipo: 'defensa', texto: '−50% daño', valor: 50 },
    { lado: 'aliado', tipo: 'curacion', texto: '+40 HP', valor: 40 }, // 35 de la baya + 5 del drenaje
    { lado: 'aliado', tipo: 'energia', texto: '+25 energía', valor: 25 },
  ]);

  // Escudo y reflejo deducidos del texto del motor.
  const escudo = numerosFlotantesCombate(
    [{ texto: 'Nimbu usa Refracción Abisal (−25% de daño durante 2 turnos y refleja un 35% del daño especial).' }],
    base
  );
  assert.deepEqual(escudo, [
    { lado: 'aliado', tipo: 'defensa', texto: '−25% daño · 2 turnos · refleja 35%', valor: 25 },
  ]);
});

prueba('combate 0.16.0: la vista pinta efectos, objetos y números flotantes, y el CSS los estiliza', () => {
  const codigo = readFileSync(new URL('../js/interfaz/vista_combate.js', import.meta.url), 'utf8');
  const css = readFileSync('css/estilo.css', 'utf8');

  assert.match(codigo, /datosCartaPoder\(a, h, combate\.aliado\)/);
  assert.match(codigo, /mov-poder mov-efecto mov-efecto-\$\{escaparHtml\(/);
  assert.match(codigo, /\$\{carta\.efectoIcono\} Efecto<\/span><b>\$\{escaparHtml\(/);
  assert.match(codigo, /datosEfectoConsumible\(o\.id\)/);
  assert.match(codigo, /class="mov-efecto-item">\$\{efectoObjeto\.icono\}/);
  assert.match(codigo, /numerosFlotantesCombate\(nuevas, \{/);
  assert.match(codigo, /DURACION_FLOTANTE_MS = 2400/);
  assert.match(codigo, /flotantesActivos\.push\(\{ creado: ahora, \.\.\.numero \}\)/);
  assert.match(codigo, /class="flotante flotante-\$\{escaparHtml\(f\.tipo\)\}"/);
  assert.match(codigo, /class="flotantes-grupo flotantes-grupo-aliado"/);
  assert.match(codigo, /class="flotantes-grupo flotantes-grupo-enemigo"/);
  assert.match(codigo, /class="flotantes" aria-hidden="true"/);

  for (const selector of [
    '.mov-poder.mov-efecto {',
    '.mov-efecto-ataque b',
    '.mov-efecto-defensa b',
    '.mov-efecto-soporte b',
    '.mov-efecto-estado b',
    '.mov-efecto-item {',
    '.flotantes {',
    '.flotantes-grupo {',
    '.flotantes-grupo-aliado {',
    '.flotantes-grupo-enemigo {',
    '.flotante {',
    '.flotante-danio',
    '.flotante-critico',
    '.flotante-mitigado',
    '.flotante-curacion',
    '.flotante-energia',
    '.flotante-defensa',
    '@keyframes flotanteSube',
    'animation: flotanteSube 2.4s ease-out forwards',
    '.flotante { animation: none !important; opacity: 1; transform: none; }',
  ]) {
    assert.ok(css.includes(selector), `falta ${selector} en css/estilo.css`);
  }
});

// =====================================================================
grupo('Cierre 0.17.0: ritmo de combate legible');
// =====================================================================

prueba('0.17.0: RITMO_COMBATE congela los tiempos del ritmo de combate', () => {
  assert.ok(Object.isFrozen(RITMO_COMBATE));
  assert.deepEqual(
    { ...RITMO_COMBATE },
    {
      inicio: 700,
      ataqueMinimoMs: 700,
      pausaTrasDanio: 450,
      pausaTrasCuracion: 450,
      pausaTrasDefensa: 400,
      pausaTrasEstado: 400,
      pausaTrasFallo: 350,
      pausaAviso: 400,
      pausaFinTurno: 300,
      lecturaTurno: 900,
      pausaFinCombate: 1200,
    }
  );
});

prueba('0.17.0: planificarPasosCombate separa avisos, fallo, crítico, daño, defensa y curación', () => {
  const base = { nombreAliado: 'Nimbu', nombreEnemigo: 'Vorak' };
  const pasos = planificarPasosCombate(
    [
      { texto: '¡Comienza el combate: Nimbu (nvl 1) contra Vorak (nvl 3)!' },
      { texto: 'Nimbu sigue la orden.' },
      { texto: 'Nimbu usa Chorro... ¡y falla!' },
      { texto: '¡Golpe crítico! Nimbu con Chorro.' },
      { texto: 'Nimbu usa Chorro inflige 22 de daño a Vorak (18/40).' },
      { texto: 'Vorak usa Latigazo inflige 6 de daño a Nimbu (14/20).' },
      { texto: 'Nimbu se protege (daño recibido reducido este turno).' },
      { texto: 'Nimbu usa Baya vital: +35 salud.' },
      { texto: 'Nimbu usa Elixir: +20 energía.' },
      { texto: 'Nimbu drena 5 de salud con Ansia del Abismo.' },
      { texto: 'Vorak sufre 3 de daño por quemadura (15/40).' },
    ],
    base
  );

  assert.deepEqual(
    pasos.map((p) => p.tipo),
    ['aviso', 'fallo', 'danio', 'danio', 'defensa', 'curacion', 'curacion', 'curacion', 'danio']
  );
  assert.equal(pasos[0].lineas.length, 2, 'los avisos consecutivos se agrupan');
  assert.equal(pasos[0].pausaMs, RITMO_COMBATE.pausaAviso);
  assert.equal(pasos[1].pausaMs, RITMO_COMBATE.pausaTrasFallo);
  assert.equal(pasos[2].lineas.length, 2, 'el crítico se antepone al siguiente daño');
  assert.match(pasos[2].lineas[0].texto, /¡Golpe crítico!/);
  assert.equal(pasos[2].pausaMs, RITMO_COMBATE.pausaTrasDanio);
  assert.ok(pasos[2].plan.aliado.includes('attack'));
  assert.ok(pasos[2].plan.enemigo.includes('hurt'));
  assert.ok(pasos[2].flotantes.some((f) => f.tipo === 'critico'));
  assert.equal(pasos[3].pausaMs, RITMO_COMBATE.pausaTrasDanio);
  assert.equal(pasos[4].pausaMs, RITMO_COMBATE.pausaTrasDefensa);
  assert.ok(pasos[4].plan.aliado.includes('guard'));
  assert.equal(pasos[5].pausaMs, RITMO_COMBATE.pausaTrasCuracion);
  assert.equal(pasos[6].pausaMs, RITMO_COMBATE.pausaTrasCuracion);
  assert.equal(pasos[7].pausaMs, RITMO_COMBATE.pausaTrasCuracion);
  // El último paso de un turno en curso añade fin de turno + lectura.
  assert.equal(
    pasos[8].pausaMs,
    RITMO_COMBATE.pausaTrasEstado + RITMO_COMBATE.pausaFinTurno + RITMO_COMBATE.lecturaTurno
  );
  assert.ok(pasos.every((p) => p.final === false));
});

prueba('0.17.0: planificarPasosCombate con terminado acumula cierres en un paso final', () => {
  const opciones = {
    nombreAliado: 'Nimbu',
    nombreEnemigo: 'Vorak',
    terminado: true,
    resultado: 'victoria',
    aliadoVivo: true,
    enemigoVivo: false,
  };
  const pasos = planificarPasosCombate(
    [
      { texto: 'Nimbu usa Chorro inflige 9 de daño a Vorak (0/40).' },
      { texto: 'Vorak cae.' },
      { texto: '¡Victoria! Vorak ha sido derrotado.' },
    ],
    opciones
  );
  assert.equal(pasos.length, 2);
  assert.equal(pasos[0].tipo, 'danio');
  assert.equal(pasos[0].pausaMs, RITMO_COMBATE.pausaTrasDanio, 'sin lectura de turno al terminar');
  assert.equal(pasos[1].tipo, 'final');
  assert.equal(pasos[1].final, true);
  assert.equal(pasos[1].lineas.length, 2);
  assert.equal(pasos[1].pausaMs, RITMO_COMBATE.pausaFinCombate);
  assert.deepEqual(pasos[1].plan, {
    aliado: ['victory'],
    enemigo: ['hurt', 'faint'],
    mantener: true,
  });

  const soloCierre = planificarPasosCombate(
    [{ texto: 'Nimbu cae.' }, { texto: 'Derrota... Nimbu no puede seguir.' }],
    { ...opciones, resultado: 'derrota', aliadoVivo: false, enemigoVivo: true }
  );
  assert.equal(soloCierre.length, 1);
  assert.equal(soloCierre[0].tipo, 'final');
  assert.equal(soloCierre[0].lineas.length, 2);
  assert.deepEqual(soloCierre[0].plan, {
    aliado: ['hurt', 'faint'],
    enemigo: ['victory'],
    mantener: true,
  });
});

prueba('0.17.0: planificarPasosCombate sin líneas devuelve paso neutro o final', () => {
  const neutro = planificarPasosCombate([{}, { texto: '   ' }, null]);
  assert.equal(neutro.length, 1);
  assert.deepEqual(neutro[0], {
    tipo: 'aviso',
    lineas: [],
    plan: { aliado: [], enemigo: [], mantener: false },
    flotantes: [],
    pausaMs: 0,
    final: false,
  });

  const final = planificarPasosCombate([], {
    nombreAliado: 'Nimbu',
    nombreEnemigo: 'Vorak',
    terminado: true,
    resultado: 'derrota',
    aliadoVivo: false,
    enemigoVivo: true,
  });
  assert.equal(final.length, 1);
  assert.equal(final[0].tipo, 'final');
  assert.equal(final[0].final, true);
  assert.equal(final[0].pausaMs, RITMO_COMBATE.pausaFinCombate);
  assert.deepEqual(final[0].plan, {
    aliado: ['hurt', 'faint'],
    enemigo: ['victory'],
    mantener: true,
  });

  const criticoSuelto = planificarPasosCombate([{ texto: '¡Golpe crítico! Nimbu con Chorro.' }]);
  assert.equal(criticoSuelto.length, 1);
  assert.equal(criticoSuelto[0].tipo, 'aviso');
  assert.equal(
    criticoSuelto[0].pausaMs,
    RITMO_COMBATE.pausaAviso + RITMO_COMBATE.pausaFinTurno + RITMO_COMBATE.lecturaTurno
  );
});

prueba('0.17.0: duracionPasoCombate combina pose más larga, mínimo de ataque, pausa y velocidad', () => {
  const conAcciones = {
    plan: { aliado: ['attack'], enemigo: ['hurt'], mantener: false },
    pausaMs: 450,
  };
  assert.equal(
    duracionPasoCombate(conAcciones, { duracionesAnimacion: { aliado: 900, enemigo: 900 } }),
    1350
  );
  assert.equal(
    duracionPasoCombate(conAcciones, { duracionesAnimacion: { aliado: 100, enemigo: 200 } }),
    1150
  );
  assert.equal(
    duracionPasoCombate(conAcciones, { duracionesAnimacion: { aliado: 900, enemigo: 100 } }),
    1350,
    'manda la pose más larga'
  );
  assert.equal(
    duracionPasoCombate({ plan: { aliado: [], enemigo: [], mantener: false }, pausaMs: 400 }),
    400,
    'sin acciones no aplica mínimo'
  );
  assert.equal(
    duracionPasoCombate(conAcciones, {
      duracionesAnimacion: { aliado: 900, enemigo: 900 },
      velocidad: 2,
    }),
    1150
  );
  assert.equal(
    duracionPasoCombate(conAcciones, {
      duracionesAnimacion: { aliado: 900, enemigo: 900 },
      velocidad: 0,
    }),
    1350,
    'velocidad no válida equivale a 1'
  );
  assert.equal(
    duracionPasoCombate(
      { plan: { aliado: ['attack'], enemigo: [], mantener: false } },
      { duracionesAnimacion: { aliado: 800, enemigo: 0 } }
    ),
    800
  );
  assert.equal(
    duracionPasoCombate(
      { plan: { aliado: ['attack'], enemigo: [], mantener: false }, pausaMs: 20 },
      { duracionesAnimacion: { aliado: 100, enemigo: 0 }, ritmo: { ataqueMinimoMs: 500 } }
    ),
    520
  );
});

prueba('0.17.0: duracionSecuencia suma poses válidas, ignora inválidas y divide por velocidad', () => {
  assert.equal(duracionSecuencia(MANIFIESTO_NIMBU_EVO, []), 0);
  assert.equal(duracionSecuencia(MANIFIESTO_NIMBU_EVO, null), 0);
  assert.equal(duracionSecuencia(null, ['battle/back/idle']), 0);
  assert.equal(duracionSecuencia(MANIFIESTO_NIMBU_EVO, ['battle/back/attack']), 900);
  assert.equal(duracionSecuencia(MANIFIESTO_NIMBU_EVO, ['no/existe', 'battle/back/idle']), 1200);
  assert.equal(
    duracionSecuencia(MANIFIESTO_NIMBU_EVO, [
      'battle/back/attack',
      'battle/back/idle',
      'battle/back/faint',
    ]),
    900 + 1200 + 990
  );
  assert.equal(
    duracionSecuencia(MANIFIESTO_NIMBU_EVO, ['battle/back/attack', 'battle/back/attack']),
    1800,
    'los repetidos suman tal cual'
  );
  assert.equal(
    duracionSecuencia(MANIFIESTO_NIMBU_EVO, [
      'battle/back/attack',
      'battle/back/idle',
      'battle/back/faint',
    ], { velocidad: 2 }),
    Math.round((900 + 1200 + 990) / 2)
  );
  assert.equal(
    duracionSecuencia(MANIFIESTO_NIMBU_EVO, ['battle/back/idle'], { velocidad: 7 }),
    Math.round(1200 / 7)
  );
  assert.equal(
    duracionSecuencia(MANIFIESTO_NIMBU_EVO, ['battle/back/attack'], { velocidad: 0 }),
    900
  );
});

prueba('0.17.0: animador, vista, principal y CSS conectan el ritmo y el bloqueo de entrada', () => {
  const animador = readFileSync(new URL('../js/interfaz/animador.js', import.meta.url), 'utf8');
  const vista = readFileSync(new URL('../js/interfaz/vista_combate.js', import.meta.url), 'utf8');
  const principal = readFileSync(new URL('../js/principal.js', import.meta.url), 'utf8');
  const css = readFileSync('css/estilo.css', 'utf8');

  assert.match(animador, /export \{ duracionSecuencia \} from '\.\.\/motor\/animacion\.js';/);
  assert.match(animador, /estado\.tiempo \+= delta \* estado\.velocidad;/);
  assert.match(animador, /estado\.velocidad = normalizarVelocidad\(opciones\.velocidad\);/);
  assert.match(
    animador,
    /duracionSecuencia\(nombres\) \{\s*return duracionSecuencia\(manifiesto, nombres, \{ velocidad: estado\.velocidad \}\);/
  );

  assert.match(vista, /const DURACION_FLOTANTE_MS = 2400;/);
  assert.match(vista, /async function reproducirPasos\(pasos, token\)/);
  assert.match(vista, /async function render\(\)/);
  assert.match(vista, /planificarPasosCombate\(nuevas, \{/);
  assert.match(
    vista,
    /await esperar\(duracionPasoCombate\(paso, \{ duracionesAnimacion: duracionLado, velocidad: 1 \}\)\);/ 
  );
  assert.match(vista, /if \(bloqueado\) return;/);
  assert.match(vista, /class="combate-panel panel-bloqueado/);
  assert.match(vista, /panel-bloqueado-aviso/);
  assert.match(vista, /pasoToken \+= 1;/);

  assert.match(
    principal,
    /async function turnoJugador\(decision\) \{\s*if \(!combateActual \|\| !combateControl\) return;/
  );
  assert.match(principal, /const control = combateControl;\s*await control\.render\(\);/);
  assert.match(
    principal,
    /if \(!combateActual \|\| combateActual\.combate !== combate \|\| combateControl !== control\) return;/
  );

  for (const regla of [
    '.combate-panel.panel-bloqueado { pointer-events: none; opacity: 0.55; filter: saturate(0.7); }',
    '.combate-mensaje.ocupado { border-color: #ffe08a; }',
    '.panel-bloqueado-aviso { text-align: center; font-family: var(--fuente-titulo); font-weight: 800; color: var(--tinta-suave); padding: 4px 0 8px; }',
    '78% { opacity: 1; transform: translateY(-34px) scale(1); }',
    '100% { opacity: 0; transform: translateY(-48px) scale(1); }',
    'Duran 2,4 s',
  ]) {
    assert.ok(css.includes(regla), `falta ${regla} en css/estilo.css`);
  }
  assert.ok(!css.includes('flotanteSube 1.7s'), 'el flotante ya no dura 1,7 s');
});

prueba('0.17.0: repintado parcial sin rehacer la escena ni repetir la pose final', () => {
  const vista = readFileSync(new URL('../js/interfaz/vista_combate.js', import.meta.url), 'utf8');

  // La zona inferior (mensaje, panel, resultado y registro) se repinta sola.
  assert.match(vista, /function htmlMensajeCombate\(ocupado\) \{/);
  assert.match(vista, /function htmlInferior\(\) \{/);
  assert.match(vista, /function pintarZonaInferior\(html\) \{/);
  assert.match(vista, /function pintarInferior\(\) \{/);
  assert.match(vista, /raiz\.querySelector\('\.combate-escena'\)/);
  assert.match(
    vista,
    /escena\.insertAdjacentHTML\('afterend', `\$\{html\}\$\{verRegistro \? pintaRegistro\(\) : ''\}`\);/ 
  );
  assert.match(vista, /inferior = esperaSalidaDerrota\(\) \? pintaDerrotaPendiente\(\) : pintaResultado\(\);/);

  // render() sin líneas nuevas (pestañas, registro, Salir, resultado) usa el
  // repintado parcial y no destruye la escena.
  const render = vista.slice(vista.indexOf('async function render()'), vista.indexOf('// Un único listener delegado'));
  assert.match(render, /if \(nuevas\.length === 0\) \{[\s\S]*?if \(!pintarInferior\(\)\) pintar\(\);\s*return;/);
  assert.doesNotMatch(render, /if \(nuevas\.length === 0\) \{\s*pintar\(\);/);

  // reproducirPasos reutiliza escena y controladores: no reconstruye el DOM,
  // no destruye animaciones, no vuelve a montar sprites y refresca ronda/HUD
  // en su sitio. Al acabar, el repintado es parcial (faint/victory no se repiten).
  const pasos = vista.slice(vista.indexOf('async function reproducirPasos'), vista.indexOf('async function render()'));
  assert.doesNotMatch(pasos, /contenedor\.innerHTML/);
  assert.doesNotMatch(pasos, /destruirAnimaciones\(contenedor\)/);
  assert.doesNotMatch(pasos, /montarAnimaciones\(contenedor\)/);
  assert.match(pasos, /if \(!contenedor\.querySelector\('\.combate-escena'\)\) pintar\(\);/);
  assert.match(pasos, /actualizarHudEscena\(\);/);
  assert.match(pasos, /pintarZonaInferior\(htmlMensajeCombate\(true\)\);/);
  assert.match(pasos, /await montajeEscena;/);
  assert.match(pasos, /if \(!pintarInferior\(\)\) pintar\(\);/);
  assert.match(pasos, /if \(!pintarZonaInferior\(htmlMensajeCombate\(false\)\)\) pintar\(\);/);

  // El montaje de la escena se guarda para reutilizarlo y el pintado completo
  // queda solo para la apertura o si no existe la escena.
  assert.match(vista, /let montajeEscena = Promise\.resolve\(\);/);
  assert.match(vista, /montajeEscena = montarAnimaciones\(contenedor\)\.then\(/);
  const pintar = vista.slice(
    vista.indexOf('function pintar(ahora = performance.now())'),
    vista.indexOf('// Refleja la instantánea')
  );
  assert.match(pintar, /contenedor\.innerHTML = `<div class="combate">\$\{pintaEscena\(ahora\)\}\$\{htmlInferior\(\)\}/);
  assert.match(vista, /function actualizarHudEscena\(\) \{/);
  assert.match(vista, /if \(chipTurno\) chipTurno\.textContent = `Turno \$\{combate\.turno\}`;/);
  assert.match(vista, /if \(nuevo\) actual\.replaceWith\(nuevo\);/);
});

prueba('0.17.0: el respaldo frontal del sprite se oculta mientras cargan los fotogramas de combate', () => {
  const animador = readFileSync(new URL('../js/interfaz/animador.js', import.meta.url), 'utf8');
  const css = readFileSync('css/estilo.css', 'utf8');

  assert.match(
    animador,
    /if \(slot\.classList\.contains\('combate-animacion'\)\) slot\.classList\.add\('animacion-cargando'\);/ 
  );
  assert.match(
    animador,
    /const liberarCarga = \(\) => \{\s*if \(solicitudesPorSlot\.get\(slot\) === solicitud\) slot\.classList\.remove\('animacion-cargando'\);\s*\};/
  );
  assert.match(
    animador,
    /slot\.classList\.remove\('animacion-activa'\);\s*slot\.classList\.remove\('animacion-cargando'\);/
  );
  // El respaldo vuelve si no hay animación de combate, falla la carga o hay
  // preferencia por menos movimiento.
  const montaje = animador.slice(
    animador.indexOf('export function montarAnimacion'),
    animador.indexOf('function montarDesdeSlot')
  );
  assert.ok(
    (montaje.match(/liberarCarga\(\);/g) || []).length >= 4,
    'se libera la carga en éxito y en todos los fallos'
  );
  assert.match(montaje, /prefiereMenosMovimiento\(\)\) \{\s*slot\.classList\.remove\('animacion-cargando'\);/);

  const ocultar = '.animacion-cargando > .animacion-respaldo { display: none !important; }';
  const reducido = '.animacion-cargando > .animacion-respaldo { display: contents !important; }';
  assert.ok(css.includes(ocultar), 'el CSS oculta el respaldo mientras carga');
  assert.ok(css.includes(reducido), 'con movimiento reducido el respaldo sigue visible');
  assert.ok(css.indexOf(ocultar) < css.indexOf(reducido), 'la regla de movimiento reducido va después');
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\) \{\s*\.animacion-cargando > \.animacion-respaldo \{ display: contents !important; \}\s*\}/
  );
});

// =====================================================================
// Resumen
// =====================================================================

console.log('\n' + '─'.repeat(60));
if (fallidas === 0) {
  console.log(`RESULTADO: ${total} comprobaciones, todas en verde.`);
  process.exit(0);
} else {
  console.log(`RESULTADO: ${total} comprobaciones, ${fallidas} FALLIDAS:`);
  for (const f of fallos) {
    console.log(`\n  ✗ ${f.nombre}`);
    console.log(`    ${f.error && f.error.stack ? f.error.stack.split('\n').slice(0, 4).join('\n    ') : f.error}`);
  }
  process.exit(1);
}
