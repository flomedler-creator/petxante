// PETXANTE — vista combate (interfaz, solo DOM y eventos).
// Pantalla de combate por turnos de estilo anime: escena con imagen de fondo
// y sprites; HUD de salud/energía; caja de mensaje; menú Luchar / Objetos /
// Huir con submenús de tarjetas de poder; registro desplegable y
// pantalla de resultado (en la derrota, la animación de debilitamiento se ve
// primero y el resumen espera a que el jugador pulse el botón Salir).
// El motor (js/motor/combate.js) y las recompensas (js/principal.js) deciden;
// esta vista solo pinta y recoge la acción del jugador.
// La delegación de eventos se instala UNA vez (no se acumula al re-render).

import { accionesDisponibles, pronosticoHabilidad } from '../motor/combate.js';
import { listarInventario } from '../motor/inventario.js';
import {
  accionesCombateAnimacion,
  numerosFlotantesCombate,
  planificarPasosCombate,
  duracionPasoCombate,
  RITMO_COMBATE,
} from '../motor/animacion.js';
import {
  FONDO_COMBATE_IMAGEN,
  normalizarEscenario,
} from '../motor/escenarios_combate.js';
import { ESTADOS, obtenerHabilidad } from '../datos/habilidades.js';
import { obtenerEspecie } from '../datos/especies.js';
import { CONSUMIBLES } from '../datos/objetos.js';
import { escaparHtml } from '../nucleo/util.js';
import { htmlSlotAnimacion, montarAnimaciones, destruirAnimaciones } from './animador.js';
import {
  ICONOS_ESTADO,
  iconoEspecie,
  retratoCombateHtml,
  iconoElemento,
  elementoDeEspecie,
  iconoObjeto,
  nombreElemento,
} from './iconos.js';

const TITULOS_RESULTADO = {
  victoria: '¡Victoria!',
  derrota: 'Derrota…',
  huida: '¡Habéis huido!',
  agotamiento: 'El combate se agota',
};

const ICONOS_RESULTADO = {
  victoria: '🏆',
  derrota: '💫',
  huida: '🏃',
  agotamiento: '⏳',
};

const SUBTITULOS_RESULTADO = {
  victoria: '¡Nimbu se alza con la victoria!',
  derrota: 'Nimbu no puede seguir…',
  huida: 'Habéis salido del combate sin recompensas.',
  agotamiento: 'El combate se ha agotado sin resolución.',
};

// Duración de los números flotantes de combate (coincide con la animación CSS).
const DURACION_FLOTANTE_MS = 2400;

function iconoHabilidad(h) {
  if (!h) return '✨';
  if (h.tipo === 'guardia') return '🛡️';
  if (h.tipo === 'soporte') return '✨';
  if (h.tipo === 'estado') return '🌀';
  return iconoElemento(h.elemento);
}

function tipoEfectoCarta(tipo) {
  if (tipo === 'guardia') return 'defensa';
  if (tipo === 'soporte' || tipo === 'estado') return tipo;
  return 'ataque';
}

// Texto corto de efecto para la tarjeta de poder: daño estimado sin la
// Resistencia del rival, % de curación/mitigación, duración u estado aplicado.
function datosEfectoCarta(h, pronostico, tipo) {
  const efectoTipo = tipoEfectoCarta(tipo);
  if (!h || !pronostico) return { efecto: '—', efectoIcono: '✨', efectoTipo };

  if (tipo === 'ataque') {
    if (pronostico.danioAprox == null) return { efecto: '—', efectoIcono: '💥', efectoTipo };
    const golpes = typeof h.golpes === 'number' && h.golpes > 1 ? ` · ×${Math.floor(h.golpes)}` : '';
    return { efecto: `≈${pronostico.danioAprox} daño${golpes}`, efectoIcono: '💥', efectoTipo };
  }

  if (tipo === 'guardia') {
    if (pronostico.reduccionPct == null) return { efecto: '—', efectoIcono: '🛡️', efectoTipo };
    return { efecto: `−${pronostico.reduccionPct}% daño`, efectoIcono: '🛡️', efectoTipo };
  }

  if (tipo === 'soporte' && h.efecto) {
    if (h.efecto.tipo === 'escudo' && pronostico.reduccionPct != null) {
      let texto = `−${pronostico.reduccionPct}% daño`;
      if (pronostico.turnos) texto += ` · ${pronostico.turnos} ${pronostico.turnos === 1 ? 'turno' : 'turnos'}`;
      if (pronostico.reflejaPct > 0) texto += ` · refleja ${pronostico.reflejaPct}%`;
      return { efecto: texto, efectoIcono: '🌫️', efectoTipo };
    }
    if (h.efecto.tipo === 'curacion' && pronostico.curacionPct != null) {
      let texto = `+${pronostico.curacionPct}% salud`;
      if (pronostico.curacionAprox != null) texto += ` · ≈${pronostico.curacionAprox} HP`;
      return { efecto: texto, efectoIcono: '💚', efectoTipo };
    }
    if (h.efecto.tipo === 'mejora') {
      const nombre = (ESTADOS[pronostico.mejoraEstado] && ESTADOS[pronostico.mejoraEstado].nombre) || pronostico.mejoraEstado || 'Mejora';
      const turnos = pronostico.turnos ? ` · ${pronostico.turnos} ${pronostico.turnos === 1 ? 'turno' : 'turnos'}` : '';
      return { efecto: `${nombre}${turnos}`, efectoIcono: '✨', efectoTipo };
    }
  }

  if (tipo === 'estado' && h.aplicaEstado) {
    const nombre = (ESTADOS[h.aplicaEstado.id] && ESTADOS[h.aplicaEstado.id].nombre) || h.aplicaEstado.id;
    const prob = Number(h.aplicaEstado.probabilidad);
    const probTxt = Number.isFinite(prob) ? ` ${Math.round(Math.min(1, Math.max(0, prob)) * 100)}%` : '';
    const turnos = pronostico.turnos ? ` · ${pronostico.turnos} ${pronostico.turnos === 1 ? 'turno' : 'turnos'}` : '';
    return { efecto: `${nombre}${probTxt}${turnos}`, efectoIcono: '🌀', efectoTipo };
  }

  return { efecto: '—', efectoIcono: iconoHabilidad(h), efectoTipo };
}

// Efecto visible de un consumible (salud, energía o estado que elimina).
export function datosEfectoConsumible(objetoId) {
  const objeto = CONSUMIBLES[objetoId];
  const efectos = (objeto && objeto.efectos) || {};
  const partes = [];
  if (efectos.curaSalud) partes.push(`+${efectos.curaSalud} salud`);
  if (efectos.restauraEnergia) partes.push(`+${efectos.restauraEnergia} energía`);
  if (efectos.quitaEstado) {
    const nombre = (ESTADOS[efectos.quitaEstado] && ESTADOS[efectos.quitaEstado].nombre) || efectos.quitaEstado;
    partes.push(`elimina ${String(nombre).toLowerCase()}`);
  }
  const icono = efectos.curaSalud ? '💚' : efectos.restauraEnergia ? '⚡' : '✨';
  return { texto: partes.join(' · '), icono };
}

// Datos de una carta de poder del submenú Luchar: poder (potencia), precisión,
// coste de energía, tipo legible y efecto estimado (daño sin Resistencia,
// curación o mitigación). Se exporta para probarla sin DOM.
export function datosCartaPoder(accion, habilidad = null, actor = null) {
  const h = habilidad || (accion && accion.id ? obtenerHabilidad(accion.id) : null);
  const tipo = (h && h.tipo) || (accion && accion.tipo) || 'ataque';
  const elemento = (h && h.elemento) || 'normal';
  const etiquetaTipo =
    tipo === 'guardia'
      ? 'Defensa'
      : tipo === 'soporte'
      ? 'Apoyo'
      : tipo === 'estado'
      ? 'Control'
      : nombreElemento(elemento);
  const potencia = h ? Number(h.potencia) : NaN;
  const precision = h ? Number(h.precision) : NaN;
  const costeAccion = accion && accion.coste != null ? Number(accion.coste) : NaN;
  const coste = Number.isFinite(costeAccion)
    ? costeAccion
    : h && Number.isFinite(Number(h.costeEnergia))
    ? Number(h.costeEnergia)
    : 0;
  const pronostico = h ? pronosticoHabilidad(actor, h) : null;
  const { efecto, efectoIcono, efectoTipo } = datosEfectoCarta(h, pronostico, tipo);
  return {
    id: (accion && accion.id) || (h && h.id) || null,
    nombre: (accion && accion.nombre) || (h && h.nombre) || '',
    tipo,
    elemento,
    etiquetaTipo,
    poder: Number.isFinite(potencia) && potencia > 0 ? String(potencia) : '—',
    precision: Number.isFinite(precision) && precision > 0 ? `${Math.round(precision * 100)}%` : '—',
    coste,
    disponible: !accion || accion.disponible !== false,
    efecto,
    efectoIcono,
    efectoTipo,
  };
}

function porcentaje(valor, maximo) {
  return maximo > 0 ? Math.max(0, Math.min(100, Math.round((valor / maximo) * 100))) : 0;
}

function estadosDe(c) {
  const chips = [];
  for (const e of c.estados || []) {
    const def = ICONOS_ESTADO[e.id] || { icono: '✨', nombre: e.id };
    chips.push(
      `<span class="chip-estado chip-estado-${escaparHtml(e.id)}">${def.icono} ${escaparHtml(def.nombre)}${
        e.turnos ? ` · ${e.turnos}` : ''
      }</span>`
    );
  }
  if (c.guardia) chips.push('<span class="chip-estado chip-estado-guardia">🛡️ Guardia</span>');
  if (c.escudoTurnos > 0) chips.push(`<span class="chip-estado chip-estado-escudo">🌫️ Escudo · ${c.escudoTurnos}</span>`);
  return chips.length ? `<div class="hud-estados">${chips.join('')}</div>` : '';
}

// Reproduce el vídeo de fondo (silencioso, en bucle) tras pintar la escena.
// Si el navegador pide movimiento reducido, se queda el respaldo CSS.
function activarFondoCombate(raiz) {
  const video = raiz.querySelector('.combate-fondo-video');
  if (!video) return;
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.setAttribute('muted', '');
  if (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    try {
      video.pause();
    } catch {
      /* sin vídeo que pausar */
    }
    return;
  }
  try {
    const intento = video.play();
    if (intento && typeof intento.catch === 'function') intento.catch(() => {});
  } catch {
    /* el respaldo CSS sigue visible */
  }
}

// control = abrirCombate(contenedor, combate, { inventario, escenario, alAccion, alCerrar })
// Devuelve { render, mostrarResultado, cerrar }.
export function abrirCombate(contenedor, combate, opciones = {}) {
  const { alAccion, alCerrar } = opciones;
  const escenario = normalizarEscenario(opciones.escenario);
  let pestana = 'menu'; // 'menu' | 'luchar' | 'objetos' | 'huir'
  let resultadoResumen = null;
  let verRegistro = false;
  let salidaConfirmada = false;
  let lineasVistas = (combate.registro || []).length;
  let renderToken = 0;
  const flotantesActivos = [];
  const anchosPrevios = { enemigo: null, aliadoSalud: null, aliadoEnergia: null };
  let bloqueado = false;
  let pasoToken = 0;
  let controladoresVivos = [];
  let esperaPendiente = null;
  let montajeEscena = Promise.resolve();

  function barraHud(clave, tipo, valor, maximo) {
    const pct = porcentaje(valor, maximo);
    const inicial = anchosPrevios[clave] != null ? anchosPrevios[clave] : pct;
    const baja = tipo === 'salud' && pct <= 30 ? ' baja' : '';
    return `<div class="hud-barra hud-barra-${tipo}${baja}"><i class="js-barra-${clave}" style="width:${inicial}%"></i></div>`;
  }

  function pintaHud(lado) {
    const c = combate[lado];
    const esEnemigo = lado === 'enemigo';
    const claveSalud = esEnemigo ? 'enemigo' : 'aliadoSalud';
    const fase =
      esEnemigo && combate.faseEnemigo ? `<div class="hud-fase">🔥 ${escaparHtml(combate.faseEnemigo)}</div>` : '';
    return `
      <div class="hud-combate ${esEnemigo ? 'hud-enemigo' : 'hud-aliado'}">
        <div class="hud-nombre">
          <span class="hud-emoji">${iconoEspecie(c.especie)}</span>
          <strong>${escaparHtml(c.nombre)}</strong>
          <span class="hud-nivel">Nv ${c.nivel}</span>
        </div>
        ${barraHud(claveSalud, 'salud', c.salud, c.saludMax)}
        <div class="hud-cifras">
          <span>❤️ ${c.salud}/${c.saludMax}</span>
          <span>⚡ ${c.energia}/${c.energiaMax}</span>
        </div>
        ${esEnemigo ? '' : barraHud('aliadoEnergia', 'energia', c.energia, c.energiaMax)}
        ${fase}
        ${estadosDe(c)}
      </div>`;
  }

  // Ilustración estática de arena: combate → retrato → retratoRespaldo →
  // emoji de la especie. Las criaturas sin arte de combate siguen usando su
  // retrato o su emoji.
  function retratoHtml(especie, nombre, especieId) {
    if (!especie) {
      return `<span class="media-criatura combate-media"><span class="media-criatura-emoji" aria-hidden="true">${escaparHtml(
        iconoEspecie(especieId)
      )}</span></span>`;
    }
    return retratoCombateHtml(especie, {
      caja: 'combate-media',
      clase: 'sprite-retrato combate-retrato',
      alt: nombre,
    });
  }

  // Slot animado de la arena: pose trasera para el aliado (battle/back/*) y
  // frontal para el enemigo (battle/front/*). Si la especie no trae manifiesto
  // o el manifiesto no tiene la pose, el reproductor no monta nada y queda el
  // retrato de respaldo.
  function spriteAnimadoHtml(rol, especie, nombre, especieId) {
    const contenido = retratoHtml(especie, nombre, especieId);
    if (!especie || !especie.sprite) return contenido;
    const esAliado = rol === 'aliado';
    return htmlSlotAnimacion({
      manifiesto: especie.sprite,
      animacion: esAliado ? 'battle/back/idle' : 'battle/front/idle',
      vista: esAliado ? 'combateAliado' : 'combateEnemigo',
      clase: 'combate-animacion',
      alt: nombre,
      rol,
      contenido,
    });
  }

  function pintaFlotantes(ahora) {
    if (!flotantesActivos.length) return '';
    const porLado = { aliado: [], enemigo: [] };
    for (const f of flotantesActivos) {
      const lado = f.lado === 'enemigo' ? 'enemigo' : 'aliado';
      const transcurrido = Math.max(0, Math.min(DURACION_FLOTANTE_MS, ahora - f.creado));
      porLado[lado].push(
        `<span class="flotante flotante-${escaparHtml(f.tipo)}" style="animation-delay:-${Math.round(
          transcurrido
        )}ms">${escaparHtml(f.texto)}</span>`
      );
    }
    const grupos = [];
    if (porLado.aliado.length) {
      grupos.push(`<div class="flotantes-grupo flotantes-grupo-aliado">${porLado.aliado.join('')}</div>`);
    }
    if (porLado.enemigo.length) {
      grupos.push(`<div class="flotantes-grupo flotantes-grupo-enemigo">${porLado.enemigo.join('')}</div>`);
    }
    return `<div class="flotantes" aria-hidden="true">${grupos.join('')}</div>`;
  }

  function pintaEscena(ahora = performance.now()) {
    const enemigo = combate.enemigo;
    const aliado = combate.aliado;
    const elementoEnemigo = elementoDeEspecie(enemigo.especie);
    const especieAliado = obtenerEspecie(aliado.especie);
    const especieEnemigo = obtenerEspecie(enemigo.especie);
    const spriteAliado = spriteAnimadoHtml('aliado', especieAliado, aliado.nombre, aliado.especie);
    const spriteEnemigo = spriteAnimadoHtml('enemigo', especieEnemigo, enemigo.nombre, enemigo.especie);
    return `
      <div class="combate-escena combate-escena-${escaparHtml(elementoEnemigo)} combate-escena-${escaparHtml(
        escenario
      )}" data-escenario="${escaparHtml(escenario)}">
        <img class="combate-fondo-imagen" src="${FONDO_COMBATE_IMAGEN}" alt="" aria-hidden="true" draggable="false" decoding="async" />
        <div class="combate-fondo-velo" aria-hidden="true"></div>

        ${pintaHud('enemigo')}

        <div class="combate-ronda">
          <span class="ronda-chip">Turno ${combate.turno}</span>
          <button class="ronda-chip ronda-boton" data-toggle="registro">📜 Registro</button>
        </div>

        <div class="combate-sprite sprite-enemigo" data-sprite="enemigo" data-especie="${escaparHtml(
          enemigo.especie
        )}">${spriteEnemigo}</div>
        <div class="combate-sprite sprite-aliado" data-sprite="aliado" data-especie="${escaparHtml(
          aliado.especie
        )}">${spriteAliado}</div>

        ${pintaFlotantes(ahora)}
        ${pintaHud('aliado')}
      </div>`;
  }

  function pintaMenu() {
    return `
      <div class="combate-panel panel-menu">
        <div class="menu-principal">
          <button class="boton-menu menu-luchar" data-pestana="luchar">
            <span class="menu-icono">⚔️</span>
            <span class="menu-texto">Luchar</span>
            <small>Habilidades</small>
          </button>
          <button class="boton-menu menu-objetos" data-pestana="objetos">
            <span class="menu-icono">🎒</span>
            <span class="menu-texto">Objetos</span>
            <small>Mochila</small>
          </button>
          <button class="boton-menu menu-huir" data-pestana="huir">
            <span class="menu-icono">🏃</span>
            <span class="menu-texto">Huir</span>
            <small>Escapar</small>
          </button>
        </div>
      </div>`;
  }

  function pintaSubmenu(titulo) {
    return `<div class="submenu-cabecera">
      <button class="boton-volver" data-pestana="menu">‹ Volver</button>
      <span class="submenu-titulo">${titulo}</span>
    </div>`;
  }

  function pintaMovimientos() {
    const cartas = accionesDisponibles(combate.aliado)
      .map((a) => {
        const h = obtenerHabilidad(a.id);
        const carta = datosCartaPoder(a, h, combate.aliado);
        const accion = JSON.stringify(
          a.id === 'guardia' ? { tipo: 'guardia' } : { tipo: 'habilidad', habilidadId: a.id }
        );
        return `<button class="carta-mov carta-poder mov-${escaparHtml(carta.elemento)} mov-tipo-${escaparHtml(
          carta.tipo
        )}" data-accion-json="${escaparHtml(accion)}" ${a.disponible ? '' : 'disabled'}>
          <span class="mov-cabecera">
            <span class="mov-icono">${iconoHabilidad(h)}</span>
            <span class="mov-nombre">${escaparHtml(a.nombre)}</span>
          </span>
          <span class="mov-poderes">
            <span class="mov-poder"><span class="mov-poder-etiqueta">💥 Poder</span><b>${escaparHtml(
              carta.poder
            )}</b></span>
            <span class="mov-poder"><span class="mov-poder-etiqueta">🎯 Precisión</span><b>${escaparHtml(
              carta.precision
            )}</b></span>
            <span class="mov-poder"><span class="mov-poder-etiqueta">⚡ Coste</span><b>${carta.coste}</b></span>
            <span class="mov-poder mov-poder-tipo mov-poder-tipo-${escaparHtml(
              carta.tipo
            )}"><span class="mov-poder-etiqueta">Tipo</span><b>${escaparHtml(carta.etiquetaTipo)}</b></span>
            <span class="mov-poder mov-efecto mov-efecto-${escaparHtml(
              carta.efectoTipo
            )}"><span class="mov-poder-etiqueta">${carta.efectoIcono} Efecto</span><b>${escaparHtml(
              carta.efecto
            )}</b></span>
          </span>
          <span class="mov-desc">${escaparHtml((h && h.descripcion) || '')}</span>
          ${a.disponible ? '' : '<span class="mov-aviso">⚡ Sin energía suficiente</span>'}
        </button>`;
      })
      .join('');
    return `<div class="combate-panel">
      ${pintaSubmenu(`⚔️ ¿Qué hará ${escaparHtml(combate.aliado.nombre)}?`)}
      <div class="rejilla-movimientos">${cartas}</div>
    </div>`;
  }

  function pintaObjetos() {
    const consumibles = listarInventario(opciones.inventario || {}).filter(
      (o) => o.tipo === 'consumible' && o.cantidad > 0
    );
    const cartas = consumibles.length
      ? consumibles
          .map((o) => {
            const efectoObjeto = datosEfectoConsumible(o.id);
            return `<button class="carta-mov carta-item" data-accion-json="${escaparHtml(
              JSON.stringify({ tipo: 'objeto', objetoId: o.id })
            )}">
              <span class="mov-cabecera">
                <span class="mov-icono">${iconoObjeto(o.id)}</span>
                <span class="mov-nombre">${escaparHtml(o.nombre)}</span>
                <span class="mov-coste mov-cantidad">×${o.cantidad}</span>
              </span>
              <span class="mov-tipo">Objeto · un uso</span>
              ${
                efectoObjeto.texto
                  ? `<span class="mov-efecto-item">${efectoObjeto.icono} ${escaparHtml(efectoObjeto.texto)}</span>`
                  : ''
              }
              <span class="mov-desc">${escaparHtml(o.descripcion || '')}</span>
            </button>`;
          })
          .join('')
      : '<p class="vacio">🎒 No llevas consumibles. Puedes comprarlos en la tienda del mapa.</p>';
    return `<div class="combate-panel">
      ${pintaSubmenu('🎒 Mochila')}
      <div class="rejilla-movimientos">${cartas}</div>
    </div>`;
  }

  function pintaHuir() {
    return `<div class="combate-panel">
      ${pintaSubmenu('🏃 Huir')}
      <div class="panel-huir">
        <p>La huida depende de la velocidad de Nimbu y no da recompensas. ¿Intentarlo?</p>
        <button class="boton boton-peligroso boton-gigante" data-accion-json="${escaparHtml(
          JSON.stringify({ tipo: 'huir' })
        )}">🏃 Intentar huir</button>
      </div>
    </div>`;
  }

  function pintaPanel() {
    let html;
    if (pestana === 'luchar') html = pintaMovimientos();
    else if (pestana === 'objetos') html = pintaObjetos();
    else if (pestana === 'huir') html = pintaHuir();
    else html = pintaMenu();
    // Durante la reproducción por pasos el panel queda bloqueado y avisado.
    if (bloqueado) {
      html = html.replace('class="combate-panel', 'class="combate-panel panel-bloqueado');
      html = html.replace(
        /^(\s*<div class="combate-panel[^>]*>)/,
        '$1<div class="panel-bloqueado-aviso">⏳ Turno en curso…</div>'
      );
    }
    return html;
  }

  function pintaRegistro() {
    const lineas = (combate.registro || [])
      .slice(-80)
      .map(
        (r) =>
          `<div class="registro-linea actor-${escaparHtml(r.actor)}"><span class="registro-turno">T${r.turno}</span>${escaparHtml(
            r.texto
          )}</div>`
      )
      .join('');
    return `<div class="registro-overlay">
      <div class="registro-caja" role="dialog" aria-label="Registro del combate">
        <div class="registro-cabecera">
          <strong>📜 Registro del combate</strong>
          <button class="registro-cerrar" data-accion-registro="cerrar" aria-label="Cerrar registro">✕</button>
        </div>
        <div class="registro-lineas" id="combate-registro">${lineas || '<p class="vacio">Sin movimientos todavía.</p>'}</div>
      </div>
    </div>`;
  }

  // En la derrota el resultado no tapa la escena de golpe: la criatura se
  // debilita a la vista y abajo queda un panel con un botón Salir que late muy
  // despacio. El resumen aparece cuando el jugador pulsa Salir.
  function esperaSalidaDerrota() {
    return !!combate.terminado && combate.resultado === 'derrota' && !salidaConfirmada;
  }

  function pintaDerrotaPendiente() {
    const nombre = escaparHtml(combate.aliado.nombre);
    return `<div class="combate-panel panel-derrota">
      <div class="derrota-aviso">
        <span class="derrota-aviso-icono" aria-hidden="true">💫</span>
        <div class="derrota-aviso-texto">
          <strong>${nombre} no puede seguir…</strong>
          <p>Ha caído en combate. Pulsa <b>Salir</b> para ver el resumen.</p>
        </div>
      </div>
      <button id="combate-salir" class="boton-salir-combate" type="button" data-accion-salida="1">
        <span class="salir-icono" aria-hidden="true">🚪</span>
        <span>Salir</span>
      </button>
    </div>`;
  }

  function pintaResultado() {
    const r = combate.resultado || 'agotamiento';
    const lineas = (resultadoResumen && resultadoResumen.lineas) || [];
    return `<div class="combate-resultado resultado-${escaparHtml(r)}">
      <div class="resultado-icono">${ICONOS_RESULTADO[r] || '✨'}</div>
      <h2>${TITULOS_RESULTADO[r] || escaparHtml(r)}</h2>
      <p class="resultado-sub">${SUBTITULOS_RESULTADO[r] || ''}</p>
      ${
        lineas.length
          ? `<ul class="resultado-lineas">${lineas.map((l) => `<li>${escaparHtml(l)}</li>`).join('')}</ul>`
          : ''
      }
      <button id="combate-continuar" class="boton-continuar">Continuar ✨</button>
    </div>`;
  }

  // Espera cancelable (la cancela cerrar() o el inicio de otra secuencia).
  function esperar(ms) {
    return new Promise((resolve) => {
      if (esperaPendiente) clearTimeout(esperaPendiente.id);
      const id = setTimeout(() => {
        esperaPendiente = null;
        resolve();
      }, Math.max(0, Number(ms) || 0));
      esperaPendiente = { id, resolver: resolve };
    });
  }

  function cancelarEspera() {
    if (!esperaPendiente) return;
    const { id, resolver } = esperaPendiente;
    esperaPendiente = null;
    clearTimeout(id);
    resolver();
  }

  // Mensaje de combate con la última línea del registro y el panel actual.
  // Con `ocupado` el panel sale bloqueado y avisado (turno en curso).
  function htmlMensajeCombate(ocupado) {
    const registro = combate.registro || [];
    const ultima = registro.length ? registro[registro.length - 1].texto : '¡Que empiece el combate!';
    return `
        <div class="combate-mensaje${ocupado ? ' ocupado' : ''}">
          <span class="mensaje-icono">💬</span>
          <p>${escaparHtml(ultima)}</p>
        </div>
        ${pintaPanel()}`;
  }

  // HTML de la zona inferior (mensaje + panel, derrota pendiente o resultado).
  // Los repintados parciales reconstruyen solo esta zona y el registro.
  function htmlInferior() {
    if (combate.terminado) {
      const inferior = esperaSalidaDerrota() ? pintaDerrotaPendiente() : pintaResultado();
      return inferior;
    }
    return htmlMensajeCombate(false);
  }

  // Reemplaza la zona inferior (y el registro si está abierto) sin tocar
  // .combate-escena ni sus animaciones. Devuelve false si no hay escena.
  function pintarZonaInferior(html) {
    const raiz = contenedor.querySelector('.combate');
    const escena = raiz && raiz.querySelector('.combate-escena');
    if (!raiz || !escena) return false;
    for (const hijo of Array.from(raiz.children)) {
      if (hijo !== escena) hijo.remove();
    }
    escena.insertAdjacentHTML('afterend', `${html}${verRegistro ? pintaRegistro() : ''}`);
    const registroEl = contenedor.querySelector('#combate-registro');
    if (registroEl) registroEl.scrollTop = registroEl.scrollHeight;
    return true;
  }

  // Repintado parcial de la zona inferior según el estado del combate.
  function pintarInferior() {
    return pintarZonaInferior(htmlInferior());
  }

  // Actualiza en su sitio la ronda y los HUD (cifras, barras, estados y fase)
  // sin tocar los sprites ni sus controladores de animación.
  function actualizarHudEscena() {
    const chipTurno = contenedor.querySelector('.combate-ronda .ronda-chip:not(.ronda-boton)');
    if (chipTurno) chipTurno.textContent = `Turno ${combate.turno}`;
    for (const lado of ['enemigo', 'aliado']) {
      const actual = contenedor.querySelector(lado === 'enemigo' ? '.hud-enemigo' : '.hud-aliado');
      if (!actual) continue;
      const plantilla = document.createElement('div');
      plantilla.innerHTML = pintaHud(lado);
      const nuevo = plantilla.firstElementChild;
      if (nuevo) actual.replaceWith(nuevo);
    }
  }

  // Pintado completo de la escena: solo se usa al abrir el combate o si la
  // escena aún no existe. Si el combate ya terminó deja la pose final; si no,
  // el idle. Pestañas, registro, resultado y fin de turno usan pintarInferior().
  function pintar(ahora = performance.now()) {
    const enemigo = combate.enemigo;
    const aliado = combate.aliado;

    const planPintado = combate.terminado
      ? accionesCombateAnimacion([], {
          nombreAliado: aliado.nombre,
          nombreEnemigo: enemigo.nombre,
          terminado: true,
          resultado: combate.resultado,
          aliadoVivo: aliado.salud > 0,
          enemigoVivo: enemigo.salud > 0,
          nombresObjetos: Object.values(CONSUMIBLES).map((o) => o.nombre),
        })
      : { aliado: [], enemigo: [], mantener: false };
    const golpeEnemigo = planPintado.enemigo.includes('hurt');
    const golpeAliado = planPintado.aliado.includes('hurt');

    // Detiene las animaciones anteriores antes de rehacer la escena.
    destruirAnimaciones(contenedor);
    controladoresVivos = [];
    const tokenRender = ++renderToken;
    contenedor.innerHTML = `<div class="combate">${pintaEscena(ahora)}${htmlInferior()}${verRegistro ? pintaRegistro() : ''}</div>`;
    activarFondoCombate(contenedor);

    // Animación de barras: arrancan en el valor anterior y transicionan al nuevo.
    if (combate.terminado) {
      // En la pantalla de resultado las barras ya no están visibles en el panel,
      // pero la escena sigue mostrándolas; se fijan a su valor final.
      for (const [clave, valor] of Object.entries({
        enemigo: porcentaje(enemigo.salud, enemigo.saludMax),
        aliadoSalud: porcentaje(aliado.salud, aliado.saludMax),
        aliadoEnergia: porcentaje(aliado.energia, aliado.energiaMax),
      })) {
        const el = contenedor.querySelector(`.js-barra-${clave}`);
        if (el) el.style.width = `${valor}%`;
        anchosPrevios[clave] = valor;
      }
    } else {
      const nuevos = {
        enemigo: porcentaje(enemigo.salud, enemigo.saludMax),
        aliadoSalud: porcentaje(aliado.salud, aliado.saludMax),
        aliadoEnergia: porcentaje(aliado.energia, aliado.energiaMax),
      };
      for (const [clave, valor] of Object.entries(nuevos)) {
        const el = contenedor.querySelector(`.js-barra-${clave}`);
        if (!el) continue;
        if (anchosPrevios[clave] != null && anchosPrevios[clave] !== valor) {
          requestAnimationFrame(() => {
            el.style.width = `${valor}%`;
          });
        } else {
          el.style.width = `${valor}%`;
        }
      }
      Object.assign(anchosPrevios, nuevos);
    }

    // Sacudida de sprites por golpes recibidos.
    if (golpeEnemigo) {
      const sprite = contenedor.querySelector('[data-sprite="enemigo"]');
      if (sprite) sprite.classList.add('sacudida');
    }
    if (golpeAliado) {
      const sprite = contenedor.querySelector('[data-sprite="aliado"]');
      if (sprite) sprite.classList.add('sacudida');
    }

    const registroEl = contenedor.querySelector('#combate-registro');
    if (registroEl) registroEl.scrollTop = registroEl.scrollHeight;

    // Monta los sprites animados y reproduce la pose final si el combate ya
    // terminó (idle si sigue en curso). Si la escena se vuelve a pintar antes
    // de terminar la carga, el token descarta las instancias antiguas.
    montajeEscena = montarAnimaciones(contenedor).then((instancias) => {
      if (tokenRender !== renderToken) {
        for (const { controlador } of instancias) controlador.destruir();
        return;
      }
      controladoresVivos = instancias.map(({ slot, controlador }) => ({ slot, controlador }));
      for (const { slot, controlador } of instancias) {
        const rol = slot.dataset.animacionRol === 'enemigo' ? 'enemigo' : 'aliado';
        const acciones = planPintado[rol];
        if (!acciones || !acciones.length) continue;
        const prefijo = rol === 'aliado' ? 'battle/back' : 'battle/front';
        controlador.reproducirSecuencia(
          acciones.map((accion) => `${prefijo}/${accion}`),
          { mantenerUltima: planPintado.mantener }
        );
      }
    });
  }

  // Refleja la instantánea aproximada del turno en las cifras del HUD y en las
  // barras (que ya tienen transition CSS de 0.35 s).
  function pintarHudInstantanea(instantanea) {
    const hudEnemigo = contenedor.querySelector('.hud-enemigo .hud-cifras');
    if (hudEnemigo) {
      hudEnemigo.innerHTML = `<span>❤️ ${instantanea.enemigo.salud}/${combate.enemigo.saludMax}</span><span>⚡ ${instantanea.enemigo.energia}/${combate.enemigo.energiaMax}</span>`;
    }
    const hudAliado = contenedor.querySelector('.hud-aliado .hud-cifras');
    if (hudAliado) {
      hudAliado.innerHTML = `<span>❤️ ${instantanea.aliado.salud}/${combate.aliado.saludMax}</span><span>⚡ ${instantanea.aliado.energia}/${combate.aliado.energiaMax}</span>`;
    }
    const barras = [
      ['enemigo', instantanea.enemigo.salud, combate.enemigo.saludMax],
      ['aliadoSalud', instantanea.aliado.salud, combate.aliado.saludMax],
      ['aliadoEnergia', instantanea.aliado.energia, combate.aliado.energiaMax],
    ];
    for (const [clave, valor, maximo] of barras) {
      const pct = porcentaje(valor, maximo);
      const el = contenedor.querySelector(`.js-barra-${clave}`);
      if (el) el.style.width = `${pct}%`;
      anchosPrevios[clave] = pct;
    }
  }

  function sacudirSprite(rol) {
    const sprite = contenedor.querySelector(`[data-sprite="${rol}"]`);
    if (!sprite) return;
    sprite.classList.remove('sacudida');
    void sprite.offsetWidth;
    sprite.classList.add('sacudida');
  }

  // Reemplaza el overlay .flotantes (o lo inserta antes del HUD aliado).
  function actualizarOverlayFlotantes() {
    const html = pintaFlotantes(performance.now());
    const actual = contenedor.querySelector('.flotantes');
    const escena = contenedor.querySelector('.combate-escena');
    if (!html) {
      if (actual) actual.remove();
      return;
    }
    const plantilla = document.createElement('div');
    plantilla.innerHTML = html;
    const nodo = plantilla.firstElementChild;
    if (!nodo) return;
    if (actual) {
      if (actual.parentNode) actual.parentNode.replaceChild(nodo, actual);
      return;
    }
    if (!escena) return;
    const hudAliado = escena.querySelector('.hud-aliado');
    if (hudAliado && hudAliado.parentNode === escena) escena.insertBefore(nodo, hudAliado);
    else escena.appendChild(nodo);
  }

  // Reproduce el turno paso a paso con la entrada bloqueada: mensaje, flotantes,
  // barras aproximadas y poses; al acabar repinta o deja fija la pose final.
  async function reproducirPasos(pasos, token) {
    const enemigo = combate.enemigo;
    const aliado = combate.aliado;
    const registro = combate.registro || [];

    bloqueado = true;
    cancelarEspera();

    const acotar = (valor, maximo) => Math.max(0, Math.min(Number(maximo) || 0, valor));
    const instantanea = {
      aliado: { salud: aliado.salud, energia: aliado.energia },
      enemigo: { salud: enemigo.salud, energia: enemigo.energia },
    };

    // Instantánea inicial: valores actuales revertidos con TODOS los flotantes
    // del turno (el motor ya los ha aplicado a los combatientes).
    const flotantesTurno = numerosFlotantesCombate(
      pasos.flatMap((paso) => paso.lineas),
      { nombreAliado: aliado.nombre, nombreEnemigo: enemigo.nombre }
    );
    const revertir = (lado, f) => {
      const c = combate[lado];
      const s = instantanea[lado];
      if (!c || !s) return;
      if (f.tipo === 'danio' || f.tipo === 'critico') s.salud = acotar(s.salud + f.valor, c.saludMax);
      else if (f.tipo === 'curacion') s.salud = acotar(s.salud - f.valor, c.saludMax);
      else if (f.tipo === 'energia') s.energia = acotar(s.energia - f.valor, c.energiaMax);
    };
    for (const f of flotantesTurno) revertir(f.lado === 'enemigo' ? 'enemigo' : 'aliado', f);

    // Las barras arrancan en la instantánea revertida.
    anchosPrevios.enemigo = porcentaje(instantanea.enemigo.salud, enemigo.saludMax);
    anchosPrevios.aliadoSalud = porcentaje(instantanea.aliado.salud, aliado.saludMax);
    anchosPrevios.aliadoEnergia = porcentaje(instantanea.aliado.energia, aliado.energiaMax);

    const ultimaRegistro = registro.length ? registro[registro.length - 1].texto : '¡Que empiece el combate!';
    const primeraLinea =
      pasos[0] && pasos[0].lineas.length
        ? String(pasos[0].lineas[pasos[0].lineas.length - 1].texto || '')
        : ultimaRegistro;
    // Reutiliza la escena y los controladores ya montados: se refrescan ronda,
    // HUD, mensaje y panel sin destruir las animaciones. Así el sprite no
    // destella con el retrato frontal y la pose final no se reinicia.
    if (!contenedor.querySelector('.combate-escena')) pintar();
    const tokenMontaje = renderToken;
    actualizarHudEscena();
    pintarZonaInferior(htmlMensajeCombate(true));
    const cajaMensaje = contenedor.querySelector('.combate-mensaje p');
    if (cajaMensaje) cajaMensaje.innerHTML = escaparHtml(primeraLinea);
    pintarHudInstantanea(instantanea);

    // Espera al montaje de la escena inicial (los controladores vivos se
    // reutilizan; no se vuelve a montar nada).
    await montajeEscena;
    if (token !== pasoToken || tokenMontaje !== renderToken) return;

    // Pausa inicial para ver el idle antes del primer paso.
    await esperar(RITMO_COMBATE.inicio);
    if (token !== pasoToken || tokenMontaje !== renderToken) {
      if (token === pasoToken) bloqueado = false;
      return;
    }

    for (let i = 0; i < pasos.length; i++) {
      const paso = pasos[i];
      if (token !== pasoToken || tokenMontaje !== renderToken) {
        if (token === pasoToken) bloqueado = false;
        return;
      }

      const nuevas = paso.lineas;
      const numeros = numerosFlotantesCombate(nuevas, {
        nombreAliado: aliado.nombre,
        nombreEnemigo: enemigo.nombre,
      });
      const ahora = performance.now();
      for (const numero of numeros) flotantesActivos.push({ creado: ahora, ...numero });

      // Mensaje del paso: su última línea (si la hay).
      if (nuevas.length) {
        const p = contenedor.querySelector('.combate-mensaje p');
        if (p) p.innerHTML = escaparHtml(String(nuevas[nuevas.length - 1].texto || ''));
      }

      // Overlay de números flotantes.
      actualizarOverlayFlotantes();

      // HUD y barras aproximados: se aplican los flotantes del paso; en el
      // último paso se usan los valores reales del combate.
      for (const numero of numeros) {
        const lado = numero.lado === 'enemigo' ? 'enemigo' : 'aliado';
        const c = combate[lado];
        const s = instantanea[lado];
        if (numero.tipo === 'danio' || numero.tipo === 'critico') {
          s.salud = Math.max(0, Math.min(c.saludMax, s.salud - numero.valor));
        } else if (numero.tipo === 'curacion') {
          s.salud = Math.max(0, Math.min(c.saludMax, s.salud + numero.valor));
        } else if (numero.tipo === 'energia') {
          s.energia = Math.max(0, Math.min(c.energiaMax, s.energia + numero.valor));
        }
      }
      if (i === pasos.length - 1) {
        instantanea.aliado.salud = aliado.salud;
        instantanea.aliado.energia = aliado.energia;
        instantanea.enemigo.salud = enemigo.salud;
        instantanea.enemigo.energia = enemigo.energia;
      }
      pintarHudInstantanea(instantanea);

      // Poses del paso en los sprites montados.
      const duracionLado = { aliado: 0, enemigo: 0 };
      for (const { slot, controlador } of controladoresVivos) {
        const rol = slot.dataset.animacionRol === 'enemigo' ? 'enemigo' : 'aliado';
        const acciones = (paso.plan && paso.plan[rol]) || [];
        if (!acciones.length) continue;
        const prefijo = rol === 'aliado' ? 'battle/back' : 'battle/front';
        const nombresPoses = acciones.map((accion) => `${prefijo}/${accion}`);
        controlador.reproducirSecuencia(nombresPoses, { mantenerUltima: !!paso.plan.mantener });
        duracionLado[rol] = controlador.duracionSecuencia(nombresPoses);
      }
      if (((paso.plan && paso.plan.enemigo) || []).includes('hurt')) sacudirSprite('enemigo');
      if (((paso.plan && paso.plan.aliado) || []).includes('hurt')) sacudirSprite('aliado');

      // Espera legible del paso (temporizador cancelable por token).
      await esperar(duracionPasoCombate(paso, { duracionesAnimacion: duracionLado, velocidad: 1 }));
      if (token !== pasoToken || tokenMontaje !== renderToken) {
        if (token === pasoToken) bloqueado = false;
        return;
      }
    }

    bloqueado = false;
    if (combate.terminado && !esperaSalidaDerrota() && !resultadoResumen) {
      // Victoria/huida/agotamiento recién terminados: se dejan la escena y la
      // pose final fijas con el mensaje final; principal abrirá el resultado.
      if (!pintarZonaInferior(htmlMensajeCombate(false))) pintar();
    } else {
      // Turno en curso, derrota pendiente o resultado ya disponible: se repinta
      // solo la zona inferior y la pose final no se reinicia.
      if (!pintarInferior()) pintar();
    }
  }

  // Nuevo turno: con líneas nuevas se reproducen por pasos reutilizando la
  // escena; sin líneas nuevas (pestañas, registro, Salir, resultado, apertura)
  // solo se repinta la zona inferior (o toda la escena si aún no existe).
  async function render() {
    const enemigo = combate.enemigo;
    const aliado = combate.aliado;
    const registro = combate.registro || [];

    // Líneas nuevas desde el último pintado.
    const nuevas = registro.slice(lineasVistas);
    lineasVistas = registro.length;

    // Poda de flotantes antiguos (coincide con la animación CSS de 2,4 s).
    const ahora = performance.now();
    for (let i = flotantesActivos.length - 1; i >= 0; i--) {
      if (ahora - flotantesActivos[i].creado > DURACION_FLOTANTE_MS) flotantesActivos.splice(i, 1);
    }

    if (nuevas.length === 0) {
      // Sin líneas nuevas (pestañas, registro, Salir, resultado, apertura): se
      // repinta solo la zona inferior y la escena con sus animaciones sigue
      // intacta; si aún no hay escena (apertura), se pinta todo.
      if (!pintarInferior()) pintar();
      return;
    }

    const token = ++pasoToken;
    const pasos = planificarPasosCombate(nuevas, {
      nombreAliado: aliado.nombre,
      nombreEnemigo: enemigo.nombre,
      terminado: !!combate.terminado,
      resultado: combate.resultado,
      aliadoVivo: aliado.salud > 0,
      enemigoVivo: enemigo.salud > 0,
      nombresObjetos: Object.values(CONSUMIBLES).map((o) => o.nombre),
    });
    await reproducirPasos(pasos, token);
  }

  // Un único listener delegado durante toda la vida del combate.
  const onClick = (evento) => {
    if (bloqueado) return;
    const overlay = evento.target.closest('.registro-overlay');
    if (overlay) {
      if (evento.target === overlay || evento.target.closest('[data-accion-registro="cerrar"]')) {
        verRegistro = false;
        render();
      }
      return;
    }
    const toggleRegistro = evento.target.closest('[data-toggle="registro"]');
    if (toggleRegistro) {
      verRegistro = true;
      render();
      return;
    }
    const salirBtn = evento.target.closest('[data-accion-salida]');
    if (salirBtn) {
      if (esperaSalidaDerrota()) {
        salidaConfirmada = true;
        render();
      }
      return;
    }
    const pestanaBtn = evento.target.closest('button[data-pestana]');
    if (pestanaBtn) {
      pestana = pestanaBtn.dataset.pestana;
      render();
      return;
    }
    const accionBtn = evento.target.closest('button[data-accion-json]');
    if (accionBtn && !accionBtn.disabled && !combate.terminado && alAccion) {
      pestana = 'menu';
      try {
        alAccion(JSON.parse(accionBtn.dataset.accionJson));
      } catch (error) {
        if (opciones.alError) opciones.alError(error);
      }
      return;
    }
    if (evento.target.closest('#combate-continuar') && alCerrar) alCerrar();
  };
  contenedor.addEventListener('click', onClick);

  function mostrarResultado(resumen) {
    resultadoResumen = resumen || { lineas: [] };
    render();
  }

  function cerrar() {
    pasoToken += 1;
    bloqueado = false;
    cancelarEspera();
    contenedor.removeEventListener('click', onClick);
    renderToken += 1;
    destruirAnimaciones(contenedor);
    controladoresVivos = [];
    contenedor.classList.add('oculto');
    contenedor.innerHTML = '';
  }

  contenedor.classList.remove('oculto');
  render();

  return { render, mostrarResultado, cerrar };
}
