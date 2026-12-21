// PETXANTE — reproductor de animaciones por fotogramas (interfaz, DOM).
// Lee el manifiesto de una criatura, monta un pequeño escenario con los frames
// posicionados por su offset (sin centrarlos de uno en uno, para que el pivote
// no baile) y avanza fotogramas con requestAnimationFrame respetando
// `duration_ms`, `loop` y `next`. Si algo falla o el usuario pide menos
// movimiento, deja visible el retrato/avatar de respaldo que ya venía pintado.
//
// Uso desde las vistas:
//   htmlSlotAnimacion({ manifiesto, animacion, vista, clase, alt, rol, contenido })
// y tras insertar el HTML:
//   montarAnimaciones(contenedor).then((instancias) => ...)
// Cada instancia es { slot, controlador }; el controlador expone
// reproducir(nombre, { velocidad }), reproducirSecuencia([...], { mantenerUltima, velocidad }),
// duracionSecuencia([...]) y destruir().

import {
  LIENZO_ANIMACION,
  obtenerAnimacion,
  cuadroEnTiempo,
  animacionTrasTerminar,
  posicionCuadro,
  geometriaVista,
  rutaFrame,
  duracionSecuencia,
} from '../motor/animacion.js';
import { escaparHtml } from '../nucleo/util.js';

export { duracionSecuencia } from '../motor/animacion.js';

// Velocidad de reproducción normalizada (> 0; cualquier otro valor = 1).
function normalizarVelocidad(v) {
  const vel = Number(v) > 0 ? Number(v) : 1;
  return vel;
}

const cacheManifiestos = new Map();
const controladoresPorSlot = new WeakMap();
const solicitudesPorSlot = new WeakMap();

function prefiereMenosMovimiento() {
  try {
    return !!(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

// Carga (con caché por URL) el manifiesto JSON de una criatura.
export function cargarManifiesto(urlManifiesto) {
  const url = String(urlManifiesto || '');
  if (!url) return Promise.reject(new Error('Manifiesto vacío'));
  if (!cacheManifiestos.has(url)) {
    const promesa = fetch(url, { cache: 'force-cache' })
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        return respuesta.json();
      })
      .catch((error) => {
        cacheManifiestos.delete(url);
        throw error;
      });
    cacheManifiestos.set(url, promesa);
  }
  return cacheManifiestos.get(url);
}

function dimensionesLienzo(manifiesto) {
  const canvas = manifiesto && manifiesto.coordinate_system && manifiesto.coordinate_system.canvas;
  if (Array.isArray(canvas) && canvas.length >= 2) {
    const ancho = Number(canvas[0]);
    const alto = Number(canvas[1]);
    if (ancho > 0 && alto > 0) return [ancho, alto];
  }
  return LIENZO_ANIMACION;
}

// Crea el controlador de una animación ya montada en un slot.
function crearControlador(slot, opciones) {
  const { manifiesto, manifiestoUrl, vista, alt } = opciones;
  const lienzo = dimensionesLienzo(manifiesto);
  const geo = geometriaVista(vista, lienzo);

  const stage = document.createElement('span');
  stage.className = 'animador';
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', alt || 'Animación');
  stage.style.aspectRatio = String(geo.aspectRatio);

  const lienzoEl = document.createElement('span');
  lienzoEl.className = 'animador-lienzo';
  lienzoEl.setAttribute('aria-hidden', 'true');
  lienzoEl.style.left = `${geo.lienzo.leftPct}%`;
  lienzoEl.style.top = `${geo.lienzo.topPct}%`;
  lienzoEl.style.width = `${geo.lienzo.widthPct}%`;
  lienzoEl.style.height = `${geo.lienzo.heightPct}%`;
  stage.appendChild(lienzoEl);

  const estado = {
    destruido: false,
    nombreActual: null,
    animActual: null,
    tiempo: 0,
    indiceActual: -1,
    nombreMostrado: null,
    imgVisible: null,
    cola: [],
    mantenerFinal: false,
    token: 0,
    rafId: null,
    ultimoTick: 0,
    velocidad: 1,
    imagenes: new Map(), // nombre -> Promise<HTMLImageElement[]>
    framesListos: new Map(), // nombre -> HTMLImageElement[]
  };

  function cargarFrames(nombre) {
    if (estado.imagenes.has(nombre)) return estado.imagenes.get(nombre);
    const anim = obtenerAnimacion(manifiesto, nombre);
    if (!anim) return Promise.reject(new Error(`Animación desconocida: ${nombre}`));
    const promesa = Promise.all(
      anim.frames.map(
        (frame) =>
          new Promise((resolve, reject) => {
            const pos = posicionCuadro(frame, lienzo);
            if (!pos) {
              reject(new Error('Fotograma inválido'));
              return;
            }
            const img = new Image();
            img.className = 'animador-cuadro';
            img.alt = '';
            img.draggable = false;
            img.decoding = 'async';
            img.style.left = `${pos.leftPct}%`;
            img.style.top = `${pos.topPct}%`;
            img.style.width = `${pos.widthPct}%`;
            img.style.height = `${pos.heightPct}%`;
            img.addEventListener('load', () => resolve(img), { once: true });
            img.addEventListener('error', () => reject(new Error(`No se pudo cargar ${frame.file}`)), {
              once: true,
            });
            img.src = rutaFrame(manifiestoUrl, frame.file);
          })
      )
    )
      .then((imgs) => {
        estado.framesListos.set(nombre, imgs);
        return imgs;
      })
      .catch((error) => {
        estado.imagenes.delete(nombre);
        throw error;
      });
    estado.imagenes.set(nombre, promesa);
    return promesa;
  }

  function mostrarCuadro(nombre, indice) {
    const imgs = estado.framesListos.get(nombre);
    if (!imgs || !imgs.length) return;
    const idx = Math.max(0, Math.min(imgs.length - 1, Math.floor(indice)));
    if (estado.nombreMostrado === nombre && estado.indiceActual === idx) return;
    const img = imgs[idx];
    if (!img) return;
    if (estado.imgVisible && estado.imgVisible !== img) estado.imgVisible.classList.remove('activo');
    img.classList.add('activo');
    estado.imgVisible = img;
    estado.nombreMostrado = nombre;
    estado.indiceActual = idx;
  }

  function bucle(ahora) {
    estado.rafId = null;
    if (estado.destruido) return;
    // Se comprueba el slot (no el escenario): el escenario aún no está
    // insertado mientras se cargan los primeros fotogramas.
    if (!slot.isConnected) {
      destruir(false);
      return;
    }
    estado.rafId = requestAnimationFrame(bucle);
    const visible = !document.hidden && stage.offsetParent !== null;
    if (!visible || !estado.animActual) {
      estado.ultimoTick = ahora;
      return;
    }
    // Si los frames de la animación que toca aún se están cargando, se mantiene
    // el fotograma anterior y no se acumula tiempo (así no se pierden poses).
    if (!estado.framesListos.has(estado.nombreActual)) {
      estado.ultimoTick = ahora;
      return;
    }
    const delta = Math.max(0, Math.min(250, ahora - estado.ultimoTick));
    estado.ultimoTick = ahora;
    estado.tiempo += delta * estado.velocidad;

    const cuadro = cuadroEnTiempo(estado.animActual, estado.tiempo);
    if (!cuadro) return;

    if (cuadro.terminada) {
      if (estado.cola.length) {
        const siguiente = estado.cola.shift();
        activar(siguiente);
        return;
      }
      if (!estado.mantenerFinal) {
        const tras = animacionTrasTerminar(manifiesto, estado.nombreActual);
        if (tras && tras !== estado.nombreActual) {
          activar(tras);
          return;
        }
      }
      // Animación de una sola vez sin siguiente: se queda en la última pose.
      mostrarCuadro(estado.nombreActual, estado.animActual.frames.length - 1);
      return;
    }

    mostrarCuadro(estado.nombreActual, cuadro.indice);
  }

  function asegurarBucle() {
    if (estado.destruido || estado.rafId != null) return;
    estado.ultimoTick = performance.now();
    estado.rafId = requestAnimationFrame(bucle);
  }

  function activar(nombre) {
    const anim = obtenerAnimacion(manifiesto, nombre);
    if (!anim) return Promise.resolve(false);
    const token = ++estado.token;
    estado.nombreActual = nombre;
    estado.animActual = anim;
    estado.tiempo = 0;
    estado.indiceActual = -1;
    estado.nombreMostrado = null;
    asegurarBucle();
    return cargarFrames(nombre)
      .then((imgs) => {
        if (estado.destruido || token !== estado.token) return false;
        for (const img of imgs) {
          if (img.parentNode !== lienzoEl) lienzoEl.appendChild(img);
        }
        if (!stage.isConnected) {
          if (!slot.isConnected) return false;
          slot.appendChild(stage);
          slot.classList.add('animacion-activa');
        }
        mostrarCuadro(nombre, 0);
        return true;
      })
      .catch(() => false);
  }

  function reproducir(nombre, opciones = {}) {
    if (!obtenerAnimacion(manifiesto, nombre)) return Promise.resolve(false);
    estado.cola = [];
    estado.mantenerFinal = false;
    estado.velocidad = normalizarVelocidad(opciones.velocidad);
    return activar(nombre);
  }

  // Reproduce una lista de animaciones en orden (p. ej. ataque → victoria).
  // Las intermedias siguen su `next` del manifiesto; con `mantenerUltima` la
  // última de una sola vez se queda en su pose final (victoria/derrota).
  function reproducirSecuencia(nombres, opciones = {}) {
    const validos = (Array.isArray(nombres) ? nombres : []).filter((n) =>
      obtenerAnimacion(manifiesto, n)
    );
    if (!validos.length) return Promise.resolve(false);
    estado.cola = validos.slice(1);
    estado.mantenerFinal = !!opciones.mantenerUltima;
    estado.velocidad = normalizarVelocidad(opciones.velocidad);
    return activar(validos[0]);
  }

  function destruir(quitar = true) {
    if (estado.destruido) return;
    estado.destruido = true;
    estado.token += 1;
    if (estado.rafId != null) cancelAnimationFrame(estado.rafId);
    estado.rafId = null;
    if (quitar) stage.remove();
    slot.classList.remove('animacion-activa');
    slot.classList.remove('animacion-cargando');
    if (controladoresPorSlot.get(slot) === controlador) controladoresPorSlot.delete(slot);
  }

  const controlador = {
    slot,
    manifiesto,
    manifiestoUrl,
    reproducir,
    reproducirSecuencia,
    duracionSecuencia(nombres) {
      return duracionSecuencia(manifiesto, nombres, { velocidad: estado.velocidad });
    },
    destruir,
    get nombre() {
      return estado.nombreActual;
    },
  };
  return controlador;
}

// Monta una animación dentro de un slot. Devuelve Promise<controlador|null>.
// Si el manifiesto o la animación no existen, o el usuario pide menos
// movimiento, devuelve null sin tocar el respaldo que muestra el slot.
export function montarAnimacion(slot, opciones = {}) {
  if (!slot || typeof slot.appendChild !== 'function') return Promise.resolve(null);
  const anterior = controladoresPorSlot.get(slot);
  if (anterior) anterior.destruir();
  if (opciones.respetarMovimiento !== false && prefiereMenosMovimiento()) {
    slot.classList.remove('animacion-cargando');
    return Promise.resolve(null);
  }

  const manifiestoUrl = String(opciones.manifiesto || '');
  const nombreInicial = String(opciones.animacion || '');
  if (!manifiestoUrl || !nombreInicial) {
    slot.classList.remove('animacion-cargando');
    return Promise.resolve(null);
  }

  const solicitud = (solicitudesPorSlot.get(slot) || 0) + 1;
  solicitudesPorSlot.set(slot, solicitud);

  // En el combate el respaldo es el retrato frontal; mientras cargan los
  // fotogramas de la pose trasera se oculta para que el sprite no parezca
  // girarse. Si falla la carga o hay menos movimiento, el respaldo vuelve.
  if (slot.classList.contains('combate-animacion')) slot.classList.add('animacion-cargando');
  const liberarCarga = () => {
    if (solicitudesPorSlot.get(slot) === solicitud) slot.classList.remove('animacion-cargando');
  };

  return cargarManifiesto(manifiestoUrl)
    .then((manifiesto) => {
      if (solicitudesPorSlot.get(slot) !== solicitud) return null;
      if (!slot.isConnected) {
        liberarCarga();
        return null;
      }
      if (!obtenerAnimacion(manifiesto, nombreInicial)) {
        liberarCarga();
        return null;
      }
      const controlador = crearControlador(slot, {
        manifiesto,
        manifiestoUrl,
        vista: opciones.vista,
        alt: opciones.alt,
      });
      controladoresPorSlot.set(slot, controlador);
      return controlador.reproducir(nombreInicial).then((ok) => {
        liberarCarga();
        if (!ok) {
          controlador.destruir();
          return null;
        }
        return controlador;
      });
    })
    .catch(() => {
      liberarCarga();
      return null;
    });
}

function montarDesdeSlot(slot, opciones) {
  let vista = slot.dataset.animacionVista || 'completo';
  if (slot.dataset.animacionVistaJson) {
    try {
      vista = JSON.parse(slot.dataset.animacionVistaJson);
    } catch {
      vista = 'completo';
    }
  }
  return montarAnimacion(slot, {
    manifiesto: slot.dataset.animacionManifiesto || '',
    animacion: slot.dataset.animacion || '',
    vista,
    alt: slot.dataset.animacionAlt || '',
    respetarMovimiento: opciones.respetarMovimiento,
  }).then((controlador) => (controlador ? { slot, controlador } : null));
}

// Busca todos los slots [data-animacion-manifiesto] dentro de `raiz` y los
// activa. Devuelve Promise<Array<{ slot, controlador }>>.
export function montarAnimaciones(raiz, opciones = {}) {
  if (!raiz) return Promise.resolve([]);
  const slots = [];
  if (typeof raiz.matches === 'function' && raiz.matches('[data-animacion-manifiesto]')) {
    slots.push(raiz);
  }
  if (typeof raiz.querySelectorAll === 'function') {
    slots.push(...raiz.querySelectorAll('[data-animacion-manifiesto]'));
  }
  if (!slots.length) return Promise.resolve([]);
  return Promise.all(slots.map((slot) => montarDesdeSlot(slot, opciones))).then((lista) =>
    lista.filter(Boolean)
  );
}

// Detiene y retira las animaciones de un contenedor (llamar antes de rehacer
// su innerHTML para no dejar bucles de requestAnimationFrame vivos).
export function destruirAnimaciones(raiz) {
  if (!raiz) return;
  const slots = [];
  if (typeof raiz.matches === 'function' && raiz.matches('[data-animacion-manifiesto]')) {
    slots.push(raiz);
  }
  if (typeof raiz.querySelectorAll === 'function') {
    slots.push(...raiz.querySelectorAll('[data-animacion-manifiesto]'));
  }
  for (const slot of slots) {
    const controlador = controladoresPorSlot.get(slot);
    if (controlador) controlador.destruir();
  }
}

// Genera el HTML de un slot animado con su contenido de respaldo dentro.
// El respaldo se ve hasta que los frames estén listos (o para siempre si algo
// falla o hay preferencia por menos movimiento).
export function htmlSlotAnimacion(opciones = {}) {
  const { manifiesto = '', animacion = '', vista = 'completo', clase = '', alt = '', rol = '', contenido = '' } = opciones;
  const esVistaObjeto = vista && typeof vista === 'object';
  const atributos = [
    `class="animacion-slot${clase ? ` ${escaparHtml(clase)}` : ''}"`,
    `data-animacion-manifiesto="${escaparHtml(manifiesto)}"`,
    `data-animacion="${escaparHtml(animacion)}"`,
    `data-animacion-vista="${escaparHtml(esVistaObjeto ? 'completo' : vista)}"`,
    `data-animacion-alt="${escaparHtml(alt)}"`,
  ];
  if (esVistaObjeto) {
    atributos.push(`data-animacion-vista-json="${escaparHtml(JSON.stringify(vista))}"`);
  }
  if (rol) atributos.push(`data-animacion-rol="${escaparHtml(rol)}"`);
  return `<span ${atributos.join(' ')}><span class="animacion-respaldo">${contenido}</span></span>`;
}
