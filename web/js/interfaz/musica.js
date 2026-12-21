// PETXANTE — música de fondo (interfaz).
// Dos pistas en bucle:
//   · normal  → The Abandoned Pet (pantalla de acceso y exploración)
//   · combate → Gentle Urgency (mientras dura un combate)
// Los navegadores bloquean el audio hasta la primera interacción del usuario: se intenta
// al cargar y, si el navegador lo rechaza, arranca con el primer clic, toque o tecla.

export const RUTA_MUSICA = 'assets/audio/the_abandoned_pet.mp3';
export const RUTA_MUSICA_COMBATE = 'assets/audio/gentle_urgency.mp3';
export const VOLUMEN_MUSICA = 0.12;
export const VOLUMEN_COMBATE = 0.16;
export const DURACION_FUNDIDO_MS = 400;
export const PASO_FUNDIDO_MS = 40;
export const MODO_NORMAL = 'normal';
export const MODO_COMBATE = 'combate';

const MODOS = [MODO_NORMAL, MODO_COMBATE];

function limitarVolumen(valor, porDefecto) {
  if (valor === undefined || valor === null) return porDefecto;
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return porDefecto;
  return Math.max(0, Math.min(1, numero));
}

function normalizarModo(modo) {
  return modo === MODO_COMBATE ? MODO_COMBATE : MODO_NORMAL;
}

function modoContrario(modo) {
  return modo === MODO_COMBATE ? MODO_NORMAL : MODO_COMBATE;
}

function crearControlInerte() {
  let modo = MODO_NORMAL;
  return {
    get activa() {
      return false;
    },
    get bloqueada() {
      return true;
    },
    get modo() {
      return modo;
    },
    ponerModo(nuevoModo) {
      modo = normalizarModo(nuevoModo);
    },
    parar() {},
    ponerVolumen() {},
    pausar() {},
    reanudar() {},
  };
}

export function iniciarMusicaFondo(opciones = {}) {
  const crearAudio = typeof opciones.crearAudio === 'function'
    ? opciones.crearAudio
    : (typeof Audio === 'function' ? (ruta) => new Audio(ruta) : null);

  if (!crearAudio) return crearControlInerte();

  const rutas = {
    [MODO_NORMAL]: opciones.ruta || opciones.rutaNormal || RUTA_MUSICA,
    [MODO_COMBATE]: opciones.rutaCombate || RUTA_MUSICA_COMBATE,
  };
  const volumenes = {
    [MODO_NORMAL]: limitarVolumen(opciones.volumen, VOLUMEN_MUSICA),
    [MODO_COMBATE]: limitarVolumen(opciones.volumenCombate, VOLUMEN_COMBATE),
  };
  const duracionFundido = Number.isFinite(opciones.duracionFundido)
    ? Math.max(0, opciones.duracionFundido)
    : DURACION_FUNDIDO_MS;
  const eventos = opciones.destinoEventos || globalThis;
  const programar = typeof opciones.programar === 'function'
    ? opciones.programar
    : (fn, ms) => setTimeout(fn, ms);
  const cancelar = typeof opciones.cancelar === 'function'
    ? opciones.cancelar
    : (id) => clearTimeout(id);

  const pistas = {};
  for (const clave of MODOS) {
    let audio = null;
    try {
      audio = crearAudio(rutas[clave]);
    } catch (error) {
      audio = null;
    }
    if (!audio) return crearControlInerte();
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = volumenes[clave];
    pistas[clave] = { audio, idFundido: null };
  }

  let modoDeseado = MODO_NORMAL;
  let activa = false;
  let bloqueada = false;
  let detenida = false;
  let pausada = false;
  let escuchasPuestas = false;

  function cancelarFundido(clave) {
    const pista = pistas[clave];
    if (pista.idFundido !== null && pista.idFundido !== undefined) {
      cancelar(pista.idFundido);
      pista.idFundido = null;
    }
  }

  function fundir(clave, objetivo, alTerminar) {
    const pista = pistas[clave];
    cancelarFundido(clave);
    const inicio = Number(pista.audio.volume) || 0;
    if (duracionFundido <= 0 || Math.abs(inicio - objetivo) < 0.001) {
      pista.audio.volume = objetivo;
      if (alTerminar) alTerminar();
      return;
    }
    const pasos = Math.max(1, Math.round(duracionFundido / PASO_FUNDIDO_MS));
    let paso = 0;
    const avanzar = () => {
      paso += 1;
      const t = Math.min(1, paso / pasos);
      pista.audio.volume = inicio + (objetivo - inicio) * t;
      if (paso >= pasos) {
        pista.idFundido = null;
        pista.audio.volume = objetivo;
        if (alTerminar) alTerminar();
      } else {
        pista.idFundido = programar(avanzar, PASO_FUNDIDO_MS);
      }
    };
    pista.idFundido = programar(avanzar, PASO_FUNDIDO_MS);
  }

  function alGesto() {
    intentar();
  }

  function quitarEscuchas() {
    if (!escuchasPuestas) return;
    escuchasPuestas = false;
    eventos.removeEventListener('pointerdown', alGesto, true);
    eventos.removeEventListener('keydown', alGesto, true);
    eventos.removeEventListener('touchstart', alGesto, true);
  }

  function asegurarEscuchas() {
    if (escuchasPuestas || detenida) return;
    escuchasPuestas = true;
    eventos.addEventListener('pointerdown', alGesto, true);
    eventos.addEventListener('keydown', alGesto, true);
    eventos.addEventListener('touchstart', alGesto, true);
  }

  function intentar() {
    if (detenida || pausada) return;
    const clave = modoDeseado;
    const audio = pistas[clave].audio;
    if (activa && !audio.paused) return;

    let intento;
    try {
      intento = audio.play();
    } catch (error) {
      activa = false;
      bloqueada = true;
      asegurarEscuchas();
      return;
    }

    if (intento && typeof intento.then === 'function') {
      intento
        .then(() => {
          if (detenida || modoDeseado !== clave) return;
          activa = true;
          bloqueada = false;
          quitarEscuchas();
        })
        .catch(() => {
          if (detenida || modoDeseado !== clave) return;
          activa = false;
          bloqueada = true;
          asegurarEscuchas();
        });
    } else {
      activa = true;
      bloqueada = false;
      quitarEscuchas();
    }
  }

  function ponerModo(nuevoModo) {
    if (detenida) return;
    const destino = normalizarModo(nuevoModo);
    if (destino === modoDeseado) {
      if (!activa) intentar();
      return;
    }
    modoDeseado = destino;

    const otraClave = modoContrario(destino);
    const otra = pistas[otraClave].audio;
    cancelarFundido(otraClave);
    if (!otra.paused && (Number(otra.volume) || 0) > 0) {
      fundir(otraClave, 0, () => {
        if (modoDeseado !== otraClave) otra.pause();
      });
    } else {
      otra.volume = 0;
      if (!otra.paused) otra.pause();
    }

    const nueva = pistas[destino];
    cancelarFundido(destino);
    if (destino === MODO_COMBATE) {
      try {
        nueva.audio.currentTime = 0;
      } catch (error) {
        // Aún sin metadatos: el navegador lo ignora y empieza desde el inicio.
      }
    }
    if (nueva.audio.paused) nueva.audio.volume = 0;
    activa = false;
    intentar();
    if (!detenida && modoDeseado === destino) fundir(destino, volumenes[destino], null);
  }

  function parar() {
    if (detenida) return;
    detenida = true;
    activa = false;
    quitarEscuchas();
    for (const clave of MODOS) {
      cancelarFundido(clave);
      pistas[clave].audio.pause();
    }
  }

  function ponerVolumen(valor) {
    const volumen = limitarVolumen(valor, volumenes[modoDeseado]);
    for (const clave of MODOS) {
      volumenes[clave] = volumen;
      cancelarFundido(clave);
      if (clave === modoDeseado) pistas[clave].audio.volume = volumen;
    }
  }

  // Pausa la música de fondo (p. ej. mientras suena el vídeo de evolución) sin
  // perder el modo ni el volumen; reanudar vuelve a la pista del modo activo.
  function pausar() {
    if (detenida || pausada) return;
    pausada = true;
    for (const clave of MODOS) {
      cancelarFundido(clave);
      pistas[clave].audio.pause();
    }
  }

  function reanudar() {
    if (detenida || !pausada) return;
    pausada = false;
    activa = false;
    intentar();
    if (!bloqueada) fundir(modoDeseado, volumenes[modoDeseado], null);
  }

  // Intenta arrancar ya (por si el navegador lo permite) y deja escuchas puestas
  // hasta que el primer gesto desbloquee el audio.
  asegurarEscuchas();
  intentar();

  return {
    get activa() {
      return activa;
    },
    get bloqueada() {
      return bloqueada;
    },
    get modo() {
      return modoDeseado;
    },
    ponerModo,
    parar,
    ponerVolumen,
    pausar,
    reanudar,
  };
}
