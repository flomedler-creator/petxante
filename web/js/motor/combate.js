// PETXANTE — combate por turnos (motor, sin DOM, importable desde Node).
// Combat Engine 2.0: máquina de estados con los 7 pasos del README.
//   1. Atributos efectivos   → crearCombatiente (via atributos.js)
//   2. Iniciativa y orden    → calcularVelocidad (via velocidad.js), reevaluada cada turno
//   3. Obediencia/autonomía  → evaluarOrden (via obediencia.js), solo si Nimbu tiene dimensiones
//   4. Ejecución de acciones → ataques, habilidades, guardia, objetos, huida
//   5. Daño                  → Fuerza (físico) o Inteligencia (especial), Resistencia única, fase del jefe, guardia y escudo
//   6. Estados y turnos      → veneno, quemadura, congelación, ralentización
//   7. Resolución            → victoria / derrota / huida / agotamiento (recompensas en progresion.js)

import { calcularAtributosEfectivos, poderBaseAtaque } from './atributos.js';
import { calcularVelocidad, probabilidadEsquiva } from './velocidad.js';
import { evaluarOrden } from './obediencia.js';
import { ESPECIES } from '../datos/especies.js';
import { ESTADOS, obtenerHabilidad } from '../datos/habilidades.js';
import { CONSUMIBLES } from '../datos/objetos.js';
import { normalizarHabilidades } from './habilidades.js';
import {
  COEF_MITIGACION,
  REGEN_ENERGIA_PCT,
  ENERGIA_GOLPE_BASICO,
  ENERGIA_ESQUIVA,
  ENERGIA_VICTORIA,
} from '../nucleo/constantes.js';
import { clamp, redondear } from '../nucleo/util.js';
export const PROBABILIDAD_HUIDA_BASE = 0.65;
export const MAX_TURNOS = 100;
export const REDUCCION_GUARDIA_DEFECTO = 0.5;
export const REGISTRO_MAXIMO = 1000;

const LADOS = ['aliado', 'enemigo'];
const otro = (lado) => (lado === 'aliado' ? 'enemigo' : 'aliado');

// ---------- 1. Creación de combatientes ----------

function normalizarEstados(estados) {
  if (!Array.isArray(estados)) return [];
  return estados.map((e) =>
    typeof e === 'string'
      ? { id: e, turnos: 1 }
      : { id: e.id, turnos: Math.max(1, Math.floor(e.turnos ?? 1)) }
  );
}

// spec: { especie, nivel, puntosAsignados, estados, obediencia, esJugador, nombre, multiplicadorRitmo, habilidades }
// La forma de spec es la misma que consumen atributos.js y velocidad.js.
// `habilidades` (opcional) sustituye a las de la especie: así el compañero
// lleva al combate lo que ha aprendido (máximo 5).
export function crearCombatiente(spec = {}) {
  const especie = ESPECIES[spec.especie];
  if (!especie) throw new Error(`Especie desconocida: ${spec && spec.especie}`);
  const nivel = spec.nivel != null ? Math.floor(spec.nivel) : especie.nivelBase || 1;
  const atributos = calcularAtributosEfectivos({ ...spec, nivel });
  const energiaMax = atributos.energiaMax;
  return {
    especie: spec.especie,
    nombre: spec.nombre || especie.nombre,
    nivel,
    habilidades: normalizarHabilidades(spec.especie, spec.habilidades),
    atributos,
    saludMax: atributos.saludMax,
    salud: atributos.saludMax,
    energiaMax,
    energia: energiaMax,
    estados: normalizarEstados(spec.estados),
    obediencia: spec.obediencia || null, // solo el compañero (Nimbu)
    multiplicadorRitmo: clamp(Number(spec.multiplicadorRitmo) || 1, 0.5, 1.5),
    guardia: false,
    escudoTurnos: 0,
    escudoReduccion: 0,
    escudoRefleja: 0,
    esJugador: !!spec.esJugador,
  };
}

export function estaVivo(c) {
  return !!c && c.salud > 0;
}

// ---------- Fases del jefe (Ignis) ----------

// Devuelve la fase activa según el porcentaje de vida, o null si no tiene fases.
// Los datos ordenan las fases de mayor a menor hastaVidaPct; se toma la de umbral
// más bajo que aún cubre la vida actual.
export function faseJefe(c) {
  const especie = ESPECIES[c && c.especie];
  if (!especie || !Array.isArray(especie.fases) || especie.fases.length === 0) return null;
  const pct = c.saludMax > 0 ? c.salud / c.saludMax : 0;
  let mejor = null;
  for (const f of especie.fases) {
    if (pct <= f.hastaVidaPct && (!mejor || f.hastaVidaPct < mejor.hastaVidaPct)) mejor = f;
  }
  return mejor || especie.fases[especie.fases.length - 1];
}

function multiplicadorFaseAtacante(actor) {
  const fase = faseJefe(actor);
  return fase ? fase.multiplicadorDanio : 1;
}

// ---------- 2. Creación del combate ----------

function preparar(criatura) {
  return criatura && criatura.atributos ? criatura : crearCombatiente(criatura);
}

// aliado/enemigo: spec o combatiente ya creado. rng se pasa por llamada (estado serializable).
export function crearCombate({ aliado, enemigo } = {}) {
  const a = preparar(aliado);
  const e = preparar(enemigo);
  const combate = {
    turno: 0,
    terminado: false,
    resultado: null, // 'victoria' | 'derrota' | 'huida' | 'agotamiento'
    aliado: a,
    enemigo: e,
    iniciativas: null,
    orden: null, // ['aliado','enemigo'] o inverso
    ultimaOrden: null, // habilidadId repetida → penaliza la obediencia
    ultimaAccionAliado: null, // última acción resuelta del aliado (para consumibles, IA…)
    faseEnemigo: (faseJefe(e) && faseJefe(e).descripcion) || null,
    registro: [],
  };
  registrar(combate, 'sistema', `¡Comienza el combate: ${a.nombre} (nvl ${a.nivel}) contra ${e.nombre} (nvl ${e.nivel})!`);
  if (combate.faseEnemigo) registrar(combate, 'sistema', `${e.nombre}: ${combate.faseEnemigo}.`);
  return combate;
}

function registrar(combate, actor, texto, efectos = null) {
  const entrada = { turno: combate.turno, actor, texto };
  if (efectos) entrada.efectos = efectos;
  combate.registro.push(entrada);
  if (combate.registro.length > REGISTRO_MAXIMO) {
    combate.registro.splice(0, combate.registro.length - REGISTRO_MAXIMO);
  }
}

// ---------- Acciones disponibles ----------

// Lista de habilidades del combatiente (las suyas propias o, si no las
// trae, las de su especie) con coste y disponibilidad por energía, más la
// guardia (siempre disponible).
export function accionesDisponibles(c) {
  const especie = ESPECIES[c.especie];
  const habilidades = Array.isArray(c.habilidades) && c.habilidades.length
    ? c.habilidades
    : (especie && especie.habilidades) || [];
  const lista = [];
  for (const id of habilidades) {
    const h = obtenerHabilidad(id);
    if (!h) continue;
    lista.push({
      id,
      nombre: h.nombre,
      tipo: h.tipo,
      coste: h.costeEnergia,
      disponible: c.energia >= h.costeEnergia,
    });
  }
  const guardia = obtenerHabilidad('guardia');
  lista.push({ id: 'guardia', nombre: guardia.nombre, tipo: 'guardia', coste: 0, disponible: true });
  return lista;
}

// ---------- IA (enemigo y Nimbu autónomo) ----------

// Elección razonable: mejor potencia×precisión disponible, sin reaplicar estados
// ya activos, sin repetir escudos ni mejoras activas. Usa curación si la salud
// baja del 60%; con `cuidador` (Nimbu autónomo) se protege con el velo si la
// salud es muy baja.
export function decisionIA(c, objetivo, rng, opciones = {}) {
  const candidatas = [];
  const habilidades = Array.isArray(c.habilidades) && c.habilidades.length
    ? c.habilidades
    : (ESPECIES[c.especie] && ESPECIES[c.especie].habilidades) || [];
  for (const id of habilidades) {
    if (id === 'golpe_basico') continue;
    const h = obtenerHabilidad(id);
    if (!h || c.energia < h.costeEnergia) continue;
    if (h.tipo === 'estado') continue;
    const efecto = h.efecto || {};
    if (h.tipo === 'soporte' && efecto.tipo === 'escudo' && c.escudoTurnos > 0) continue;
    if (h.tipo === 'soporte' && efecto.tipo === 'mejora' && c.estados.some((e) => e.id === efecto.estadoId)) continue;
    if (h.tipo === 'soporte' && efecto.tipo === 'curacion') {
      const puedeCurar = c.salud < c.saludMax;
      const limpia = Array.isArray(efecto.quitaEstados) && c.estados.some((e) => efecto.quitaEstados.includes(e.id));
      if (!puedeCurar && !limpia) continue;
    }
    if (h.aplicaEstado && objetivo.estados.some((e) => e.id === h.aplicaEstado.id)) continue;
    candidatas.push(h);
  }

  if (c.salud < c.saludMax * 0.6) {
    const curacion = candidatas.find((h) => h.tipo === 'soporte' && h.efecto && h.efecto.tipo === 'curacion');
    if (curacion) return { tipo: 'habilidad', habilidadId: curacion.id };
  }

  if (opciones.cuidador && c.salud < c.saludMax * 0.35) {
    const velo = candidatas.find((h) => h.tipo === 'soporte' && h.efecto && h.efecto.tipo === 'escudo');
    if (velo) return { tipo: 'habilidad', habilidadId: velo.id };
  }

  let mejor = null;
  let puntaje = -1;
  for (const h of candidatas) {
    const p = (h.potencia || 0.5) * (h.precision || 1);
    if (p > puntaje) {
      puntaje = p;
      mejor = h;
    }
  }
  return { tipo: 'habilidad', habilidadId: mejor ? mejor.id : 'golpe_basico' };
}

// ---------- 3. Decisión del jugador y obediencia ----------

// decision: { tipo: 'habilidad'|'guardia'|'objeto'|'huir', habilidadId, objetoId }
// Con dimensiones de obediencia presentes, toda orden se evalúa antes de ejecutarse.
function resolverDecisionAliado(combate, decision, rng) {
  const aliado = combate.aliado;
  const tiposOrden = ['habilidad', 'guardia', 'objeto', 'huir'];
  if (!decision || !tiposOrden.includes(decision.tipo)) {
    // Sin orden del jugador: Nimbu actúa por iniciativa propia.
    const d = decisionIA(aliado, combate.enemigo, rng, { cuidador: true });
    registrar(combate, 'aliado', `${aliado.nombre} actúa por su cuenta.`);
    return d;
  }
  if (!aliado.obediencia) return decision;

  const ordenRepetida = !!decision.habilidadId && decision.habilidadId === combate.ultimaOrden;
  const veredicto = evaluarOrden(aliado.obediencia, rng, { ordenRepetida });
  registrar(combate, 'sistema', veredicto.mensaje);
  if (veredicto.estado === 'obedece') {
    if (decision.tipo === 'habilidad' && decision.habilidadId) combate.ultimaOrden = decision.habilidadId;
    return decision;
  }
  if (veredicto.estado === 'autonomo') {
    return decisionIA(aliado, combate.enemigo, rng, { cuidador: true });
  }
  return { tipo: 'duda' }; // pierde el turno
}

// ---------- 5. Cálculo de daño ----------

// ¿La habilidad inflige daño especial? Usa `categoria` si existe; si no, es
// especial todo lo que no sea de elemento normal (regla histórica).
export function esDanioEspecial(habilidad) {
  if (!habilidad) return false;
  return habilidad.categoria ? habilidad.categoria === 'especial' : habilidad.elemento !== 'normal';
}

function tieneEstado(criatura, id) {
  return !!(criatura && Array.isArray(criatura.estados) && criatura.estados.some((e) => e.id === id));
}

// Estado negativo = todo lo que no sea una mejora (debuff, control, daño periódico).
function esEstadoNegativo(id) {
  const def = ESTADOS[id];
  return !!def && def.tipo !== 'mejora';
}

// Precisión efectiva de una habilidad contra un objetivo: precisión base más
// los bonus que los estados del objetivo conceden al rival (evasión reducida,
// sonda…), limitada a [0, 1].
export function precisionEfectiva(actor, objetivo, habilidad) {
  let bonus = 0;
  for (const e of (objetivo && objetivo.estados) || []) {
    const def = ESTADOS[e.id];
    if (def && typeof def.precisionBonusRival === 'number') bonus += def.precisionBonusRival;
  }
  const base = habilidad && typeof habilidad.precision === 'number' ? habilidad.precision : 1;
  return clamp(base + bonus, 0, 1);
}

// Número de golpes de un ataque: fijo (`golpes: 2`) o rango entero
// (`golpes: { min: 2, max: 3 }`, consume un valor de rng).
function numeroDeGolpes(habilidad, rng) {
  const g = habilidad && habilidad.golpes;
  if (typeof g === 'number' && g >= 1) return Math.floor(g);
  if (g && typeof g === 'object') {
    const min = Math.max(1, Math.floor(Number(g.min) || 1));
    const max = Math.max(min, Math.floor(Number(g.max) || min));
    return min + Math.floor(rng() * (max - min + 1));
  }
  return 1;
}

// daño = (poder base + stat×0,8) × potencia × variación(0,9–1,1) × fase
//        − resistenciaEfectiva × COEF_MITIGACION
// donde stat es Fuerza en ataques físicos e Inteligencia en especiales.
// Luego: bonusVidaAlta/bonusEstado × modDanio de estados × crítico,
// guardia ×(1−reducción) · escudo ×(1−reducción). Mínimo 1.
// `ignoraDefensa` reduce la mitigación; `ignoraEscudo`, guardia y escudo.
export function calcularDanioDetalle(actor, objetivo, habilidad, rng = Math.random, combate = null) {
  const base = poderBaseAtaque(actor.nivel, rng);
  const estadistica = esDanioEspecial(habilidad) ? actor.atributos.inteligencia : actor.atributos.fuerza;
  const ataque = base + Math.round(estadistica * 0.8);
  const variacion = 0.9 + rng() * 0.2;

  let modResistencia = 1;
  for (const e of objetivo.estados || []) {
    const def = ESTADOS[e.id];
    if (def && typeof def.modResistencia === 'number') modResistencia *= def.modResistencia;
  }
  const ignoraDefensa = clamp(Number(habilidad.ignoraDefensa) || 0, 0, 1);
  const resistenciaEfectiva = objetivo.atributos.resistencia * modResistencia;
  const mitigacion = resistenciaEfectiva * COEF_MITIGACION * (1 - ignoraDefensa);

  const bruto = ataque * (habilidad.potencia || 1) * variacion * multiplicadorFaseAtacante(actor);
  // `sinMitigacion` sigue la misma fórmula sin restar defensa/resistencia ni
  // aplicar guardia/escudo: es la referencia para mostrar el daño mitigado.
  let sinMitigacion = bruto;
  let danio = bruto - mitigacion;

  if (
    habilidad.bonusVidaAlta &&
    actor.saludMax > 0 &&
    actor.salud / actor.saludMax > habilidad.bonusVidaAlta.umbral
  ) {
    const mult = habilidad.bonusVidaAlta.multiplicador || 1;
    danio *= mult;
    sinMitigacion *= mult;
  }
  if (habilidad.bonusEstado && tieneEstado(actor, habilidad.bonusEstado.id)) {
    const mult = habilidad.bonusEstado.multiplicador || 1;
    danio *= mult;
    sinMitigacion *= mult;
  }

  let modDanio = 1;
  for (const e of actor.estados || []) {
    const def = ESTADOS[e.id];
    if (def && typeof def.modDanio === 'number') modDanio *= def.modDanio;
  }
  danio *= modDanio;
  sinMitigacion *= modDanio;

  let criticoAplicado = false;
  const critico = habilidad.critico;
  if (critico && typeof critico.probabilidad === 'number') {
    const objetivoConEstadoNegativo = (objetivo.estados || []).some((e) => esEstadoNegativo(e.id));
    const probabilidad = clamp(
      critico.probabilidad + (objetivoConEstadoNegativo ? critico.bonusEstadoNegativo || 0 : 0),
      0,
      1
    );
    if (rng() < probabilidad) {
      const mult = critico.multiplicador || 1.5;
      danio *= mult;
      sinMitigacion *= mult;
      criticoAplicado = true;
      if (combate) registrar(combate, 'sistema', `¡Golpe crítico! ${actor.nombre} con ${habilidad.nombre}.`);
    }
  }

  sinMitigacion = Math.max(1, Math.round(sinMitigacion));
  danio = Math.max(1, Math.round(danio));
  const ignoraEscudo = clamp(Number(habilidad.ignoraEscudo) || 0, 0, 1);
  if (objetivo.guardia) {
    const guardia = obtenerHabilidad('guardia');
    const reduccion = (guardia ? guardia.reduccionDanioTurno : REDUCCION_GUARDIA_DEFECTO) * (1 - ignoraEscudo);
    danio = Math.max(1, Math.round(danio * (1 - reduccion)));
  }
  if (objetivo.escudoTurnos > 0 && objetivo.escudoReduccion > 0) {
    const reduccion = objetivo.escudoReduccion * (1 - ignoraEscudo);
    danio = Math.max(1, Math.round(danio * (1 - reduccion)));
  }
  const mitigado = Math.max(0, sinMitigacion - danio);
  return { danio, sinMitigacion, mitigado, critico: criticoAplicado };
}

export function calcularDanio(actor, objetivo, habilidad, rng = Math.random, combate = null) {
  return calcularDanioDetalle(actor, objetivo, habilidad, rng, combate).danio;
}

// Pronóstico puro para las tarjetas de poder: valor medio de la variación (1.0)
// y poder base medio (14+4+nivel*2), sin consumir rng ni aplicar la
// Resistencia del rival. Devuelve una estimación para ataque, guardia, curación,
// escudo, mejora y energía recuperada; los campos que no aplican quedan en null.
export function pronosticoHabilidad(actor, habilidad, saludMax = null) {
  const pronostico = {
    tipo: (habilidad && habilidad.tipo) || 'ataque',
    danioAprox: null,
    curacionPct: null,
    curacionAprox: null,
    reduccionPct: null,
    turnos: null,
    reflejaPct: null,
    mejoraEstado: null,
    recuperaEnergia: habilidad && Number(habilidad.recuperaEnergia) > 0 ? Math.floor(Number(habilidad.recuperaEnergia)) : 0,
  };
  if (!habilidad) return pronostico;

  let criatura = null;
  if (actor && typeof actor === 'object') {
    if (actor.atributos && actor.atributos.fuerza != null && actor.nivel != null) {
      criatura = actor;
    } else if (actor.especie && ESPECIES[actor.especie]) {
      try {
        criatura = crearCombatiente(actor);
      } catch {
        criatura = null;
      }
    }
  }

  let maxSalud = null;
  const saludRecibida =
    typeof saludMax === 'number'
      ? saludMax
      : saludMax && typeof saludMax === 'object'
        ? saludMax.saludMax
        : null;
  if (saludRecibida != null && Number.isFinite(Number(saludRecibida))) maxSalud = Number(saludRecibida);
  else if (criatura && criatura.saludMax != null && Number.isFinite(Number(criatura.saludMax))) {
    maxSalud = Number(criatura.saludMax);
  }

  if (pronostico.tipo === 'ataque') {
    if (criatura && Number.isFinite(Number(criatura.nivel))) {
      const nivel = Math.max(1, Math.floor(Number(criatura.nivel) || 1));
      const baseMedia = 14 + 4 + nivel * 2;
      const estadistica = esDanioEspecial(habilidad)
        ? Number(criatura.atributos && criatura.atributos.inteligencia) || 0
        : Number(criatura.atributos && criatura.atributos.fuerza) || 0;
      const ataque = baseMedia + Math.round(estadistica * 0.8);
      let bruto = ataque * (habilidad.potencia || 1) * 1 * multiplicadorFaseAtacante(criatura);

      if (
        habilidad.bonusVidaAlta &&
        criatura.saludMax > 0 &&
        criatura.salud / criatura.saludMax > habilidad.bonusVidaAlta.umbral
      ) {
        bruto *= habilidad.bonusVidaAlta.multiplicador || 1;
      }
      if (habilidad.bonusEstado && tieneEstado(criatura, habilidad.bonusEstado.id)) {
        bruto *= habilidad.bonusEstado.multiplicador || 1;
      }
      let modDanio = 1;
      for (const e of criatura.estados || []) {
        const def = ESTADOS[e.id];
        if (def && typeof def.modDanio === 'number') modDanio *= def.modDanio;
      }
      bruto *= modDanio;

      let golpes = 1;
      const g = habilidad.golpes;
      if (typeof g === 'number' && g >= 1) golpes = Math.floor(g);
      else if (g && typeof g === 'object') {
        const min = Math.max(1, Math.floor(Number(g.min) || 1));
        const max = Math.max(min, Math.floor(Number(g.max) || min));
        golpes = (min + max) / 2;
      }
      const porGolpe = Math.max(1, Math.round(bruto));
      pronostico.danioAprox = Math.max(1, Math.round(porGolpe * golpes));
    }
  } else if (pronostico.tipo === 'guardia') {
    const reduccion =
      habilidad.reduccionDanioTurno != null ? habilidad.reduccionDanioTurno : REDUCCION_GUARDIA_DEFECTO;
    pronostico.reduccionPct = Math.round(clamp(Number(reduccion) || 0, 0, 1) * 100);
    pronostico.turnos = 1;
  } else if (pronostico.tipo === 'soporte' && habilidad.efecto) {
    const efecto = habilidad.efecto;
    if (efecto.tipo === 'escudo') {
      pronostico.reduccionPct = Math.round(clamp(Number(efecto.reduccionDanio) || 0, 0, 0.9) * 100);
      pronostico.turnos = Math.max(1, Math.floor(Number(efecto.duracion) || 1));
      pronostico.reflejaPct = efecto.reflejaEspecial
        ? Math.round(clamp(Number(efecto.reflejaEspecial) || 0, 0, 1) * 100)
        : 0;
    } else if (efecto.tipo === 'curacion') {
      const curaPct = clamp(Number(efecto.curaPct) || 0, 0, 1);
      pronostico.curacionPct = Math.round(curaPct * 100);
      pronostico.curacionAprox = maxSalud != null && maxSalud > 0 ? Math.max(0, Math.round(maxSalud * curaPct)) : null;
    } else if (efecto.tipo === 'mejora' && efecto.estadoId) {
      pronostico.mejoraEstado = efecto.estadoId;
      pronostico.turnos = Math.max(1, Math.floor(Number(efecto.duracion) || 1));
    }
  } else if (pronostico.tipo === 'estado' && habilidad.aplicaEstado) {
    pronostico.turnos = Math.max(1, Math.floor(Number(habilidad.aplicaEstado.turnos) || 1));
  }

  return pronostico;
}

function aplicarDanio(combate, actor, objetivo, cantidad, causa, efectos = null) {
  objetivo.salud = clamp(objetivo.salud - cantidad, 0, objetivo.saludMax);
  registrar(combate, 'sistema', `${causa} inflige ${cantidad} de daño a ${objetivo.nombre} (${objetivo.salud}/${objetivo.saludMax}).`, efectos);
  if (objetivo.salud <= 0) registrar(combate, 'sistema', `${objetivo.nombre} cae.`);
}

// Suma energía a un combatiente sin superar nunca su máximo. Devuelve lo ganado.
function ganarEnergia(c, cantidad) {
  if (!c || !(Number(cantidad) > 0)) return 0;
  const antes = c.energia;
  c.energia = clamp(c.energia + cantidad, 0, c.energiaMax);
  return Math.max(0, c.energia - antes);
}

// Regeneración pasiva de inicio de turno: 5 % del máximo, redondeado al alza,
// con un mínimo de 1 si energiaMax > 0. Sustituye al antiguo +3 plano.
function regenerarEnergiaTurno(c) {
  if (!(c.energiaMax > 0)) return 0;
  const regen = Math.max(1, Math.ceil(c.energiaMax * REGEN_ENERGIA_PCT));
  return ganarEnergia(c, regen);
}

// ---------- Estados ----------

function aplicarEstado(objetivo, aplicaEstado, rng) {
  if (!aplicaEstado || !aplicaEstado.id) return false;
  if (rng() >= (aplicaEstado.probabilidad ?? 1)) return false;
  const turnos = Math.max(1, Math.floor(aplicaEstado.turnos ?? 1));
  const existente = objetivo.estados.find((e) => e.id === aplicaEstado.id);
  if (existente) existente.turnos = Math.max(existente.turnos, turnos);
  else objetivo.estados.push({ id: aplicaEstado.id, turnos });
  return true;
}

// Paso 6: daño periódico y descontar duraciones al final del turno.
function actualizarEstados(combate, rng) {
  for (const lado of LADOS) {
    const c = combate[lado];
    if (!estaVivo(c)) continue;
    for (const e of [...c.estados]) {
      const def = ESTADOS[e.id];
      if (def && def.tipo === 'dano_periodico') {
        const danio = Math.max(1, Math.round(c.saludMax * def.danioPorTurnoPctVida));
        c.salud = clamp(c.salud - danio, 0, c.saludMax);
        registrar(
          combate,
          'sistema',
          `${c.nombre} sufre ${danio} de daño por ${def.nombre.toLowerCase()} (${c.salud}/${c.saludMax}).`,
          { tipo: 'danio', objetivo: c.nombre, cantidad: danio, estado: e.id }
        );
      }
    }
    for (const e of c.estados) e.turnos -= 1;
    c.estados = c.estados.filter((e) => e.turnos > 0);
    if (c.escudoTurnos > 0) {
      c.escudoTurnos -= 1;
      if (c.escudoTurnos === 0) {
        c.escudoReduccion = 0;
        c.escudoRefleja = 0;
      }
    }
  }
  comprobarFase(combate);
}

function comprobarFase(combate) {
  const fase = faseJefe(combate.enemigo);
  if (fase && fase.descripcion !== combate.faseEnemigo) {
    combate.faseEnemigo = fase.descripcion;
    registrar(combate, 'sistema', `${combate.enemigo.nombre} entra en «${fase.descripcion}».`);
  }
}

// ---------- 4. Ejecución de una acción ----------

function ejecutarAccion(combate, lado, accion, rng) {
  const actor = combate[lado];
  const objetivo = combate[otro(lado)];
  if (!estaVivo(actor)) return;

  const congelacion = actor.estados.find((e) => e.id === 'congelacion');
  if (congelacion && rng() < ESTADOS.congelacion.probPerderTurno) {
    registrar(combate, 'sistema', `${actor.nombre} está congelado y pierde el turno.`);
    return;
  }

  switch (accion && accion.tipo) {
    case 'huir': {
      const prob = clamp(
        PROBABILIDAD_HUIDA_BASE + (calcularVelocidad(actor) - calcularVelocidad(objetivo)) * 0.01,
        0.3,
        0.9
      );
      if (rng() < prob) {
        combate.terminado = true;
        combate.resultado = 'huida';
        registrar(combate, 'sistema', `${actor.nombre} huye del combate.`);
      } else {
        registrar(combate, 'sistema', `${actor.nombre} intenta huir y no lo consigue.`);
      }
      return;
    }

    case 'objeto': {
      const objeto = CONSUMIBLES[accion.objetoId];
      if (!objeto) {
        registrar(combate, 'sistema', `${actor.nombre} no encuentra ese objeto.`);
        return;
      }
      const efectos = objeto.efectos || {};
      const partes = [];
      const efectosLinea = [];
      if (efectos.curaSalud) {
        const antes = actor.salud;
        actor.salud = clamp(actor.salud + efectos.curaSalud, 0, actor.saludMax);
        const curados = actor.salud - antes;
        partes.push(`+${curados} salud`);
        if (curados > 0) efectosLinea.push({ tipo: 'curacion', objetivo: actor.nombre, cantidad: curados });
      }
      if (efectos.restauraEnergia) {
        const antes = actor.energia;
        actor.energia = clamp(actor.energia + efectos.restauraEnergia, 0, actor.energiaMax);
        const recuperada = actor.energia - antes;
        partes.push(`+${recuperada} energía`);
        if (recuperada > 0) efectosLinea.push({ tipo: 'energia', objetivo: actor.nombre, cantidad: recuperada });
      }
      if (efectos.quitaEstado) {
        const antes = actor.estados.length;
        actor.estados = actor.estados.filter((e) => e.id !== efectos.quitaEstado);
        if (actor.estados.length < antes) partes.push(`elimina ${efectos.quitaEstado}`);
      }
      const efectosObjeto = efectosLinea.length === 0 ? null : efectosLinea.length === 1 ? efectosLinea[0] : efectosLinea;
      registrar(combate, 'sistema', `${actor.nombre} usa ${objeto.nombre}${partes.length ? `: ${partes.join(', ')}` : ''}.`, efectosObjeto);
      return;
    }

    case 'guardia': {
      actor.guardia = true;
      const guardia = obtenerHabilidad('guardia');
      const reduccion = guardia && guardia.reduccionDanioTurno != null ? guardia.reduccionDanioTurno : REDUCCION_GUARDIA_DEFECTO;
      registrar(combate, 'sistema', `${actor.nombre} se protege (daño recibido reducido este turno).`, {
        tipo: 'defensa',
        objetivo: actor.nombre,
        reduccion,
      });
      return;
    }

    case 'habilidad': {
      let h = obtenerHabilidad(accion.habilidadId);
      if (!h) {
        registrar(combate, 'sistema', `${actor.nombre} no conoce esa habilidad y ataca básicamente.`);
        h = obtenerHabilidad('golpe_basico');
      }
      if (actor.energia < h.costeEnergia) {
        registrar(combate, 'sistema', `${actor.nombre} no tiene energía para ${h.nombre}.`);
        h = obtenerHabilidad('golpe_basico');
      }
      actor.energia = clamp(actor.energia - h.costeEnergia, 0, actor.energiaMax);

      // Golpe básico: +10 de energía al usarlo. Habilidades con
      // `recuperaEnergia`: suman ese valor al usarse (tras pagar su coste).
      const recuperacion = h.id === 'golpe_basico'
        ? ENERGIA_GOLPE_BASICO
        : Math.max(0, Math.floor(Number(h.recuperaEnergia) || 0));
      if (recuperacion > 0) {
        const ganada = ganarEnergia(actor, recuperacion);
        if (ganada > 0) {
          registrar(combate, 'sistema', `${actor.nombre} recobra ${ganada} de energía con ${h.nombre}.`, {
            tipo: 'energia',
            objetivo: actor.nombre,
            cantidad: ganada,
          });
        }
      }

      if (h.tipo === 'soporte' && h.efecto) {
        const efecto = h.efecto;
        if (efecto.tipo === 'escudo') {
          actor.escudoTurnos = Math.max(1, Math.floor(efecto.duracion || 1));
          actor.escudoReduccion = clamp(efecto.reduccionDanio || 0, 0, 0.9);
          actor.escudoRefleja = clamp(efecto.reflejaEspecial || 0, 0, 1);
          const reflejo = actor.escudoRefleja > 0
            ? ` y refleja un ${Math.round(actor.escudoRefleja * 100)}% del daño especial`
            : '';
          registrar(
            combate,
            'sistema',
            `${actor.nombre} usa ${h.nombre} (−${Math.round(efecto.reduccionDanio * 100)}% de daño durante ${actor.escudoTurnos} turnos${reflejo}).`,
            {
              tipo: 'defensa',
              objetivo: actor.nombre,
              reduccion: actor.escudoReduccion,
              turnos: actor.escudoTurnos,
              refleja: actor.escudoRefleja,
            }
          );
          return;
        }
        if (efecto.tipo === 'curacion') {
          const antes = actor.salud;
          const cura = Math.max(0, Math.round(actor.saludMax * clamp(efecto.curaPct || 0, 0, 1)));
          actor.salud = clamp(actor.salud + cura, 0, actor.saludMax);
          const curados = [];
          for (const id of Array.isArray(efecto.quitaEstados) ? efecto.quitaEstados : []) {
            const previos = actor.estados.length;
            actor.estados = actor.estados.filter((e) => e.id !== id);
            if (actor.estados.length < previos) curados.push(id);
          }
          const partes = [`+${actor.salud - antes} salud`];
          if (curados.length) partes.push(`elimina ${curados.join(', ')}`);
          registrar(combate, 'sistema', `${actor.nombre} usa ${h.nombre}: ${partes.join(', ')}.`, {
            tipo: 'curacion',
            objetivo: actor.nombre,
            cantidad: actor.salud - antes,
          });
          return;
        }
        if (efecto.tipo === 'mejora' && efecto.estadoId) {
          const turnos = Math.max(1, Math.floor(efecto.duracion || 1));
          const existente = actor.estados.find((e) => e.id === efecto.estadoId);
          if (existente) existente.turnos = Math.max(existente.turnos, turnos);
          else actor.estados.push({ id: efecto.estadoId, turnos });
          const nombreEstado = (ESTADOS[efecto.estadoId] && ESTADOS[efecto.estadoId].nombre) || efecto.estadoId;
          registrar(combate, 'sistema', `${actor.nombre} usa ${h.nombre}: obtiene ${nombreEstado} (${turnos} turnos).`);
          return;
        }
      }

      // Esquiva: solo frente a habilidades de ataque dirigidas. Se comprueba
      // una vez por acción, antes de precisión; si funciona, daño 0 y el
      // defensor recobra ENERGIA_ESQUIVA. La esquiva no cuesta energía y sigue
      // disponible con energía 0 (decisión documentada en overhaul.md §9).
      if (h.tipo === 'ataque') {
        const probEsquiva = probabilidadEsquiva(objetivo, actor);
        if (probEsquiva > 0 && rng() < probEsquiva) {
          const ganada = ganarEnergia(objetivo, ENERGIA_ESQUIVA);
          registrar(
            combate,
            'sistema',
            `${objetivo.nombre} esquiva ${h.nombre} de ${actor.nombre}${ganada > 0 ? ` (+${ganada} energía)` : ''}.`,
            { tipo: 'esquiva', objetivo: objetivo.nombre, cantidad: 0, energia: ganada }
          );
          return;
        }
      }

      if (rng() >= precisionEfectiva(actor, objetivo, h)) {
        registrar(combate, 'sistema', `${actor.nombre} usa ${h.nombre}... ¡y falla!`);
        return;
      }

      if (h.tipo === 'estado') {
        if (aplicarEstado(objetivo, h.aplicaEstado, rng)) {
          registrar(combate, 'sistema', `${actor.nombre} usa ${h.nombre}: ${objetivo.nombre} sufre ${h.aplicaEstado.id}.`);
        } else {
          registrar(combate, 'sistema', `${actor.nombre} usa ${h.nombre}, pero no surte efecto.`);
        }
        return;
      }

      // tipo 'ataque' (uno o varios golpes)
      const golpes = numeroDeGolpes(h, rng);
      const especial = esDanioEspecial(h);
      let danioTotal = 0;
      for (let golpe = 0; golpe < golpes && estaVivo(objetivo) && estaVivo(actor); golpe++) {
        const reflejaba = especial && objetivo.escudoTurnos > 0 && objetivo.escudoRefleja > 0;
        const detalle = calcularDanioDetalle(actor, objetivo, h, rng, combate);
        const danio = detalle.danio;
        const causa = golpes > 1
          ? `${actor.nombre} usa ${h.nombre} (golpe ${golpe + 1}/${golpes})`
          : `${actor.nombre} usa ${h.nombre}`;
        aplicarDanio(combate, actor, objetivo, danio, causa, {
          tipo: 'danio',
          objetivo: objetivo.nombre,
          cantidad: danio,
          sinMitigacion: detalle.sinMitigacion,
          mitigado: detalle.mitigado,
          critico: detalle.critico,
        });
        danioTotal += danio;
        if (reflejaba && estaVivo(actor)) {
          const reflejado = Math.max(1, Math.round(danio * objetivo.escudoRefleja));
          aplicarDanio(combate, objetivo, actor, reflejado, `La refracción de ${objetivo.nombre}`, {
            tipo: 'danio',
            objetivo: actor.nombre,
            cantidad: reflejado,
          });
        }
      }

      // Robo de vida de Ansia del Abismo: solo en golpes físicos y una vez.
      if (!especial && danioTotal > 0 && estaVivo(actor)) {
        const idxAnsia = actor.estados.findIndex((e) => e.id === 'ansia_abismo');
        if (idxAnsia >= 0) {
          const roboPct = ESTADOS.ansia_abismo.roboVida || 0.25;
          const robo = Math.max(1, Math.round(danioTotal * roboPct));
          const antes = actor.salud;
          actor.salud = clamp(actor.salud + robo, 0, actor.saludMax);
          actor.estados.splice(idxAnsia, 1);
          registrar(combate, 'sistema', `${actor.nombre} drena ${actor.salud - antes} de salud con Ansia del Abismo.`, {
            tipo: 'curacion',
            objetivo: actor.nombre,
            cantidad: actor.salud - antes,
          });
        }
      }

      if (estaVivo(objetivo) && h.aplicaEstado && aplicarEstado(objetivo, h.aplicaEstado, rng)) {
        registrar(combate, 'sistema', `${objetivo.nombre} queda afectado por ${h.aplicaEstado.id}.`);
      }

      // Estados que se aplica el propio atacante tras golpear.
      if (Array.isArray(h.autoaplicaEstados)) {
        for (const estado of h.autoaplicaEstados) {
          if (aplicarEstado(actor, estado, rng)) {
            registrar(combate, 'sistema', `${actor.nombre} queda afectado por ${estado.id}.`);
          }
        }
      }

      // Sonda/revelación: muestra resistencias y debilidades del objetivo.
      if (h.revela) {
        const especieObjetivo = ESPECIES[objetivo.especie];
        const elementos = especieObjetivo && Array.isArray(especieObjetivo.elementos) && especieObjetivo.elementos.length
          ? especieObjetivo.elementos
          : ['normal'];
        registrar(
          combate,
          'sistema',
          `${h.nombre} revela las defensas de ${objetivo.nombre}: resistencias [${elementos.join(', ')}]; debilidades: ninguna registrada.`
        );
      }
      return;
    }

    case 'duda':
      registrar(combate, 'sistema', `${actor.nombre} duda y pierde el turno.`);
      return;

    default:
      registrar(combate, 'sistema', `${actor.nombre} no hace nada.`);
  }
}

// ---------- 7. Resolución ----------

function comprobarFin(combate) {
  const aliadoVivo = estaVivo(combate.aliado);
  const enemigoVivo = estaVivo(combate.enemigo);
  if (aliadoVivo && enemigoVivo) return false;
  combate.terminado = true;
  if (!aliadoVivo && !enemigoVivo) {
    combate.resultado = 'victoria'; // victoria pírrica: el enemigo cayó en el mismo turno
    registrar(combate, 'sistema', 'Ambos caen... el combate se gana por poco.');
  } else if (!enemigoVivo) {
    combate.resultado = 'victoria';
    registrar(combate, 'sistema', `¡Victoria! ${combate.enemigo.nombre} ha sido derrotado.`);
  } else {
    combate.resultado = 'derrota';
    registrar(combate, 'sistema', `Derrota... ${combate.aliado.nombre} no puede seguir.`);
  }
  if (combate.resultado === 'victoria') {
    const vencedor = !enemigoVivo ? combate.aliado : combate.enemigo;
    if (estaVivo(vencedor)) {
      const ganada = ganarEnergia(vencedor, ENERGIA_VICTORIA);
      if (ganada > 0) {
        registrar(combate, 'sistema', `${vencedor.nombre} recobra ${ganada} de energía al ganar.`, {
          tipo: 'energia',
          objetivo: vencedor.nombre,
          cantidad: ganada,
        });
      }
    }
  }
  return true;
}

// ---------- Turno completo (pasos 2→6) ----------

// decision: acción del jugador para el aliado (null/undefined → IA autónoma).
// Mutar el combate y devolverlo; el registro queda en combate.registro.
export function ejecutarTurno(combate, decision = null, rng = Math.random) {
  if (!combate || combate.terminado) return combate;

  // Paso 2: iniciativa con los estados actuales (la ralentización ya aplica).
  combate.turno += 1;
  for (const lado of LADOS) {
    const c = combate[lado];
    if (!estaVivo(c)) continue;
    regenerarEnergiaTurno(c);
    c.guardia = false;
  }
  const iniA = calcularVelocidad(combate.aliado) + rng() * 3;
  const iniE = calcularVelocidad(combate.enemigo) + rng() * 3;
  combate.iniciativas = { aliado: redondear(iniA, 2), enemigo: redondear(iniE, 2) };
  combate.orden = iniA >= iniE ? ['aliado', 'enemigo'] : ['enemigo', 'aliado'];

  // Paso 3: obediencia/autonomía del aliado; paso 4: decisiones.
  const accionAliado = resolverDecisionAliado(combate, decision, rng);
  combate.ultimaAccionAliado = accionAliado; // acción realmente resuelta (obediencia mediante)
  const accionEnemigo = decisionIA(combate.enemigo, combate.aliado, rng);

  for (const lado of combate.orden) {
    if (combate.terminado) break;
    const accion = lado === 'aliado' ? accionAliado : accionEnemigo;
    ejecutarAccion(combate, lado, accion, rng);
    if (comprobarFin(combate)) break;
  }

  if (!combate.terminado) {
    actualizarEstados(combate, rng);
    comprobarFin(combate);
  }
  if (!combate.terminado && combate.turno >= MAX_TURNOS) {
    combate.terminado = true;
    combate.resultado = 'agotamiento';
    registrar(combate, 'sistema', 'El combate se agota sin resolución.');
  }
  return combate;
}

// Combate completo con IA en ambos lados (para simulaciones de balance).
export function simularCombate({ aliado, enemigo, rng = Math.random, maxTurnos = MAX_TURNOS } = {}) {
  const combate = crearCombate({ aliado, enemigo });
  let guardia = 0;
  while (!combate.terminado && guardia < maxTurnos) {
    ejecutarTurno(combate, null, rng);
    guardia += 1;
  }
  if (!combate.terminado) {
    combate.terminado = true;
    combate.resultado = 'agotamiento';
  }
  return combate;
}
