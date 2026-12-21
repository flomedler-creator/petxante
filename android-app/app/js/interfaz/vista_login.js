// PETXANTE — pantallas de acceso (entrar / crear cuenta) y bienvenida animada.
// Interfaz pura: pinta el DOM, recoge eventos y delega el acceso en `alEntrar`
// (js/principal.js). Las cuentas son nombre de usuario + contraseña, sin correo.
// La estética sigue el tema claro y redondeado del juego (Baloo 2 + Nunito).

import { NOMBRE_JUEGO, VERSION } from '../nucleo/constantes.js';
import { escaparHtml } from '../nucleo/util.js';
import { obtenerEspecie } from '../datos/especies.js';
import {
  validarUsuario,
  validarPassword,
  USUARIO_MIN,
  USUARIO_MAX,
  PASSWORD_MIN,
} from '../nucleo/nube.js';

export const RETRATO_LOGIN = 'assets/criaturas/nimbu/retrato.webp';

export const FRASE_LOGIN = ['Cada paso es una aventura.', '¿Quién caminará contigo?'];
export const FRASE_BIENVENIDA = ['Tu compañero te está esperando.', 'La aventura empieza con vuestro próximo paso.'];
export const ETIQUETA_HUEVO = 'Tu primer compañero te espera';

// Envuelve cada palabra en un span animable con retardo escalonado (--i).
export function palabrasAnimadasHtml(lineas, claseLinea, clasePalabra) {
  let indice = 0;
  return lineas
    .map((linea, numero) => {
      const palabras = linea
        .split(/\s+/)
        .filter(Boolean)
        .map((palabra) => {
          const i = indice++;
          return `<span class="${clasePalabra}" style="--i:${i}">${escaparHtml(palabra)}</span>`;
        })
        .join(' ');
      return `<span class="${claseLinea} ${claseLinea}-${numero}">${palabras}</span>`;
    })
    .join('');
}

function cuentaPalabras(lineas) {
  return lineas.reduce((total, linea) => total + linea.split(/\s+/).filter(Boolean).length, 0);
}

// Datos del compañero para la pantalla de acceso a partir de una partida.
// Devuelve null si la partida no tiene un compañero válido.
export function datosMascotaLogin(partida) {
  const nimbu = partida && partida.nimbu;
  if (!nimbu || typeof nimbu !== 'object') return null;
  const especie = obtenerEspecie(nimbu.especie);
  if (!especie) return null;
  const retrato = especie.retratoFeliz || especie.retrato;
  if (!retrato) return null;
  return {
    retrato,
    retratoRespaldo: especie.retratoRespaldo || null,
    nombre: String(nimbu.nombre || especie.nombre || 'tu compañero'),
  };
}

// Mascota de la pantalla de acceso: el compañero ya adoptado (si lo hay) o un
// huevo misterioso animado que invita a empezar la aventura.
export function htmlMascotaLogin(mascota) {
  if (mascota && mascota.retrato) {
    const nombre = escaparHtml(mascota.nombre || 'tu compañero');
    const retrato = escaparHtml(mascota.retrato);
    return `
          <div class="login-mascota login-mascota-companero" data-mascota="companero">
            <span class="login-mascota-halo" aria-hidden="true"></span>
            <span class="login-mascota-anillo" aria-hidden="true"></span>
            <span class="login-mascota-sombra" aria-hidden="true"></span>
            <span class="login-mascota-figura" role="img" aria-label="${nombre} te está esperando">
              <img class="login-mascota-retrato" src="${retrato}" alt="" width="207" height="240" draggable="false" />
            </span>
            <span class="login-mascota-destello md1" aria-hidden="true">✦</span>
            <span class="login-mascota-destello md2" aria-hidden="true">✧</span>
          </div>`;
  }
  return `
          <div class="login-mascota login-mascota-huevo" data-mascota="huevo">
            <span class="login-mascota-anillo" aria-hidden="true"></span>
            <span class="login-mascota-sombra" aria-hidden="true"></span>
            <span class="login-huevo" role="img" aria-label="Huevo misterioso: ${escaparHtml(ETIQUETA_HUEVO)}">
              <span class="login-huevo-luz" aria-hidden="true"></span>
              <svg class="login-huevo-svg" viewBox="0 0 160 180" focusable="false" aria-hidden="true">
                <defs>
                  <radialGradient id="pxh-cascara" cx="34%" cy="22%" r="88%">
                    <stop offset="0" stop-color="#ffffff"/>
                    <stop offset="0.46" stop-color="#fff7fc"/>
                    <stop offset="0.8" stop-color="#ffe4f1"/>
                    <stop offset="1" stop-color="#ffc6df"/>
                  </radialGradient>
                  <linearGradient id="pxh-borde" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stop-color="#ff9ec8"/>
                    <stop offset="0.5" stop-color="#b99bff"/>
                    <stop offset="1" stop-color="#63d5f2"/>
                  </linearGradient>
                  <linearGradient id="pxh-luz" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stop-color="#fff6c9"/>
                    <stop offset="1" stop-color="#ffd85c" stop-opacity="0"/>
                  </linearGradient>
                </defs>
                <path d="M80 16 C 110 16 138 68 138 108 C 138 142 112 165 80 165 C 48 165 22 142 22 108 C 22 68 50 16 80 16 Z" fill="url(#pxh-cascara)" stroke="url(#pxh-borde)" stroke-width="4.5" stroke-linejoin="round"/>
                <path d="M56 44 C 48 56 44 69 44 82" fill="none" stroke="#ffffff" stroke-width="7.5" stroke-linecap="round" opacity="0.9"/>
                <circle cx="51" cy="95" r="3" fill="#ffffff" opacity="0.85"/>
                <circle cx="106" cy="61" r="9" fill="#ffc1dc"/>
                <circle cx="48" cy="74" r="6" fill="#ffe28a"/>
                <circle cx="47" cy="128" r="9.5" fill="#c3efff"/>
                <circle cx="106" cy="127" r="7" fill="#d4c0ff"/>
                <circle cx="77" cy="144" r="5.5" fill="#ffd0e4"/>
                <path d="M62 112 L79 98 L96 111 L87 132 L72 130 Z" fill="url(#pxh-luz)" opacity="0.85"/>
                <path d="M28 110 L46 100 L61 112 L79 98 L97 111 L113 99 L132 109" fill="none" stroke="#ffd85c" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity="0.42"/>
                <path d="M28 110 L46 100 L61 112 L79 98 L97 111 L113 99 L132 109" fill="none" stroke="#c98a2c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.78"/>
                <path d="M80 101 l2.3 5 5 2.3 -5 2.3 -2.3 5 -2.3 -5 -5 -2.3 5 -2.3z" fill="#fffdf1"/>
              </svg>
              <span class="login-huevo-destello hd1" aria-hidden="true">✦</span>
              <span class="login-huevo-destello hd2" aria-hidden="true">✧</span>
              <span class="login-huevo-destello hd3" aria-hidden="true">✦</span>
            </span>
            <span class="login-huevo-etiqueta"><span aria-hidden="true">✨</span> ${escaparHtml(ETIQUETA_HUEVO)}</span>
          </div>`;
}

export function htmlLogin(usuarioPrevio, mascota = null) {
  const usuario = escaparHtml(usuarioPrevio || '');
  const frase = FRASE_LOGIN.join(' ');
  return `
    <div class="pantalla-login" role="dialog" aria-modal="true" aria-labelledby="login-titulo">
      <div class="login-cielo" aria-hidden="true">
        <span class="login-mancha m1"></span>
        <span class="login-mancha m2"></span>
        <span class="login-mancha m3"></span>
        <span class="login-burbuja b1"></span>
        <span class="login-burbuja b2"></span>
        <span class="login-burbuja b3"></span>
        <span class="login-burbuja b4"></span>
        <span class="login-burbuja b5"></span>
        <span class="login-burbuja b6"></span>
        <span class="login-destello d1">✦</span>
        <span class="login-destello d2">✦</span>
        <span class="login-destello d3">✧</span>
        <span class="login-destello d4">✦</span>
        <span class="login-destello d5">✧</span>
      </div>

      <div class="login-lienzo">
        <section class="login-hero" aria-label="Presentación de PETXANTE">
          <div class="login-marca">
            <span class="marca-orbe" aria-hidden="true">💠</span>
            <span class="marca-nombre">${escaparHtml(NOMBRE_JUEGO)}</span>
            <span class="login-version">v${escaparHtml(VERSION)}</span>
          </div>
          <p class="login-kicker">
            <span>RPG de criaturas</span>
            <span class="login-kicker-punto" aria-hidden="true"></span>
            <span>Vilamarxant</span>
          </p>
${htmlMascotaLogin(mascota)}
          <h1 id="login-titulo" class="login-frase" aria-label="${escaparHtml(frase)}">
            ${palabrasAnimadasHtml(FRASE_LOGIN, 'login-frase-linea', 'login-palabra')}
          </h1>
          <p class="login-sub">Explora tu ciudad, encuentra criaturas y cría a un compañero que crece contigo.</p>
        </section>

        <section class="login-panel" aria-label="Acceso a la cuenta">
          <div class="login-tarjeta">
            <div class="login-pestanas" role="tablist" aria-label="Entrar o crear cuenta" data-modo="entrar">
              <span class="login-pestana-deslizante" aria-hidden="true"></span>
              <button type="button" role="tab" id="login-tab-entrar" class="login-pestana activa" data-modo="entrar" aria-selected="true" aria-controls="login-forma" tabindex="0">Entrar</button>
              <button type="button" role="tab" id="login-tab-crear" class="login-pestana" data-modo="crear" aria-selected="false" aria-controls="login-forma" tabindex="-1">Crear cuenta</button>
            </div>

            <form id="login-forma" class="login-forma" role="tabpanel" aria-labelledby="login-tab-entrar" novalidate autocomplete="on">
              <label class="login-campo" for="login-usuario">
                <span class="login-etiqueta">Nombre de usuario</span>
                <span class="login-control">
                  <span class="login-prefijo" aria-hidden="true">@</span>
                  <input id="login-usuario" name="username" type="text" inputmode="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="${USUARIO_MAX + 4}" placeholder="tu_nombre" value="${usuario}" required />
                </span>
              </label>

              <label class="login-campo" for="login-password">
                <span class="login-etiqueta">Contraseña</span>
                <span class="login-control">
                  <input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="Mínimo ${PASSWORD_MIN} caracteres" required />
                  <button type="button" class="login-ojo" data-objetivo="login-password" aria-label="Mostrar contraseña" aria-pressed="false">👁</button>
                </span>
              </label>

              <label class="login-campo login-campo-repetir" for="login-password2" hidden>
                <span class="login-etiqueta">Repite la contraseña</span>
                <span class="login-control">
                  <input id="login-password2" name="password2" type="password" autocomplete="new-password" placeholder="Otra vez, para estar seguros" />
                  <button type="button" class="login-ojo" data-objetivo="login-password2" aria-label="Mostrar contraseña" aria-pressed="false">👁</button>
                </span>
              </label>

              <p class="login-ayuda" id="login-ayuda"></p>
              <p class="login-mensaje" id="login-mensaje" role="alert" aria-live="assertive" hidden></p>

              <button type="submit" class="login-boton" id="login-enviar">
                <span class="login-boton-texto" id="login-boton-texto">Entrar en PETXANTE</span>
                <span class="login-boton-flecha" aria-hidden="true">→</span>
              </button>

              <p class="login-cambia" id="login-cambia"></p>
            </form>
          </div>
        </section>
      </div>
    </div>
  `;
}

const TEXTOS = {
  entrar: {
    ayuda: 'Escribe tu usuario y contraseña para continuar tu aventura.',
    boton: 'Entrar en PETXANTE',
    botonCargando: 'Abriendo tu aventura…',
    cambia: '¿Aún no tienes cuenta? <button type="button" class="login-enlace" data-modo="crear">Créala ahora</button>',
    autocompletar: 'current-password',
  },
  crear: {
    ayuda: `Elige un usuario de ${USUARIO_MIN} a ${USUARIO_MAX} caracteres (letras sin tildes, números o _) y una contraseña de al menos ${PASSWORD_MIN}.`,
    boton: 'Crear mi cuenta y jugar',
    botonCargando: 'Preparando tu aventura…',
    cambia: '¿Ya tienes cuenta? <button type="button" class="login-enlace" data-modo="entrar">Entra aquí</button>',
    autocompletar: 'new-password',
  },
};

// Monta la pantalla de acceso dentro de `contenedor`.
// opciones: { alEntrar({usuario, password, modo}) -> Promise<{ok, motivo?, usuario?, modo?}>,
//             alTerminar(resultado), usuarioPrevio?, mensaje?, mascota? }
// `mascota` solo se pasa cuando este navegador ya tiene una partida guardada
// (el jugador ya adoptó a su compañero); si no, se muestra el huevo animado.
export function iniciarPantallaLogin(contenedor, opciones = {}) {
  if (!contenedor) return { enfocar() {}, cerrar() {} };
  contenedor.innerHTML = htmlLogin(opciones.usuarioPrevio, opciones.mascota);

  const raiz = contenedor.querySelector('.pantalla-login');
  const pestanas = raiz.querySelector('.login-pestanas');
  const forma = raiz.querySelector('#login-forma');
  const campoUsuario = raiz.querySelector('#login-usuario');
  const campoPassword = raiz.querySelector('#login-password');
  const campoPassword2 = raiz.querySelector('#login-password2');
  const campoRepetir = raiz.querySelector('.login-campo-repetir');
  const ayuda = raiz.querySelector('#login-ayuda');
  const mensaje = raiz.querySelector('#login-mensaje');
  const boton = raiz.querySelector('#login-enviar');
  const botonTexto = raiz.querySelector('#login-boton-texto');
  const cambia = raiz.querySelector('#login-cambia');
  const botonesTab = Array.from(raiz.querySelectorAll('.login-pestana'));
  const ojos = Array.from(raiz.querySelectorAll('.login-ojo'));
  const campos = [campoUsuario, campoPassword, campoPassword2];

  let modo = 'entrar';
  let ocupado = false;

  function quitarError() {
    mensaje.hidden = true;
    mensaje.textContent = '';
    mensaje.classList.remove('error', 'info');
    for (const campo of campos) campo.removeAttribute('aria-invalid');
  }

  function mostrarMensaje(texto, tipo = 'error') {
    mensaje.hidden = false;
    mensaje.textContent = texto;
    mensaje.classList.remove('error', 'info');
    mensaje.classList.add(tipo === 'info' ? 'info' : 'error');
    if (tipo !== 'info') {
      mensaje.classList.remove('sacudida');
      // Fuerza el reinicio de la animación de sacudida.
      void mensaje.offsetWidth;
      mensaje.classList.add('sacudida');
    }
  }

  function aplicarModo(nuevoModo, { enfocar = false } = {}) {
    modo = nuevoModo === 'crear' ? 'crear' : 'entrar';
    const textos = TEXTOS[modo];
    pestanas.dataset.modo = modo;
    forma.setAttribute('aria-labelledby', modo === 'crear' ? 'login-tab-crear' : 'login-tab-entrar');
    for (const tab of botonesTab) {
      const activa = tab.dataset.modo === modo;
      tab.classList.toggle('activa', activa);
      tab.setAttribute('aria-selected', activa ? 'true' : 'false');
      tab.tabIndex = activa ? 0 : -1;
    }
    campoRepetir.hidden = modo !== 'crear';
    campoPassword.autocomplete = textos.autocompletar;
    campoPassword.placeholder = modo === 'crear' ? `Mínimo ${PASSWORD_MIN} caracteres` : 'Tu contraseña';
    ayuda.textContent = textos.ayuda;
    botonTexto.textContent = textos.boton;
    cambia.innerHTML = textos.cambia;
    quitarError();
    if (enfocar) campoUsuario.focus();
  }

  function enfocarInicial() {
    const fino = typeof globalThis.matchMedia === 'function' && globalThis.matchMedia('(pointer: fine)').matches;
    if (!fino) return;
    if (opciones.usuarioPrevio) campoPassword.focus();
    else campoUsuario.focus();
  }

  function ponerOcupado(valor) {
    ocupado = valor;
    boton.disabled = valor;
    boton.classList.toggle('cargando', valor);
    for (const campo of campos) campo.disabled = valor;
    for (const tab of botonesTab) tab.disabled = valor;
    botonTexto.textContent = valor ? TEXTOS[modo].botonCargando : TEXTOS[modo].boton;
  }

  async function enviar(evento) {
    if (evento) evento.preventDefault();
    if (ocupado) return;
    quitarError();

    const revisionUsuario = validarUsuario(campoUsuario.value);
    const clave = campoPassword.value;

    if (!revisionUsuario.ok) {
      campoUsuario.setAttribute('aria-invalid', 'true');
      mostrarMensaje(revisionUsuario.motivo);
      campoUsuario.focus();
      return;
    }
    if (!clave) {
      campoPassword.setAttribute('aria-invalid', 'true');
      mostrarMensaje('Escribe tu contraseña.');
      campoPassword.focus();
      return;
    }
    if (modo === 'crear') {
      const revisionClave = validarPassword(clave);
      if (!revisionClave.ok) {
        campoPassword.setAttribute('aria-invalid', 'true');
        mostrarMensaje(revisionClave.motivo);
        campoPassword.focus();
        return;
      }
      if (campoPassword2.value !== clave) {
        campoPassword2.setAttribute('aria-invalid', 'true');
        mostrarMensaje('Las dos contraseñas no coinciden.');
        campoPassword2.focus();
        return;
      }
    }

    const usuario = revisionUsuario.usuario;
    ponerOcupado(true);
    let resultado = null;
    try {
      resultado =
        typeof opciones.alEntrar === 'function'
          ? await opciones.alEntrar({ usuario, password: clave, modo })
          : { ok: false, motivo: 'El acceso no está disponible.' };
    } catch (error) {
      resultado = { ok: false, motivo: (error && error.message) || 'No se pudo completar el acceso.' };
    }
    if (!resultado || !resultado.ok) {
      ponerOcupado(false);
      const motivo = (resultado && resultado.motivo) || 'No se pudo completar el acceso.';
      mostrarMensaje(motivo);
      if (modo === 'entrar' && /contraseña/i.test(motivo)) {
        campoPassword.setAttribute('aria-invalid', 'true');
        campoPassword.focus();
        campoPassword.select();
      }
      return;
    }

    // Acceso correcto: se avisa a principal.js (oculta el login y muestra la bienvenida).
    if (typeof opciones.alTerminar === 'function') {
      opciones.alTerminar({ ...resultado, usuario: resultado.usuario || { nombreUsuario: usuario }, modo });
    }
  }

  // ---------- Eventos ----------

  for (const tab of botonesTab) {
    tab.addEventListener('click', () => {
      if (ocupado) return;
      aplicarModo(tab.dataset.modo);
    });
    tab.addEventListener('keydown', (evento) => {
      if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
      evento.preventDefault();
      const siguiente = modo === 'entrar' ? 'crear' : 'entrar';
      aplicarModo(siguiente);
      const tabSiguiente = botonesTab.find((b) => b.dataset.modo === siguiente);
      if (tabSiguiente) tabSiguiente.focus();
    });
  }

  cambia.addEventListener('click', (evento) => {
    const enlace = evento.target.closest('[data-modo]');
    if (!enlace || ocupado) return;
    aplicarModo(enlace.dataset.modo);
    campoUsuario.focus();
  });

  for (const ojo of ojos) {
    ojo.addEventListener('click', () => {
      const objetivo = raiz.querySelector(`#${ojo.dataset.objetivo}`);
      if (!objetivo) return;
      const visible = objetivo.type === 'text';
      objetivo.type = visible ? 'password' : 'text';
      ojo.setAttribute('aria-pressed', visible ? 'false' : 'true');
      ojo.setAttribute('aria-label', visible ? 'Mostrar contraseña' : 'Ocultar contraseña');
      ojo.textContent = visible ? '👁' : '🙈';
      objetivo.focus();
    });
  }

  for (const campo of campos) {
    campo.addEventListener('input', () => {
      if (!mensaje.hidden && mensaje.classList.contains('error')) quitarError();
      campo.removeAttribute('aria-invalid');
    });
  }

  forma.addEventListener('submit', enviar);

  // ---------- Arranque de la vista ----------

  aplicarModo('entrar');
  if (opciones.mensaje) mostrarMensaje(opciones.mensaje, 'info');
  const enfoque = setTimeout(enfocarInicial, 650);

  return {
    enfocar: enfocarInicial,
    cerrar() {
      clearTimeout(enfoque);
      contenedor.innerHTML = '';
    },
  };
}

// Muestra la bienvenida animada tras un acceso correcto. Se cierra sola, o al
// tocar/pulsar una tecla. opciones: { usuario, modo, retrato, contenedor, alCerrar, pausaMs }
export function mostrarBienvenida(opciones = {}) {
  const contenedor = opciones.contenedor || document.getElementById('bienvenida-raiz');
  if (!contenedor) {
    if (typeof opciones.alCerrar === 'function') opciones.alCerrar();
    return { cerrar() {} };
  }

  const nombre = String(opciones.usuario || '').trim();
  const retrato = opciones.retrato || RETRATO_LOGIN;
  const frase = FRASE_BIENVENIDA.join(' ');
  const reducido =
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const totalPalabras = cuentaPalabras(FRASE_BIENVENIDA);
  const saludo = nombre
    ? `${opciones.modo === 'crear' ? '¡Cuenta creada!' : 'Hola de nuevo,'} <strong>@${escaparHtml(nombre)}</strong>`
    : 'Hola de nuevo';

  contenedor.innerHTML = `
    <div class="pantalla-bienvenida" role="status" aria-live="polite">
      <div class="bienvenida-cielo" aria-hidden="true">
        <span class="bienvenida-haz"></span>
        <span class="bienvenida-chispa c1">✦</span>
        <span class="bienvenida-chispa c2">✧</span>
        <span class="bienvenida-chispa c3">✦</span>
        <span class="bienvenida-chispa c4">✧</span>
        <span class="bienvenida-chispa c5">✦</span>
        <span class="bienvenida-chispa c6">✧</span>
        <span class="bienvenida-chispa c7">✦</span>
        <span class="bienvenida-chispa c8">✧</span>
      </div>
      <div class="bienvenida-centro" style="--total:${totalPalabras}">
        <div class="bienvenida-mascota">
          <span class="bienvenida-halo" aria-hidden="true"></span>
          <img src="${escaparHtml(retrato)}" alt="" width="190" height="190" draggable="false" />
        </div>
        <p class="bienvenida-hola">${saludo}</p>
        <h2 class="bienvenida-frase" aria-label="${escaparHtml(frase)}">
          ${palabrasAnimadasHtml(FRASE_BIENVENIDA, 'bienvenida-linea', 'bienvenida-palabra')}
        </h2>
      </div>
    </div>
  `;

  const nodo = contenedor.querySelector('.pantalla-bienvenida');
  let cerrada = false;
  let temporizadores = [];
  let temporizadorCierre = null;

  function limpiar() {
    for (const id of temporizadores) clearTimeout(id);
    temporizadores = [];
    if (temporizadorCierre) clearTimeout(temporizadorCierre);
    temporizadorCierre = null;
    globalThis.removeEventListener('keydown', alTecla);
  }

  function cerrar() {
    if (cerrada) return;
    cerrada = true;
    limpiar();
    nodo.classList.add('saliendo');
    setTimeout(() => {
      contenedor.innerHTML = '';
      if (typeof opciones.alCerrar === 'function') opciones.alCerrar();
    }, reducido ? 0 : 520);
  }

  function alTecla() {
    cerrar();
  }

  requestAnimationFrame(() => nodo.classList.add('visible'));
  nodo.addEventListener('pointerdown', cerrar, { once: true });
  globalThis.addEventListener('keydown', alTecla);

  // Cierre automático tras dejar leer la frase con calma.
  const pausa = Number.isFinite(opciones.pausaMs)
    ? opciones.pausaMs
    : reducido
      ? 1800
      : 4900;
  temporizadorCierre = setTimeout(cerrar, pausa);

  return { cerrar, nodo };
}

