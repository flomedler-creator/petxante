// PETXANTE — mapa Leaflet (mundo, DOM del navegador).
// Envuelve Leaflet 1.9.4 local (vendor/leaflet): mapa de calles de Esri
// (World Street Map, requiere Internet para los tiles, sin clave) con nombres
// de calles nativos hasta el zoom 19, pines de juego con icono y etiqueta,
// marcador del jugador con halo de precisión y geolocalización con mensajes
// de error claros.
// Este módulo solo se importa desde el navegador (requiere window.L).

import { VILAMARXANT } from '../nucleo/constantes.js';
import { escaparHtml } from '../nucleo/util.js';
import { obtenerEspecie, HABITATS } from '../datos/especies.js';
import { LIMITES_VILAMARXANT, POLIGONO_VILAMARXANT } from '../datos/vilamarxant.js';

// Emblema de los puntos que no son criaturas.
const EMBLEMAS_PUNTO = {
  nido: '🏡',
  jefe: '🐉',
  tienda: '🛒',
  medico: '🏥',
};

export function esLeafletDisponible() {
  return typeof globalThis.L !== 'undefined';
}

// estado: { mapa, marcadores: { jugador, precision, encuentros: Map, especiales: Map } }
export function crearMapa(contenedor, opciones = {}) {
  if (!esLeafletDisponible()) throw new Error('Leaflet no está cargado (vendor/leaflet/leaflet.js).');
  const L = globalThis.L;
  const centro = opciones.centro || VILAMARXANT;
  // El mapa está limitado al término municipal de Vilamarxant: no se puede
  // desplazar ni alejar más allá de sus límites.
  const limites = L.latLngBounds(
    [LIMITES_VILAMARXANT.sur, LIMITES_VILAMARXANT.oeste],
    [LIMITES_VILAMARXANT.norte, LIMITES_VILAMARXANT.este]
  );
  const mapa = L.map(contenedor, {
    zoomControl: false,
    // Mapa limpio: sin barra de atribución (texto de Esri ni bandera de Leaflet).
    attributionControl: false,
    maxBounds: limites.pad(0.02),
    maxBoundsViscosity: 1.0,
    minZoom: 13,
    maxZoom: 20,
  });
  // Mapa de calles de Esri (sin clave): incluye los nombres de las calles en
  // las teselas nativas hasta el zoom 19 en Vilamarxant. La capa gris que se
  // usaba antes no tiene teselas propias más allá del zoom 16 y su capa de
  // referencias llega vacía, así que al acercar solo se veía «Map data not yet
  // available». Para conservar la estética gris clara original, css/estilo.css
  // pasa esta capa a escala de grises con .leaflet-tile-pane { filter }. Por
  // encima del zoom 19 Esri tampoco sirve teselas de calles: maxNativeZoom 19
  // hace que Leaflet amplíe la tesela 19 al llegar al zoom 20 en lugar de pedir
  // teselas inexistentes.
  L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    {
      maxZoom: 20,
      maxNativeZoom: 19,
    }
  ).addTo(mapa);
  // Frontera del término municipal (línea discontinua cian) y encuadre inicial.
  L.polygon(POLIGONO_VILAMARXANT, {
    color: '#57e7f2',
    weight: 2.5,
    opacity: 0.85,
    dashArray: '10 8',
    fillColor: '#57e7f2',
    fillOpacity: 0.03,
    interactive: false,
  }).addTo(mapa);
  if (opciones.ajustar !== false) {
    if (opciones.centro || opciones.zoom) mapa.setView([centro.lat, centro.lng], opciones.zoom || centro.zoom || 14);
    else mapa.fitBounds(limites, { padding: [10, 10] });
  }
  L.control.zoom({ position: 'topright' }).addTo(mapa);
  return {
    mapa,
    marcadores: {
      jugador: null,
      precision: null,
      encuentros: new Map(),
      especiales: new Map(),
    },
  };
}

export function centrarEn(estado, lat, lng, zoom = null) {
  estado.mapa.setView([lat, lng], zoom == null ? estado.mapa.getZoom() : zoom);
}

// Avatar de especie para pines: avatar → avatarRespaldo → emoji. Si la
// imagen falla, el manejador muestra el emoji hermano sin dejar el icono roto.
function avatarPinHtml(especie) {
  const emoji = (especie && especie.icono) || '🐾';
  // avatarPin permite un encuadre propio para el pin (Mopi usa su retrato
  // completo porque su avatar.webp es solo la cara). Si no existe: avatar →
  // avatarRespaldo, y si también falla, el emoji de la especie.
  const avatar = especie && (especie.avatarPin || especie.avatar || especie.avatarRespaldo);
  const fuenteRespaldo = especie && (especie.avatar || especie.avatarRespaldo);
  const emojiHtml = `<span class="media-criatura-emoji" aria-hidden="true">${escaparHtml(emoji)}</span>`;
  if (!avatar) return `<span class="media-criatura pin-avatar-media">${emojiHtml}</span>`;
  const respaldo = fuenteRespaldo && fuenteRespaldo !== avatar ? fuenteRespaldo : '';
  const attrRespaldo = respaldo ? ` data-respaldo="${escaparHtml(respaldo)}"` : '';
  const onError =
    "if(this.dataset.respaldo){this.src=this.dataset.respaldo;delete this.dataset.respaldo;}else{this.hidden=true;this.nextElementSibling.hidden=false;}";
  return `<span class="media-criatura pin-avatar-media"><img class="media-criatura-img pin-avatar" src="${escaparHtml(
    avatar
  )}" alt="${escaparHtml((especie && especie.nombre) || 'Criatura')}" draggable="false"${attrRespaldo} onerror="${onError}"><span class="media-criatura-emoji" aria-hidden="true" hidden>${escaparHtml(
    emoji
  )}</span></span>`;
}

// Pin de juego: burbuja redonda con emoji o avatar + etiqueta con nombre y
// detalle. Se centra en el punto con CSS (el icono mide 0x0 y el contenido se
// desborda).
function crearPin({ emoji, contenidoHtml, nombre, detalle, clase, especieId = '' }) {
  const L = globalThis.L;
  const etiqueta = nombre
    ? `<span class="pin-etiqueta">${escaparHtml(nombre)}${detalle ? `<b>${escaparHtml(detalle)}</b>` : ''}</span>`
    : '';
  // data-especie permite ajustar en CSS solo el pin de una criatura concreta
  // (por ejemplo, Mopi, cuyo avatar necesita un encuadre propio).
  const attrEspecie = especieId ? ` data-especie="${escaparHtml(especieId)}"` : '';
  return L.divIcon({
    className: 'pin-contenedor',
    html: `<div class="pin-mapa pin-${clase}"${attrEspecie}><span class="pin-burbuja">${contenidoHtml || escaparHtml(emoji)}</span>${etiqueta}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

// Marcador del jugador (pin brillante) + círculo de precisión GPS.
// `especieId` permite usar el avatar de la especie actual del compañero
// (con respaldo a avatarRespaldo y, si falla, al emoji de la especie).
export function fijarJugador(estado, lat, lng, precisionM = null, especieId = 'nimbu', opciones = {}) {
  const L = globalThis.L;
  if (estado.marcadores.jugador) estado.mapa.removeLayer(estado.marcadores.jugador);
  if (estado.marcadores.precision) {
    estado.mapa.removeLayer(estado.marcadores.precision);
    estado.marcadores.precision = null;
  }
  const especie = obtenerEspecie(especieId) || obtenerEspecie('nimbu');
  const avatarHtml =
    opciones && typeof opciones.avatarHtml === 'string' && opciones.avatarHtml
      ? opciones.avatarHtml
      : avatarPinHtml(especie);
  estado.marcadores.jugador = L.marker([lat, lng], {
    icon: L.divIcon({
      className: 'pin-contenedor',
      html: `<div class="pin-mapa pin-jugador" data-especie="${escaparHtml(especie.id)}"><span class="pin-halo"></span><span class="pin-burbuja pin-burbuja-nimbu">${avatarHtml}</span><span class="pin-etiqueta">Tú</span></div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    }),
    zIndexOffset: 1000,
    keyboard: false,
  }).addTo(estado.mapa);
  if (Number.isFinite(precisionM) && precisionM > 0) {
    estado.marcadores.precision = L.circle([lat, lng], {
      radius: precisionM,
      color: '#ff7fb6',
      weight: 2,
      fillColor: '#ff9dcc',
      fillOpacity: 0.12,
    }).addTo(estado.mapa);
  }
}

// Pinta los encuentros del día. alSeleccionar(encuentro) al pulsar el pin.
export function fijarEncuentros(estado, encuentros, alSeleccionar = null) {
  const L = globalThis.L;
  for (const marcador of estado.marcadores.encuentros.values()) estado.mapa.removeLayer(marcador);
  estado.marcadores.encuentros.clear();
  for (const e of encuentros || []) {
    const especie = obtenerEspecie(e.especieId);
    // Un encuentro de una especie retirada no se pinta con nombre viejo y 🐾.
    if (!especie) continue;
    const nombre = especie.nombre || e.nombre;
    const contenidoHtml = avatarPinHtml(especie);
    const clase = e.derrotado ? 'derrotado' : e.esJefe ? 'jefe' : 'criatura';
    const marcador = L.marker([e.lat, e.lng], {
      icon: crearPin({
        contenidoHtml,
        nombre,
        detalle: e.derrotado ? 'Hecho' : `Nv ${e.nivel}`,
        clase,
        especieId: especie.id,
      }),
      zIndexOffset: e.esJefe ? 800 : 300,
      title: `${nombre} (nivel ${e.nivel})${e.zonaNombre ? ` · ${e.zonaNombre}` : ''}${e.habitat ? ` · ${HABITATS[e.habitat] || e.habitat}` : ''}`,
    }).addTo(estado.mapa);
    if (alSeleccionar) marcador.on('click', () => alSeleccionar(e));
    estado.marcadores.encuentros.set(e.id, marcador);
  }
}

// Pinta puntos especiales y servicios (nido, jefe, tienda, centro médico).
// alSeleccionar(punto) al pulsar el pin.
export function fijarPuntosEspeciales(estado, puntos, alSeleccionar = null) {
  const L = globalThis.L;
  for (const marcador of estado.marcadores.especiales.values()) estado.mapa.removeLayer(marcador);
  estado.marcadores.especiales.clear();
  for (const p of puntos || []) {
    const especie = p.especieId ? obtenerEspecie(p.especieId) : null;
    const emoji = (especie && especie.icono) || EMBLEMAS_PUNTO[p.tipo] || '📍';
    const detalle = p.tipo === 'jefe' && p.nivel ? `Nv ${p.nivel}` : '';
    const marcador = L.marker([p.lat, p.lng], {
      icon: crearPin({ emoji, nombre: p.nombre, detalle, clase: p.tipo || 'lugar', especieId: especie ? especie.id : '' }),
      zIndexOffset: p.tipo === 'jefe' ? 900 : 500,
      title: p.nombre,
    }).addTo(estado.mapa);
    if (alSeleccionar) marcador.on('click', () => alSeleccionar(p));
    estado.marcadores.especiales.set(p.id, marcador);
  }
}

export function mensajeErrorGps(error) {
  switch (error && error.code) {
    case 1:
      return 'Permiso de ubicación denegado. Actívalo en el navegador para ver criaturas cerca de tu posición real.';
    case 2:
      return 'Ubicación no disponible en este momento.';
    case 3:
      return 'El GPS tardó demasiado en responder.';
    default:
      return `Error de geolocalización: ${(error && error.message) || 'desconocido'}`;
  }
}

// GPS continuo. Devuelve el watchId (o null si no hay soporte).
// alActualizar({lat,lng,precisionM,fechaIso}); alError(Error).
export function iniciarGeolocalizacion(alActualizar, alError, opciones = {}) {
  const geo = globalThis.navigator && globalThis.navigator.geolocation;
  if (!geo) {
    alError(new Error('Este navegador no soporta geolocalización.'));
    return null;
  }
  return geo.watchPosition(
    (pos) => {
      alActualizar({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        precisionM: pos.coords.accuracy,
        t: Number.isFinite(pos.timestamp) ? pos.timestamp : Date.now(),
        fechaIso: new Date(pos.timestamp || Date.now()).toISOString(),
      });
    },
    (error) => alError(new Error(mensajeErrorGps(error))),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000, ...opciones }
  );
}

export function detenerGeolocalizacion(watchId) {
  const geo = globalThis.navigator && globalThis.navigator.geolocation;
  if (geo && watchId != null) geo.clearWatch(watchId);
}
