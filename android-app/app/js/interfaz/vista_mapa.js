// PETXANTE — vista mapa (interfaz, solo DOM y eventos).
// Mapa Leaflet + GPS + fichas de juego: criaturas, nido, jefe, tienda y
// centro médico. Al pulsar un pin o una tarjeta se abre una ficha con sus
// acciones (enfrentar, descansar, comprar, curar…). La lógica de juego la
// decide js/principal.js vía ctx.

import {
  crearMapa,
  fijarJugador,
  fijarEncuentros,
  fijarPuntosEspeciales,
  centrarEn,
  iniciarGeolocalizacion,
  detenerGeolocalizacion,
} from '../mundo/mapa.js';
import { obtenerPuntosEspeciales, obtenerServicios, estaCercaDe } from '../mundo/encuentros.js';
import { DISTANCIA_INTERACCION_M } from '../nucleo/constantes.js';
import { obtenerEspecie, HABITATS, etiquetaFrecuencia } from '../datos/especies.js';
import { obtenerArquetipo } from '../datos/arquetipos.js';
import { obtenerZona } from '../datos/vilamarxant.js';
import { CONSUMIBLES, EQUIPO, PRECIO_CURACION } from '../datos/objetos.js';
import { cantidadObjeto } from '../motor/inventario.js';
import { atributosNimbu } from '../nucleo/estado.js';
import { distanciaMetros, escaparHtml, fechaLocalIso } from '../nucleo/util.js';
import { formatearNumero } from '../nucleo/constantes.js';
import {
  avatarCriaturaHtml,
  retratoCriaturaHtml,
  elementoDeEspecie,
  iconoObjeto,
  nombreElemento,
  ICONOS_SERVICIO,
} from './iconos.js';
import { htmlSlotAnimacion, montarAnimaciones, destruirAnimaciones } from './animador.js';

// Frecuencia día/noche y zonas de residencia (zonasRespawn) de una especie
// salvaje. Se usa en la ficha del mapa; si la especie no declara esos datos no
// se inventa nada y el bloque queda vacío.
function datosCriaturaHtml(especie, periodo) {
  if (!especie) return '';
  const actual = periodo === 'noche' ? 'noche' : 'dia';
  const frecuencia = `
    <div class="ficha-criatura-fila">
      <span class="ficha-criatura-etiqueta">🕒 Frecuencia</span>
      <div class="ficha-criatura-chips">
        <span class="ficha-criatura-chip${actual === 'dia' ? ' activa' : ''}">☀️ Día · ${escaparHtml(
          etiquetaFrecuencia(especie, 'dia')
        )}</span>
        <span class="ficha-criatura-chip${actual === 'noche' ? ' activa' : ''}">🌙 Noche · ${escaparHtml(
          etiquetaFrecuencia(especie, 'noche')
        )}</span>
      </div>
    </div>`;
  const zonas = (Array.isArray(especie.zonasRespawn) ? especie.zonasRespawn : [])
    .map((id) => {
      const zona = obtenerZona(id);
      return (zona && zona.nombre) || '';
    })
    .filter(Boolean);
  const zonasHtml = zonas.length
    ? `<div class="ficha-criatura-fila">
        <span class="ficha-criatura-etiqueta">📍 Zonas de residencia</span>
        <div class="ficha-criatura-chips">${zonas
          .map((nombre) => `<span class="ficha-criatura-chip zona">${escaparHtml(nombre)}</span>`)
          .join('')}</div>
      </div>`
    : '';
  const bloques = [especie.frecuencia ? frecuencia : '', zonasHtml].filter(Boolean).join('');
  return bloques ? `<div class="ficha-criatura-datos">${bloques}</div>` : '';
}

export function iniciarVistaMapa(ctx, elementos) {
  const { contenedorMapa, botonGps, botonZona, gpsEstado, lista, ficha } = elementos;
  const estadoMapa = crearMapa(contenedorMapa);
  let watchId = null;
  let siguiendoGps = false;
  // Selección actual de la ficha del mapa: { clase: 'encuentro'|'especial'|'servicio', id }
  let seleccion = null;

  function ubicacionActual() {
    return ctx.partida.jugador.ubicacion;
  }

  function pintarJugador() {
    const u = ubicacionActual();
    const especie = obtenerEspecie(ctx.partida.nimbu.especie) || obtenerEspecie('nimbu');
    const anterior =
      estadoMapa.marcadores.jugador && typeof estadoMapa.marcadores.jugador.getElement === 'function'
        ? estadoMapa.marcadores.jugador.getElement()
        : null;
    if (anterior) destruirAnimaciones(anterior);
    const nombre = especie ? especie.nombre : 'Nimbu';
    // El avatar ya trae respaldo a avatarRespaldo y, si también falla, a emoji.
    const contenido = avatarCriaturaHtml(especie, { clase: 'pin-avatar', alt: nombre, pin: true });
    const avatarHtml =
      especie && especie.sprite
        ? htmlSlotAnimacion({
            manifiesto: especie.sprite,
            animacion: 'map/idle',
            vista: 'pin',
            clase: 'pin-animacion',
            alt: nombre,
            contenido,
          })
        : contenido;
    fijarJugador(estadoMapa, u.lat, u.lng, u.precisionM, ctx.partida.nimbu.especie, { avatarHtml });
    const marcador =
      estadoMapa.marcadores.jugador && typeof estadoMapa.marcadores.jugador.getElement === 'function'
        ? estadoMapa.marcadores.jugador.getElement()
        : null;
    if (marcador) montarAnimaciones(marcador);
  }

  function textoDistancia(metros) {
    return metros >= 1000 ? `${(metros / 1000).toFixed(2)} km` : `${Math.round(metros)} m`;
  }

  function distanciaTexto(lat, lng) {
    const u = ubicacionActual();
    return textoDistancia(distanciaMetros(u.lat, u.lng, lat, lng));
  }

  function aDistanciaDeInteraccion(lat, lng) {
    const u = ubicacionActual();
    return estaCercaDe(u.lat, u.lng, lat, lng, DISTANCIA_INTERACCION_M);
  }

  function etiquetaAcercarse() {
    return `🚶 Acércate a menos de ${DISTANCIA_INTERACCION_M} m`;
  }

  function periodoMundo() {
    return ctx.partida && ctx.partida.mundo && ctx.partida.mundo.periodo === 'noche' ? 'noche' : 'dia';
  }

  // ---------- Resolución de la ficha seleccionada ----------
  // Puntos especiales del mundo: nido dinámico del jugador (si existe) e Ignis.
  function puntosEspeciales() {
    return obtenerPuntosEspeciales(ctx.partida.nido).map((p) => ({ ...p, clasePin: 'especial' }));
  }

  // Tarjeta virtual del nido cuando el jugador aún no lo ha establecido.
  function nidoPendiente() {
    return {
      id: 'nido_nimbu',
      tipo: 'nido',
      nombre: 'Nido de Nimbu',
      sinEstablecer: true,
      clasePin: 'nido-pendiente',
    };
  }

  function buscarSeleccion() {
    if (!seleccion) return null;
    if (seleccion.clase === 'encuentro') {
      const e = (ctx.partida.mundo.encuentros || []).find((x) => x && x.id === seleccion.id);
      return e ? { clase: 'encuentro', punto: e } : null;
    }
    if (seleccion.clase === 'nido-pendiente') {
      // Si mientras la ficha está abierta se establece el nido, se muestra ya
      // el nido real en lugar de la tarjeta de «sin establecer».
      const nido = puntosEspeciales().find((x) => x.tipo === 'nido');
      return { clase: 'especial', punto: nido || nidoPendiente() };
    }
    const fuente = seleccion.clase === 'especial' ? puntosEspeciales() : obtenerServicios();
    const p = fuente.find((x) => x.id === seleccion.id);
    return p ? { clase: seleccion.clase, punto: p } : null;
  }

  function abrirPunto(clase, id) {
    seleccion = { clase, id };
    renderFichaPunto();
  }

  function cerrarPunto() {
    seleccion = null;
    renderFichaPunto();
  }

  function botonAccion(accion, texto, opciones = {}) {
    const { id = null, clase = 'boton-primario', disabled = false } = opciones;
    return `<button class="boton ${clase}" data-accion="${accion}"${
      id ? ` data-id="${escaparHtml(id)}"` : ''
    } ${disabled ? 'disabled' : ''}>${texto}</button>`;
  }

  // ---------- Ficha de punto (criatura, lugar o servicio) ----------
  function renderFichaPunto() {
    if (!ficha) return;
    const actual = buscarSeleccion();
    if (!actual) {
      ficha.classList.add('oculto');
      ficha.innerHTML = '';
      return;
    }
    const { clase, punto } = actual;
    const u = ubicacionActual();
    // El nido «sin establecer» no tiene coordenadas: no se calcula distancia.
    const sinNido = punto.tipo === 'nido' && punto.sinEstablecer === true;
    const metros = sinNido ? 0 : distanciaMetros(u.lat, u.lng, punto.lat, punto.lng);
    const dist = sinNido ? '—' : textoDistancia(metros);
    const inv = ctx.partida.inventario;

    let icono = '📍';
    let titulo = escaparHtml(punto.nombre || '');
    let subtitulo = `a ${dist}`;
    let descripcion = punto.descripcion || '';
    let cuerpo = '';
    let acciones = '';
    let claseIcono = 'lugar';
    const aRango = !sinNido && aDistanciaDeInteraccion(punto.lat, punto.lng);
    const avisoLejos = sinNido || aRango
      ? ''
      : `<div class="ficha-aviso">🚶 Estás a ${dist}. Acércate a menos de ${DISTANCIA_INTERACCION_M} m caminando para interactuar.</div>`;

    if (clase === 'encuentro') {
      const especie = obtenerEspecie(punto.especieId);
      if (!especie) {
        // Encuentro de una especie retirada: nunca se muestra nombre viejo ni 🐾.
        ficha.classList.add('oculto');
        ficha.innerHTML = '';
        return;
      }
      const nombre = especie.nombre;
      const arquetipo = obtenerArquetipo(especie.arquetipo || 'equilibrado');
      const elemento = elementoDeEspecie(punto.especieId);
      const habitat = HABITATS[especie.habitat] ? HABITATS[especie.habitat] : '';
      icono = retratoCriaturaHtml(especie, {
        clase: 'ficha-retrato-criatura',
        alt: `Retrato de ${nombre}`,
      });
      claseIcono = 'criatura';
      titulo = `${escaparHtml(nombre)} <span class="ficha-nivel">Nv ${punto.nivel}</span>`;
      subtitulo = `a ${dist} · ${nombreElemento(elemento)}${habitat ? ` · ${habitat}` : ''}${
        arquetipo ? ` · ${escaparHtml(arquetipo.nombre)}` : ''
      }${punto.prueba ? ' · 🧪 prueba' : ''}`;
      descripcion = (especie && especie.descripcion) || '';
      cuerpo = datosCriaturaHtml(especie, periodoMundo());
      acciones = punto.derrotado
        ? '<span class="ficha-hecho">✅ Derrotado hoy · vuelve mañana</span>'
        : botonAccion('enfrentar', aRango ? '⚔️ Enfrentar' : etiquetaAcercarse(), {
            id: punto.id,
            clase: 'boton-primario boton-gigante',
            disabled: !aRango,
          });
    } else if (punto.tipo === 'jefe') {
      icono = ICONOS_SERVICIO.jefe;
      claseIcono = 'jefe';
      titulo = `${escaparHtml(punto.nombre)} <span class="ficha-nivel ficha-nivel-fuego">Nv ${punto.nivel}</span>`;
      subtitulo = `a ${dist} · Jefe con 3 fases`;
      acciones = botonAccion('jefe', aRango ? '🔥 Desafiar al jefe' : etiquetaAcercarse(), {
        clase: 'boton-peligroso boton-gigante',
        disabled: !aRango,
      });
    } else if (sinNido) {
      icono = ICONOS_SERVICIO.nido;
      claseIcono = 'nido';
      titulo = `${escaparHtml(punto.nombre)} <span class="ficha-nivel ficha-nivel-nido">Sin establecer</span>`;
      subtitulo = 'Tu refugio seguro';
      descripcion =
        'Aún no tienes nido. Establécelo en tu ubicación actual: será el refugio donde Nimbu descanse y recupere toda la salud.';
      cuerpo = '<div class="ficha-dato">📍 Se colocará donde estás ahora. Después solo podrás mudarlo una vez al día.</div>';
      acciones = botonAccion('establecer-nido', '🪺 Establecer nido aquí', {
        clase: 'boton-primario boton-gigante',
      });
    } else if (punto.tipo === 'nido') {
      icono = ICONOS_SERVICIO.nido;
      claseIcono = 'nido';
      subtitulo = `a ${dist} · Refugio seguro`;
      const puedeMudar = !ctx.partida.nido || ctx.partida.nido.fechaIso !== fechaLocalIso();
      cuerpo = `<div class="ficha-dato">🪺 ${
        puedeMudar
          ? 'Refugio de Nimbu: descansa aquí para recuperar toda la salud. Puedes mudarlo a tu ubicación una vez al día.'
          : 'Refugio de Nimbu: descansa aquí para recuperar toda la salud. Ya lo has mudado hoy; podrás trasladarlo mañana.'
      }</div>`;
      acciones = `${botonAccion('descansar', aRango ? '🌙 Descansar aquí' : etiquetaAcercarse(), {
        clase: 'boton-primario boton-gigante',
        disabled: !aRango,
      })}${botonAccion('establecer-nido', puedeMudar ? '🪺 Mudar nido aquí' : '🪺 Mudado hoy', {
        clase: 'boton-lila',
        disabled: !puedeMudar,
      })}`;
    } else if (punto.tipo === 'medico') {
      const saludMax = atributosNimbu(ctx.partida).saludMax;
      const salud = ctx.partida.nimbu.salud;
      const lleno = salud >= saludMax;
      icono = ICONOS_SERVICIO.medico;
      claseIcono = 'medico';
      subtitulo = `a ${dist} · Curación completa`;
      descripcion = `El Centro Médico de Vilamarxant devuelve toda la salud a Nimbu por ${PRECIO_CURACION} de oro.`;
      cuerpo = `<div class="ficha-dato">❤️ Salud de Nimbu: <b>${salud} / ${saludMax}</b></div>`;
      if (!lleno && inv.oro < PRECIO_CURACION) {
        cuerpo += `<div class="ficha-aviso">Te faltan ${PRECIO_CURACION - inv.oro} de oro.</div>`;
      }
      acciones = botonAccion(
        'curar',
        !aRango ? etiquetaAcercarse() : lleno ? '💖 Salud completa' : `🩺 Curar · ${PRECIO_CURACION} oro`,
        {
          clase: 'boton-primario boton-gigante',
          disabled: !aRango || lleno || inv.oro < PRECIO_CURACION,
        }
      );
    } else if (punto.tipo === 'tienda') {
      icono = ICONOS_SERVICIO.tienda;
      claseIcono = 'tienda';
      subtitulo = `a ${dist} · ${formatearNumero(inv.oro)} 🪙 en la bolsa`;
      descripcion = 'Consumibles y equipo para Nimbu. Pulsa el precio para comprar.';
      const fila = (def, tipo) => {
        const tieneEquipo = tipo === 'equipo' && cantidadObjeto(inv, def.id) >= 1;
        const sinOro = inv.oro < (def.precio || 0);
        const disabled = !aRango || tieneEquipo || sinOro;
        return `<div class="fila-compra">
          <span class="compra-icono">${iconoObjeto(def.id)}</span>
          <div class="compra-datos">
            <strong>${escaparHtml(def.nombre)}</strong>
            <small>${escaparHtml(def.descripcion || '')}</small>
          </div>
          <button class="boton boton-pequeno ${disabled ? '' : 'boton-compra'}" data-accion="comprar" data-id="${escaparHtml(def.id)}" ${
            disabled ? 'disabled' : ''
          }>${tieneEquipo ? '✔ Tienes' : `${def.precio} 🪙`}</button>
        </div>`;
      };
      cuerpo = `${avisoLejos}
        <div class="tienda-grupo">
          <span class="tienda-titulo">🧪 Consumibles</span>
          ${Object.values(CONSUMIBLES).map((d) => fila(d, 'consumible')).join('')}
        </div>
        <div class="tienda-grupo">
          <span class="tienda-titulo">🛡️ Equipo</span>
          ${Object.values(EQUIPO).map((d) => fila(d, 'equipo')).join('')}
        </div>`;
    }

    ficha.innerHTML = `
      <button class="ficha-cerrar" data-accion="cerrar-ficha" aria-label="Cerrar ficha">✕</button>
      <div class="ficha-cabecera">
        <span class="ficha-icono ficha-icono-${claseIcono}">${icono}</span>
        <div class="ficha-titulos">
          <h3>${titulo}</h3>
          <p>${subtitulo}</p>
        </div>
      </div>
      ${descripcion ? `<p class="ficha-desc">${escaparHtml(descripcion)}</p>` : ''}
      ${punto.tipo === 'tienda' ? '' : avisoLejos}
      ${cuerpo}
      ${acciones ? `<div class="ficha-acciones">${acciones}</div>` : ''}
    `;
    ficha.classList.remove('oculto');
  }

  // ---------- Lista de criaturas y lugares ----------
  function renderLista() {
    // Solo criaturas del catálogo vigente: una especie retirada no pinta tarjeta
    // con nombre antiguo ni emoji de huellas.
    const encuentros = (ctx.partida.mundo.encuentros || []).filter((e) => e && obtenerEspecie(e.especieId));
    const periodo = periodoMundo();
    const criaturas = encuentros.length
      ? encuentros
          .slice()
          .sort(
            (a, z) =>
              distanciaMetros(ubicacionActual().lat, ubicacionActual().lng, a.lat, a.lng) -
              distanciaMetros(ubicacionActual().lat, ubicacionActual().lng, z.lat, z.lng)
          )
          .map((e) => {
            const especie = obtenerEspecie(e.especieId);
            const nombre = especie.nombre;
            const elemento = elementoDeEspecie(e.especieId);
            const aRango = aDistanciaDeInteraccion(e.lat, e.lng);
            const accion = e.derrotado ? 'derrotado' : 'enfrentar';
            const texto = e.derrotado ? '✅ Hecho' : aRango ? '⚔️ Enfrentar' : `🚶 ${distanciaTexto(e.lat, e.lng)}`;
            const frecuencia = especie && especie.frecuencia
              ? `<span class="carta-frecuencia carta-frecuencia-${periodo}" title="Frecuencia ${
                  periodo === 'noche' ? 'nocturna' : 'diurna'
                }">${periodo === 'noche' ? '🌙' : '☀️'} ${escaparHtml(
                  etiquetaFrecuencia(especie, periodo)
                )}</span>`
              : '';
            const avatar = avatarCriaturaHtml(especie, { clase: 'carta-avatar-img', alt: nombre, pin: true });
            return `<article class="carta-criatura carta-el-${elemento} ${e.derrotado ? 'carta-derrotada' : ''}" data-abrir="encuentro" data-id="${escaparHtml(e.id)}">
              <span class="carta-avatar avatar-el-${elemento}">${avatar}</span>
              <strong class="carta-nombre">${escaparHtml(nombre)}</strong>
              <span class="carta-meta">Nv ${e.nivel} · ${distanciaTexto(e.lat, e.lng)}${e.prueba ? ' · 🧪' : ''}</span>
              ${frecuencia}
              <button class="boton boton-pequeno ${e.derrotado || !aRango ? '' : 'boton-primario'}" data-accion="${accion}" data-id="${escaparHtml(e.id)}" ${
                e.derrotado || !aRango ? 'disabled' : ''
              }>${texto}</button>
            </article>`;
          })
          .join('')
      : '<p class="vacio">No hay criaturas cerca. Pulsa «Nueva zona».</p>';

    const lugares = [
      ...(ctx.partida.nido ? [] : [nidoPendiente()]),
      ...puntosEspeciales(),
      ...obtenerServicios().map((p) => ({ ...p, clasePin: 'servicio' })),
    ]
      .map((p) => {
        const emoji = ICONOS_SERVICIO[p.tipo] || '📍';
        const meta =
          p.tipo === 'jefe'
            ? `Nv ${p.nivel} · ${distanciaTexto(p.lat, p.lng)}`
            : p.tipo === 'nido' && p.sinEstablecer
              ? 'Sin establecer · Colócalo en tu ubicación'
              : `${distanciaTexto(p.lat, p.lng)} · ${p.tipo === 'nido' ? 'Descanso' : p.tipo === 'tienda' ? 'Compras' : 'Curación'}`;
        return `<article class="carta-lugar lugar-${p.tipo}" data-abrir="${p.clasePin}" data-id="${escaparHtml(p.id)}">
          <span class="carta-avatar">${emoji}</span>
          <div class="carta-lugar-texto">
            <strong>${escaparHtml(p.nombre)}</strong>
            <span>${meta}</span>
          </div>
          <span class="carta-flecha" aria-hidden="true">›</span>
        </article>`;
      })
      .join('');

    const pendientes = encuentros.filter((e) => !e.derrotado).length;
    lista.innerHTML = `
      <div class="lista-bloque">
        <div class="lista-cabecera">
          <span>⚡ Criaturas detectadas</span>
          <small>${pendientes}/${encuentros.length} por derrotar</small>
        </div>
        <div class="carrusel">${criaturas}</div>
      </div>
      <div class="lista-bloque">
        <div class="lista-cabecera"><span>🗺️ Lugares de Vilamarxant</span></div>
        <div class="carrusel carrusel-lugares">${lugares}</div>
      </div>`;
  }

  // ---------- Acciones compartidas por lista y ficha ----------
  function ejecutarAccion(accion, id) {
    if (accion === 'cerrar-ficha') {
      cerrarPunto();
    } else if (accion === 'descansar') {
      ctx.descansar();
    } else if (accion === 'establecer-nido') {
      ctx.establecerNido();
    } else if (accion === 'jefe') {
      const jefe = obtenerPuntosEspeciales().find((p) => p.id === 'jefe_ignis');
      if (jefe) ctx.iniciarCombate({ ...jefe });
    } else if (accion === 'enfrentar') {
      const e = (ctx.partida.mundo.encuentros || []).find((x) => x.id === id);
      if (e && !e.derrotado && obtenerEspecie(e.especieId)) ctx.iniciarCombate(e);
    } else if (accion === 'comprar' && id) {
      ctx.comprar(id);
    } else if (accion === 'curar') {
      ctx.curar();
    }
  }

  // Delegación de eventos de la lista (se re-pinta a menudo).
  lista.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (boton) {
      if (!boton.disabled) ejecutarAccion(boton.dataset.accion, boton.dataset.id);
      return;
    }
    const carta = evento.target.closest('[data-abrir]');
    if (carta) abrirPunto(carta.dataset.abrir, carta.dataset.id);
  });

  // Delegación de eventos de la ficha del punto.
  if (ficha) {
    ficha.addEventListener('click', (evento) => {
      const boton = evento.target.closest('button[data-accion]');
      if (!boton || boton.disabled) return;
      ejecutarAccion(boton.dataset.accion, boton.dataset.id);
    });
  }

  // ---------- GPS ----------
  botonGps.addEventListener('click', () => {
    if (watchId != null) {
      detenerGeolocalizacion(watchId);
      watchId = null;
      siguiendoGps = false;
      gpsEstado.textContent = 'GPS desactivado';
      botonGps.textContent = '🎯 Mi ubicación';
      return;
    }
    gpsEstado.textContent = 'Buscando señal GPS…';
    botonGps.textContent = '⏹ Detener GPS';
    watchId = iniciarGeolocalizacion(
      (ubic) => {
        ctx.fijarUbicacionGps(ubic);
        pintarJugador();
        gpsEstado.textContent = `GPS activo (±${Math.round(ubic.precisionM || 0)} m)`;
        if (!siguiendoGps) {
          siguiendoGps = true;
          centrarEn(estadoMapa, ubic.lat, ubic.lng, 17);
        }
        renderLista();
        renderFichaPunto();
      },
      (error) => {
        gpsEstado.textContent = error.message;
        detenerGeolocalizacion(watchId);
        watchId = null;
        botonGps.textContent = '🎯 Mi ubicación';
        ctx.mensaje(error.message, 'error');
      }
    );
    if (watchId == null) {
      gpsEstado.textContent = 'GPS no disponible en este navegador';
      botonGps.textContent = '🎯 Mi ubicación';
    }
  });

  botonZona.addEventListener('click', () => {
    ctx.regenerarZona();
  });

  return {
    estadoMapa,
    renderTodo() {
      pintarJugador();
      fijarEncuentros(estadoMapa, ctx.partida.mundo.encuentros || [], (e) =>
        abrirPunto('encuentro', e.id)
      );
      const puntos = [
        ...puntosEspeciales(),
        ...obtenerServicios().map((p) => ({ ...p, clasePin: 'servicio' })),
      ];
      fijarPuntosEspeciales(estadoMapa, puntos, (p) => abrirPunto(p.clasePin, p.id));
      renderLista();
      renderFichaPunto();
    },
    renderLista,
    pintarJugador,
  };
}
