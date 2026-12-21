// PETXANTE — vídeo de evolución a pantalla completa (solo DOM y eventos).
// Cada salto de la cadena de evolución tiene su propio vídeo en
// js/datos/evolucion.js (`video`). Al evolucionar se reproduce el vídeo del
// salto realizado con su sonido original (sin silenciar), a pantalla completa
// (overlay que cubre todo y, si el navegador lo permite, pantalla completa
// nativa), y se cierra al terminar, al pulsar «Saltar», con Escape o si el
// archivo no se puede reproducir.

import { EVOLUCIONES, obtenerEvolucionPorId } from '../datos/evolucion.js';

export const RUTA_VIDEO_EVOLUCION = EVOLUCIONES.nimbu.video;

// Ruta del vídeo de una evolución por su id (p. ej. 'evolucion_nimbu_alta').
// Si el id no se reconoce, devuelve el vídeo de la primera evolución.
export function rutaVideoEvolucion(evolucionId) {
  const evolucion = obtenerEvolucionPorId(evolucionId);
  return (evolucion && evolucion.video) || RUTA_VIDEO_EVOLUCION;
}

let reproduciendo = false;

export function reproducirEvolucionVideo(opciones = {}) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('evolucion-overlay');
    const video = document.getElementById('evolucion-video');
    const botonSaltar = document.getElementById('evolucion-saltar');

    if (!overlay || !video || reproduciendo) {
      resolve();
      return;
    }

    const ruta = String(opciones.video || rutaVideoEvolucion(opciones.evolucionId) || RUTA_VIDEO_EVOLUCION);
    const rutaActual = video.getAttribute('src') || '';
    if (rutaActual !== ruta) {
      // Cada evolución usa su propio archivo: se cambia la fuente antes de
      // mostrar el overlay y se vuelve a cargar el vídeo.
      video.setAttribute('src', ruta);
      try {
        video.load();
      } catch (error) {
        // Sin load() disponible: play() cargará la nueva fuente igualmente.
      }
    }

    reproduciendo = true;
    let cerrado = false;

    const cerrar = () => {
      if (cerrado) return;
      cerrado = true;
      reproduciendo = false;
      try {
        video.pause();
      } catch (error) {
        // El vídeo aún no tenía metadatos: nada que pausar.
      }
      video.removeEventListener('ended', cerrar);
      video.removeEventListener('error', cerrar);
      if (botonSaltar) botonSaltar.removeEventListener('click', cerrar);
      document.removeEventListener('keydown', alPulsarTecla);
      document.removeEventListener('fullscreenchange', alCambiarPantallaCompleta);
      overlay.classList.remove('evolucionando-pantalla-completa');
      overlay.classList.add('oculto');
      document.body.classList.remove('evolucionando');
      if (document.fullscreenElement === overlay && typeof document.exitFullscreen === 'function') {
        try {
          const salida = document.exitFullscreen();
          if (salida && typeof salida.catch === 'function') salida.catch(() => {});
        } catch (error) {
          // Ya no estaba en pantalla completa nativa.
        }
      }
      if (typeof opciones.alCerrar === 'function') opciones.alCerrar();
      resolve();
    };

    const alPulsarTecla = (evento) => {
      if (evento.key === 'Escape' || evento.key === 'Enter' || evento.key === ' ') cerrar();
    };

    // Si el usuario sale de la pantalla completa nativa (p. ej. con Escape),
    // se cierra también el overlay para no dejar el vídeo a medias.
    const alCambiarPantallaCompleta = () => {
      if (cerrado) return;
      if (!document.fullscreenElement && overlay.classList.contains('evolucionando-pantalla-completa')) {
        cerrar();
      }
    };

    video.addEventListener('ended', cerrar);
    video.addEventListener('error', cerrar);
    if (botonSaltar) botonSaltar.addEventListener('click', cerrar);
    document.addEventListener('keydown', alPulsarTecla);
    document.addEventListener('fullscreenchange', alCambiarPantallaCompleta);

    overlay.setAttribute(
      'aria-label',
      typeof opciones.titulo === 'string' && opciones.titulo.trim() ? opciones.titulo.trim() : 'Evolución de Nimbu'
    );
    overlay.classList.remove('oculto');
    document.body.classList.add('evolucionando');

    // Pantalla completa nativa (best-effort): el overlay ya cubre toda la
    // ventana; en navegadores de escritorio se oculta además el marco del
    // navegador. Si el entorno no lo permite (WebView, iOS…), se ignora.
    if (
      opciones.pantallaCompleta !== false &&
      !document.fullscreenElement &&
      document.fullscreenEnabled &&
      typeof overlay.requestFullscreen === 'function'
    ) {
      try {
        const solicitud = overlay.requestFullscreen({ navigationUI: 'hide' });
        if (solicitud && typeof solicitud.then === 'function') {
          solicitud
            .then(() => {
              if (cerrado) {
                // El vídeo terminó antes de concederse la pantalla completa.
                if (document.fullscreenElement === overlay && typeof document.exitFullscreen === 'function') {
                  try {
                    const salida = document.exitFullscreen();
                    if (salida && typeof salida.catch === 'function') salida.catch(() => {});
                  } catch (error) {
                    // Ya no estaba en pantalla completa.
                  }
                }
                return;
              }
              if (document.fullscreenElement === overlay) {
                overlay.classList.add('evolucionando-pantalla-completa');
              }
            })
            .catch(() => {});
        } else if (document.fullscreenElement === overlay) {
          overlay.classList.add('evolucionando-pantalla-completa');
        }
      } catch (error) {
        // Sin pantalla completa nativa: queda el overlay a ventana completa.
      }
    }

    try {
      video.currentTime = 0;
    } catch (error) {
      // Sin metadatos todavía: el navegador empezará desde el principio.
    }
    video.muted = false;
    video.volume = 1;

    let intento;
    try {
      intento = video.play();
    } catch (error) {
      cerrar();
      return;
    }
    if (intento && typeof intento.then === 'function') {
      intento.catch(() => {
        // Autoplay bloqueado o archivo ilegible: no dejamos al jugador atrapado.
        cerrar();
      });
    }
  });
}
