// PETXANTE — vista ficha de Nimbu (interfaz, solo DOM y eventos).
// Estado, atributos, clase, obediencia, personalidad y acciones de descanso.
// La lógica vive en js/principal.js (ctx).

import { atributosNimbu } from '../nucleo/estado.js';
import { calcularVelocidad } from '../motor/velocidad.js';
import { obedienciaEfectiva, etiquetaObediencia } from '../motor/obediencia.js';
import { resumenMemoria } from '../motor/ia_brumel.js';
import { xpRestante, porcentajeNivel, tramoDeNivel } from '../motor/progresion.js';
import {
  resumenRitmo,
  bonoPorHora,
  formatearHora,
  MIN_MUESTRAS,
} from '../motor/ritmo.js';
import { resumenEntrenamiento } from '../motor/entrenamiento.js';
import { escaparHtml, distanciaMetros, fechaLocalIso } from '../nucleo/util.js';
import { formatearNumero } from '../nucleo/constantes.js';
import { obtenerEspecie } from '../datos/especies.js';
import { obtenerClase } from '../datos/clases.js';
import { RECETAS, obtenerObjeto } from '../datos/objetos.js';
import { obtenerHabilidad } from '../datos/habilidades.js';
import { requisitosEvolucion, puedeEvolucionar } from '../motor/evolucion.js';
import { MAX_HABILIDADES, ofertaHabilidad, aprendizajeDeEspecie } from '../motor/habilidades.js';
import { cantidadObjeto, recetaPosible } from '../motor/inventario.js';
import {
  ICONOS_ATRIBUTO,
  iconoEspecie,
  elementoDeEspecie,
  nombreElemento,
  iconoElemento,
  iconoObjeto,
} from './iconos.js';
import { htmlSlotAnimacion, montarAnimaciones } from './animador.js';

const NOMBRES_ATRIBUTOS_ES = {
  vida: 'Vida',
  fuerza: 'Fuerza',
  inteligencia: 'Inteligencia',
  resistencia: 'Resistencia',
  agilidad: 'Agilidad',
  energia: 'Energía',
};

const DIMENSIONES_OBEDIENCIA = [
  { clave: 'confianza', nombre: 'Confianza', icono: '🤝' },
  { clave: 'disciplina', nombre: 'Disciplina', icono: '🎯' },
  { clave: 'vinculo', nombre: 'Vínculo', icono: '💞' },
  { clave: 'independencia', nombre: 'Independencia', icono: '🕊️' },
  { clave: 'estres', nombre: 'Estrés', icono: '😰' },
];

const NOMBRES_PATRON = {
  proteccion: 'Protección',
  paciencia: 'Paciencia',
  agresividad: 'Agresividad',
  constancia: 'Constancia',
  impulsividad: 'Impulsividad',
  estrategia: 'Estrategia',
};

function barra(valor, maximo, clase = '') {
  const pct = maximo > 0 ? Math.max(0, Math.min(100, Math.round((valor / maximo) * 100))) : 0;
  const claseBaja = clase === 'salud' && pct <= 30 ? ' baja' : '';
  return `<div class="barra"><div class="barra-relleno ${clase}${claseBaja}" style="width:${pct}%"></div></div>`;
}

function formatoDistancia(metros) {
  const m = Math.max(0, Math.round(Number(metros) || 0));
  return m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${m} m`;
}

// ---------- Habilidades y evolución (presentación) ----------

function iconoHabilidadFicha(h) {
  if (!h) return '✨';
  if (h.tipo === 'soporte') return '✨';
  if (h.tipo === 'estado') return '🌀';
  return iconoElemento(h.elemento);
}

function tipoHabilidadTexto(h) {
  if (!h) return '';
  if (h.tipo === 'soporte') return 'Apoyo';
  if (h.tipo === 'estado') return 'Control';
  return nombreElemento(h.elemento);
}

function detalleHabilidad(h) {
  if (!h) return '';
  const partes = [`⚡ ${h.costeEnergia || 0}`];
  if (h.potencia) partes.push(`Potencia ${h.potencia}`);
  if (h.precision) partes.push(`Precisión ${Math.round(h.precision * 100)}%`);
  if (h.tipo === 'estado' && h.aplicaEstado) partes.push(`Aplica ${h.aplicaEstado.id}`);
  return partes.join(' · ');
}

function filaHabilidad(id) {
  const h = obtenerHabilidad(id);
  if (!h) return '';
  return `<div class="habilidad-fila">
    <span class="objeto-icono">${iconoHabilidadFicha(h)}</span>
    <div class="datos">
      <div class="nombre">${escaparHtml(h.nombre)} <span class="habilidad-tipo">${escaparHtml(tipoHabilidadTexto(h))}</span></div>
      <div class="detalle">${escaparHtml(h.descripcion || '')}</div>
      <div class="habilidad-meta">${escaparHtml(detalleHabilidad(h))}</div>
    </div>
  </div>`;
}

// Devuelve el HTML de la tarjeta de evolución y si hay poción lista para fabricar.
function tarjetaEvolucionHtml(b, inv, especie) {
  const req = requisitosEvolucion(b.especie, b.nivel);
  if (!req) {
    if (especie && especie.esEvolucion) {
      const forma = especie.esEvolucionFinal ? 'forma final' : 'forma evolucionada';
      return `<div class="tarjeta tarjeta-evolucion">
        <h3>✨ Evolución</h3>
        <p class="detalle">${escaparHtml(b.nombre)} ya está en su ${forma} (${escaparHtml(especie.nombre)}).</p>
      </div>`;
    }
    return '';
  }
  const destino = req.especieDestino;
  const pocion = obtenerObjeto(req.pocion);
  const receta = RECETAS[req.pocion] || null;
  const tengoPocion = cantidadObjeto(inv, req.pocion);
  const posible = receta ? recetaPosible(inv, req.pocion) : { ok: false, faltan: [] };
  const puede = puedeEvolucionar(b, inv);
  const materiales = receta
    ? Object.entries(receta.materiales || {})
        .map(([id, necesario]) => {
          const tengo = cantidadObjeto(inv, id);
          const def = obtenerObjeto(id);
          return `<span class="material-chip material-${tengo >= necesario ? 'si' : 'no'}">${iconoObjeto(id)} ${escaparHtml(
            def ? def.nombre : id
          )} ${tengo}/${necesario}</span>`;
        })
        .join('')
    : '';
  const retratoDestino = destino && destino.retrato ? escaparHtml(destino.retrato) : '';
  const motivo = puede.ok
    ? '¡Requisitos completos! La evolución conserva nivel, XP, puntos asignados, memoria y habilidades, y restaura la salud.'
    : req.nivelCumplido
      ? tengoPocion > 0
        ? 'No se puede evolucionar ahora mismo.'
        : `Falta la ${pocion ? pocion.nombre : req.pocion}: fabrícala con los materiales de abajo.`
      : `Llega al nivel ${req.nivel} para poder evolucionar (faltan ${req.nivelRestante} niveles). La poción puede prepararse antes.`;
  return `<div class="tarjeta tarjeta-evolucion">
    <h3>✨ Evolución <span class="h3-destacado">${req.nivelCumplido ? 'Nivel cumplido' : `Nivel ${req.nivel}`}</span></h3>
    <div class="evolucion-resumen">
      ${retratoDestino ? `<img class="evolucion-mini" src="${retratoDestino}" alt="${escaparHtml(destino.nombre)}" draggable="false">` : ''}
      <div>
        <b>${escaparHtml(b.nombre)} → ${escaparHtml(destino ? destino.nombre : req.hacia)}</b>
        <p class="detalle">${escaparHtml(req.descripcion || '')}</p>
      </div>
    </div>
    <div class="materiales materiales-evolucion">
      <span class="material-chip material-${req.nivelCumplido ? 'si' : 'no'}">🏅 Nivel ${b.nivel}/${req.nivel}</span>
      <span class="material-chip material-${tengoPocion > 0 ? 'si' : 'no'}">${iconoObjeto(req.pocion)} ${escaparHtml(
        pocion ? pocion.nombre : req.pocion
      )} ${tengoPocion}/1</span>
      ${materiales}
    </div>
    <div class="acciones-fila">
      <button id="boton-craftear-pocion" class="boton boton-pequeno" data-pocion="${escaparHtml(req.pocion)}" ${
        posible.ok ? '' : 'disabled'
      }>🧪 Fabricar poción</button>
      <button id="boton-evolucionar" class="boton boton-pequeno boton-primario" ${puede.ok ? '' : 'disabled'}>✨ Evolucionar</button>
    </div>
    <p class="detalle">${escaparHtml(motivo)}</p>
  </div>`;
}

// Tarjeta de habilidades: lista actual, oferta pendiente (aprender / sustituir /
// ahora no) y pista de la siguiente que llegará al subir de nivel.
function tarjetaHabilidadesHtml(b) {
  const lista = (b.habilidades || []).map(filaHabilidad).join('');
  const oferta = ofertaHabilidad(b);
  let bloque = '';
  if (oferta) {
    const h = oferta.def;
    const lleno = (b.habilidades || []).length >= MAX_HABILIDADES;
    const botonesReemplazo = lleno
      ? (b.habilidades || [])
          .map((id) => {
            const vieja = obtenerHabilidad(id);
            return `<button class="boton boton-pequeno" data-accion-habilidad="reemplazar" data-habilidad="${escaparHtml(
              oferta.habilidad
            )}" data-olvidar="${escaparHtml(id)}">Olvidar ${escaparHtml(vieja ? vieja.nombre : id)}</button>`;
          })
          .join('')
      : `<button class="boton boton-pequeno boton-primario" data-accion-habilidad="aprender" data-habilidad="${escaparHtml(
          oferta.habilidad
        )}">✅ Aprender ${escaparHtml(h.nombre)}</button>`;
    bloque = `<div class="oferta-habilidad">
      <div class="oferta-cab">
        <span class="oferta-icono">💡</span>
        <div>
          <b>${escaparHtml(b.nombre)} quiere aprender ${escaparHtml(h.nombre)}</b>
          <small>Oferta de nivel ${oferta.nivel} · ${escaparHtml(tipoHabilidadTexto(h))} · ⚡ ${h.costeEnergia || 0}</small>
        </div>
      </div>
      <p class="oferta-desc">${escaparHtml(h.descripcion || '')}</p>
      <div class="habilidad-meta">${escaparHtml(detalleHabilidad(h))}</div>
      ${
        lleno
          ? `<p class="detalle">Ya conoce ${MAX_HABILIDADES} habilidades (el máximo). Elige cuál olvidar para aprender <b>${escaparHtml(
              h.nombre
            )}</b>:</p>`
          : ''
      }
      <div class="acciones-fila">
        ${botonesReemplazo}
        <button class="boton boton-pequeno" data-accion-habilidad="rechazar" data-habilidad="${escaparHtml(
          oferta.habilidad
        )}">Ahora no</button>
      </div>
    </div>`;
  }
  const vistas = new Set([
    ...(b.habilidades || []),
    ...(b.habilidadesAprendidas || []),
    ...(b.habilidadesRechazadas || []),
  ]);
  const siguiente = aprendizajeDeEspecie(b.especie).find((e) => !vistas.has(e.habilidad) && e.nivel > b.nivel);
  const pista = siguiente
    ? `<p class="detalle">Próxima habilidad: nivel ${siguiente.nivel} (${escaparHtml(
        (obtenerHabilidad(siguiente.habilidad) || {}).nombre || siguiente.habilidad
      )}).</p>`
    : '';
  return `<div class="tarjeta tarjeta-habilidades">
    <h3>📚 Habilidades <span class="h3-destacado">${(b.habilidades || []).length}/${MAX_HABILIDADES}</span></h3>
    ${bloque}
    <div class="lista-habilidades">${lista || '<p class="detalle">Aún no conoce ninguna habilidad.</p>'}</div>
    ${pista}
  </div>`;
}

// Hora con más muestras aunque aún no llegue al mínimo para consolidarse.
function mejorHora(historial) {
  let hora = null;
  let muestras = 0;
  (historial || []).forEach((valor, h) => {
    const n = Number(valor) || 0;
    if (n > muestras) {
      muestras = n;
      hora = h;
    }
  });
  return { hora, muestras };
}

function tarjetaHabito(icono, nombre, consolidado, historial) {
  const mejor = mejorHora(historial);
  const aprendido = !!consolidado;
  const hora = consolidado ? consolidado.hora : mejor.hora;
  const valor = hora == null ? '—' : formatearHora(hora);
  const detalle = aprendido
    ? 'Aprendido'
    : `${mejor.muestras}/${MIN_MUESTRAS} muestras`;
  return `<div class="ritmo-habito ${aprendido ? 'aprendido' : ''}">
    <span class="ritmo-habito-icono">${icono}</span>
    <b>${valor}</b>
    <small>${escaparHtml(nombre)} · ${escaparHtml(detalle)}</small>
  </div>`;
}

export function renderFicha(ctx, contenedor) {
  const b = ctx.partida.nimbu;
  const ahora = new Date();
  const bono = bonoPorHora(b.ritmo, ahora);
  const ritmo = resumenRitmo(b.ritmo);
  const entreno = resumenEntrenamiento(b.actividad);
  const sesion = entreno.sesion;
  const nido = ctx.partida.nido || null;
  const ubic = ctx.partida.jugador.ubicacion;
  const distNido = nido && ubic ? distanciaMetros(ubic.lat, ubic.lng, nido.lat, nido.lng) : null;
  const puedeMudarNido = !nido || nido.fechaIso !== fechaLocalIso();
  const textoNido = nido
    ? `Tu nido está a ${formatoDistancia(distNido)}. Descansa en él (a menos de 20 m) para recuperar toda la salud de Nimbu.${
        puedeMudarNido ? '' : ' Ya lo has mudado hoy: podrás trasladarlo mañana.'
      }`
    : 'Aún no tienes nido. Establécelo en tu ubicación actual: será tu refugio para descansar y recuperar toda la salud.';
  const atributos = atributosNimbu(ctx.partida, bono.multiplicador);
  const velocidad = calcularVelocidad({
    especie: b.especie,
    nivel: b.nivel,
    puntosAsignados: b.puntosAsignados,
    estados: [],
  });
  const obediencia = obedienciaEfectiva(b.obediencia);
  const memoria = resumenMemoria(b.memoria);
  const tramo = tramoDeNivel(b.nivel);
  const especie = obtenerEspecie(b.especie);
  const clase = obtenerClase(especie && especie.clase);
  const elemento = elementoDeEspecie(b.especie);
  const xpTotal = xpRestante(b.nivel, b.xp) + b.xp;

  const retrato = especie && (especie.retratoFeliz || especie.retrato) ? escaparHtml(especie.retratoFeliz || especie.retrato) : '';
  const retratoRespaldo = especie && especie.retratoRespaldo ? escaparHtml(especie.retratoRespaldo) : '';
  const atributoRespaldo = retratoRespaldo
    ? ` onerror="this.onerror=null;this.src='${retratoRespaldo}'"`
    : '';
  const evolucionHtml = tarjetaEvolucionHtml(b, ctx.partida.inventario, especie);
  const habilidadesHtml = tarjetaHabilidadesHtml(b);
  const chipBono =
    bono.estado === 'fuerte'
      ? '💪 En su hora fuerte'
      : bono.estado === 'debil'
        ? '😴 En su hora débil'
        : '🕒 Ritmo normal';

  const stats = Object.entries(NOMBRES_ATRIBUTOS_ES)
    .map(([clave, nombre]) => {
      const asignados = Math.max(0, Math.floor(Number(b.puntosAsignados && b.puntosAsignados[clave]) || 0));
      return `<div class="stat-tile">
        <span class="stat-icono">${ICONOS_ATRIBUTO[clave] || '✨'}</span>
        <span class="stat-nombre">${nombre}${asignados > 0 ? ` <small class="stat-asignados">+${asignados}</small>` : ''}</span>
        <b class="stat-valor">${atributos[clave]}</b>
      </div>`;
    })
    .join('');

  const dimensiones = DIMENSIONES_OBEDIENCIA.map((d) => {
    const valor = Math.round(b.obediencia[d.clave] || 0);
    return `<div class="dimension">
      <div class="dimension-cab"><span>${d.icono} ${d.nombre}</span><b>${valor}</b></div>
      ${barra(valor, 100, d.clave === 'estres' ? 'estres' : 'dimension')}
    </div>`;
  }).join('');

  const tendencias = Object.entries(memoria.tendencias || {})
    .sort((a, z) => z[1] - a[1])
    .slice(0, 3)
    .filter(([, v]) => v > 0)
    .map(
      ([patron, v]) =>
        `<span class="chip chip-tendencia">${escaparHtml(NOMBRES_PATRON[patron] || patron)} ${v}</span>`
    )
    .join(' ');

  contenedor.innerHTML = `
    <div class="ficha-hero ficha-tema-${escaparHtml(elemento)}">
      <div class="ficha-avatar ${retrato ? 'ficha-avatar-nimbu' : ''}">
        ${
          retrato && especie && especie.sprite
            ? htmlSlotAnimacion({
                manifiesto: especie.sprite,
                animacion: 'companion/happy',
                vista: 'ficha',
                clase: 'ficha-animacion',
                alt: `Retrato de ${b.nombre}`,
                contenido: `<img class="ficha-retrato" src="${retrato}" alt="Retrato de ${escaparHtml(b.nombre)}" draggable="false"${atributoRespaldo}>`,
              })
            : retrato
              ? `<img class="ficha-retrato" src="${retrato}" alt="Retrato de ${escaparHtml(b.nombre)}" draggable="false"${atributoRespaldo}>`
              : `<span>${iconoEspecie(b.especie)}</span>`
        }
        <i class="ficha-nivel-badge">Nv ${b.nivel}</i>
      </div>
      <div class="ficha-identidad">
        <span class="mini-etiqueta">✨ TU COMPAÑERO${especie && especie.esEvolucion ? ` · ${escaparHtml(especie.nombre)}` : ''}</span>
        <h2>${escaparHtml(b.nombre)}</h2>
        <div class="chips">
          <span class="chip chip-${escaparHtml(elemento)}">${iconoElemento(elemento)} ${escaparHtml(
    nombreElemento(elemento)
  )}</span>
          <span class="chip chip-personalidad">${escaparHtml(memoria.personalidad)}</span>
        </div>
        <div class="barra-grupo">
          <div class="barra-cab"><span>❤️ Salud</span><b>${b.salud} / ${atributos.saludMax}</b></div>
          ${barra(b.salud, atributos.saludMax, 'salud')}
        </div>
        <div class="barra-grupo">
          <div class="barra-cab"><span>⭐ Experiencia</span><b>${formatearNumero(b.xp)} / ${formatearNumero(
    xpTotal
  )}</b></div>
          ${barra(porcentajeNivel(b.nivel, b.xp), 100, 'xp')}
        </div>
      </div>
    </div>

    <div class="tarjeta">
      <h3>📊 Atributos</h3>
      <div class="rejilla-stats">
        ${stats}
      </div>
      <div class="chips chips-separados">
        <span class="chip">❤️ Salud máxima ${atributos.saludMax}</span>
        <span class="chip">🔋 Energía máxima ${atributos.energiaMax}</span>
        <span class="chip">💨 Velocidad ${velocidad}</span>
        <span class="chip">🌀 Esquiva hasta 30 %</span>
        <span class="chip">🏅 Tramo ${tramo.desde}–${tramo.hasta}</span>
        <span class="chip">🧬 Clase ${escaparHtml(clase.nombre)}</span>
        <span class="chip">🕒 Ritmo ×${bono.multiplicador.toFixed(2)}</span>
      </div>
      <div class="puntos-libres-fila">
        <span class="chip chip-morada">✨ ${b.puntosLibres} pts libres</span>
        <button id="boton-repartir-puntos" class="boton boton-pequeno boton-primario" ${
          b.puntosLibres > 0 ? '' : 'disabled'
        }>➕ Repartir puntos</button>
      </div>
      <p class="detalle">Cada nivel otorga 2 puntos libres. Vida suma +8 de salud máxima por punto; Fuerza e Inteligencia +2 al daño físico o especial; Resistencia +2 a la mitigación; Agilidad +2 a iniciativa y esquiva; Energía +4 a la energía máxima.</p>
    </div>

    <div class="tarjeta tarjeta-ritmo">
      <h3>🕒 Ritmo de Nimbu <span class="ritmo-chip ritmo-chip-${escaparHtml(bono.estado)}">${chipBono}</span></h3>
      <p class="ritmo-texto">${escaparHtml(bono.texto)}</p>
      <div class="ritmo-habitos">
        ${tarjetaHabito('☀️', 'Despertar', ritmo.despertar, ritmo.horasDespertar)}
        ${tarjetaHabito('👟', 'Entrenar', ritmo.entrenamiento, ritmo.horasEntrenamiento)}
        ${tarjetaHabito('🌙', 'Dormir', ritmo.sueno, ritmo.horasSueno)}
      </div>
      <div class="ritmo-entreno">
        <span class="chip">👟 Hoy: ${formatoDistancia(entreno.hoy.metros)}</span>
        <span class="chip">🏃 Corriendo: ${formatoDistancia(entreno.hoy.corridos)}</span>
        <span class="chip">⭐ XP de ejercicio hoy: ${formatearNumero(entreno.hoy.xp)}</span>
        <span class="chip">📚 Total: ${formatoDistancia(entreno.total.metros)} · ${formatearNumero(entreno.total.xp)} XP</span>
        <span class="chip chip-sesion">🔥 Sesión: ${sesion.activa ? '' : 'sin empezar · '}${formatoDistancia(sesion.metros)} · ×${sesion.multiplicador} · ${formatearNumero(sesion.xpPorKm)} XP/km</span>
      </div>
      <p class="detalle">Activa el GPS y camina o corre con Nimbu: cada sesión empieza a 1 XP cada 50 m (20 XP/km) y el esfuerzo sube hasta ×${sesion.multiplicadorMaximo} a los ${sesion.kmParaMaximo} km (≈ 3.100 XP). Correr da un 50 % más y la sesión se reinicia tras 30 min sin moverte o al cambiar de día. Con 3 días a una hora estable aprende cuándo te despiertas, entrenas y descansas: en sus horas fuertes gana fuerza y agilidad, y en su hora de dormir está más débil.</p>
      <div class="acciones-fila">
        <button id="boton-despertar" class="boton boton-pequeno boton-primario">☀️ Me he despertado</button>
        <button id="boton-dormir" class="boton boton-pequeno boton-lila">🌙 Me voy a dormir</button>
      </div>
    </div>

    ${evolucionHtml}

    ${habilidadesHtml}

    <div class="tarjeta">
      <h3>🤝 Obediencia <span class="h3-destacado">${obediencia} · ${escaparHtml(
    etiquetaObediencia(obediencia)
  )}</span></h3>
      <div class="dimensiones">${dimensiones}</div>
    </div>

    <div class="tarjeta">
      <h3>🌟 Personalidad</h3>
      <div class="persona-linea">
        <span class="persona-nombre">${escaparHtml(memoria.personalidad)}</span>
        <span class="chip chip-afinidad">💞 Afinidad ${memoria.afinidad}/100</span>
      </div>
      ${barra(memoria.afinidad, 100, 'afinidad')}
      <p class="detalle">Recuerda ${memoria.totalEventos} momentos de tu aventura.${
    especie && especie.descripcion ? ` ${escaparHtml(especie.descripcion)}` : ''
  }</p>
      <div class="chips">${tendencias || '<span class="detalle">Aún sin patrones claros.</span>'}</div>
    </div>

    <div class="tarjeta tarjeta-acciones">
      <h3>🎮 Acciones</h3>
      <div class="acciones-fila">
        ${
          !nido
            ? '<button id="boton-establecer-nido" class="boton boton-lila">🪺 Establecer nido aquí</button>'
            : puedeMudarNido
              ? '<button id="boton-mudar-nido" class="boton boton-lila">🪺 Mudar nido aquí</button>'
              : ''
        }
      </div>
      <p class="detalle">${escaparHtml(textoNido)}</p>
    </div>
  `;

  montarAnimaciones(contenedor);

  contenedor.querySelector('#boton-despertar').addEventListener('click', () => ctx.registrarDespertar());
  contenedor.querySelector('#boton-dormir').addEventListener('click', () => ctx.registrarDescanso());
  const botonRepartir = contenedor.querySelector('#boton-repartir-puntos');
  if (botonRepartir) botonRepartir.addEventListener('click', () => ctx.abrirSubidaNivel());
  const botonNido = contenedor.querySelector('#boton-establecer-nido, #boton-mudar-nido');
  if (botonNido) botonNido.addEventListener('click', () => ctx.establecerNido());

  const botonCraftearPocion = contenedor.querySelector('#boton-craftear-pocion');
  if (botonCraftearPocion) {
    botonCraftearPocion.addEventListener('click', () => ctx.craftear(botonCraftearPocion.dataset.pocion));
  }
  const botonEvolucionar = contenedor.querySelector('#boton-evolucionar');
  if (botonEvolucionar) {
    botonEvolucionar.addEventListener('click', () => ctx.evolucionar());
  }
  for (const boton of contenedor.querySelectorAll('[data-accion-habilidad]')) {
    boton.addEventListener('click', () => {
      // Se leen los atributos antes de que el re-render destruya el botón.
      const habilidad = boton.dataset.habilidad;
      const olvidar = boton.dataset.olvidar || null;
      const accion = boton.dataset.accionHabilidad;
      if (accion === 'rechazar') ctx.rechazarHabilidad(habilidad);
      else ctx.aprenderHabilidad(habilidad, olvidar);
    });
  }
}
