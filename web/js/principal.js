// PETXANTE — arranque y pegamento del juego (navegador).
// Carga/crea la partida, decide el día del mundo, conecta GPS, vistas y el
// flujo de combate con sus recompensas y el aprendizaje de Nimbu.
// Las reglas puras viven en js/motor; esta capa solo orquesta.

import {
  NOMBRE_JUEGO,
  VERSION,
  formatearNumero,
  DISTANCIA_INTERACCION_M,
} from './nucleo/constantes.js';
import { clamp, ahoraIso, fechaLocalIso, distanciaMetros } from './nucleo/util.js';
import {
  cargarOCrear,
  guardar,
  borrarPartida,
  exportarPartida,
  importarPartida,
  resumenAlmacen,
  almacenPorDefecto,
  cargar,
} from './nucleo/guardado.js';
import { crearNube, formatearErrorNube, nombreVisibleUsuario } from './nucleo/nube.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './nucleo/supabase_config.js';
import { crearPartidaInicial, atributosNimbu, crearNido } from './nucleo/estado.js';
import { crearCombate, ejecutarTurno } from './motor/combate.js';
import { escenarioDeEncuentro } from './motor/escenarios_combate.js';
import { obtenerHabilidad } from './datos/habilidades.js';
import { obtenerObjeto, PRECIO_CURACION } from './datos/objetos.js';
import { obtenerEspecie } from './datos/especies.js';
import { evolucionar, puedeEvolucionar, requisitosEvolucion } from './motor/evolucion.js';
import { aprenderHabilidad, rechazarHabilidad, ofertaHabilidad } from './motor/habilidades.js';
import { xpPorEnemigo, oroPorEnemigo, otorgarXp } from './motor/progresion.js';
import * as adminMotor from './motor/admin.js';
import {
  agregarOro,
  quitarOro,
  comprarObjeto,
  aplicarDrops,
  quitarObjeto,
  tieneObjeto,
  craftear,
  recompensaJefe,
} from './motor/inventario.js';
import { registrarEvento, aplicarAprendizaje } from './motor/ia_brumel.js';
import {
  registrarEntrenamiento,
  registrarDespertar,
  registrarDescanso,
  bonoPorHora,
  formatearHora,
} from './motor/ritmo.js';
import { procesarPaso, resumenEntrenamiento } from './motor/entrenamiento.js';
import {
  actualizarEncuentrosDelMundo,
  regenerarEncuentrosDelDia,
  periodoActual,
  marcarEncuentro,
  obtenerPuntosEspeciales,
  obtenerServicios,
  estaCercaDe,
  generarEncuentrosDePrueba,
  quitarEncuentrosDePrueba,
} from './mundo/encuentros.js';
import { iniciarVistaMapa } from './interfaz/vista_mapa.js';
import { renderFicha } from './interfaz/vista_ficha.js';
import { renderInventario } from './interfaz/vista_inventario.js';
import { renderAjustes } from './interfaz/vista_ajustes.js';
import { renderAdmin } from './interfaz/vista_admin.js';
import { renderSubidaNivel } from './interfaz/vista_subida_nivel.js';
import { NOMBRES_ATRIBUTOS } from './motor/atributos.js';
import { reproducirEvolucionVideo } from './interfaz/evolucion_video.js';
import { abrirCombate } from './interfaz/vista_combate.js';
import { datosMascotaLogin, iniciarPantallaLogin, mostrarBienvenida } from './interfaz/vista_login.js';
import { iniciarMusicaFondo } from './interfaz/musica.js';

// ---------- Estado global de la sesión ----------

const almacen = almacenPorDefecto();
const arranque = cargarOCrear(almacen);
const partida = arranque.partida;

// ---------- Nube local (Supabase) ----------
// La partida en localStorage es la caché/offline. Con sesión iniciada, la
// copia de Supabase local es la fuente de verdad: al entrar se descarga (o se
// sube si la cuenta aún no tiene partida) y cada guardado se sincroniza.
const nube = crearNube({ url: SUPABASE_URL, anonKey: SUPABASE_ANON_KEY, almacen });
const estadoNube = {
  configurada: nube.configurada,
  url: nube.url,
  usuario: nube.usuario(),
  sincronizando: false,
  pendiente: false,
  ultimoError: null,
  ultimoErrorAvisado: null,
  ultimaSincronizacion: null,
  ultimaCarga: null,
  ranking: [],
  cargandoRanking: false,
  errorRanking: null,
};
let nubeLista = false; // no subir hasta reconciliar la partida local con la nube
let temporizadorNube = null;
let rankingCargado = false;
const CLAVE_DUENO_NUBE = 'petxante_dueno_nube_v1'; // última cuenta dueña de la partida local
let appIniciada = false; // mapa y vistas montados tras el primer acceso
let controlLogin = null;
let controlBienvenida = null;

let vistaMapa = null;
let combateActual = null; // { combate, encuentro }
let combateControl = null;
let musicaFondo = null;
let xpEntrenamientoPendiente = 0;
let ultimoAvisoEntrenamiento = 0;
let infoSubidaNivel = null;

// ---------- Utilidades de interfaz ----------

const $ = (id) => document.getElementById(id);

function mensaje(texto, tipo = 'info') {
  const contenedor = $('mensajes');
  if (!contenedor) return;
  const div = document.createElement('div');
  div.className = `mensaje ${tipo}`;
  div.textContent = texto;
  contenedor.appendChild(div);
  while (contenedor.children.length > 3) contenedor.removeChild(contenedor.firstChild);
  setTimeout(() => div.remove(), 3800);
}

function actualizarCabecera() {
  $('cabecera-version').textContent = `v${VERSION}`;
  const nivel = $('cabecera-nivel');
  if (nivel) nivel.textContent = `💠 ${partida.nimbu.nombre} · Nv ${partida.nimbu.nivel}`;
  $('cabecera-oro').textContent = `🪙 ${formatearNumero(partida.inventario.oro)}`;
  $('cabecera-fecha').textContent = `📅 ${partida.mundo.fecha}`;
}

function guardarPartida() {
  if (!partida.ajustes.autoGuardar) return;
  const resultado = guardar(almacen, partida);
  if (!resultado.ok) mensaje(`No se pudo guardar la partida (${resultado.motivo}).`, 'error');
  actualizarCabecera();
  programarSubidaNube();
}

// ---------- Nube local (Supabase): sincronización ----------

function actualizarEstadoNube() {
  estadoNube.usuario = nube.usuario();
  estadoNube.configurada = nube.configurada;
  const nombre = nombreVisibleUsuario(estadoNube.usuario);
  if (nombre) estadoNube.ultimoUsuario = nombre;
}

// Marca de propietario de la partida local: evita subir la partida de otra
// cuenta cuando en el mismo navegador entra un usuario nuevo sin partida.
function leerDuenoLocal() {
  try {
    return almacen.getItem(CLAVE_DUENO_NUBE) || null;
  } catch {
    return null;
  }
}

function guardarDuenoLocal(id) {
  if (!id) return;
  try {
    almacen.setItem(CLAVE_DUENO_NUBE, String(id));
  } catch {
    /* almacén lleno o no disponible: la nube sigue siendo la fuente de verdad */
  }
}

// El nombre del jugador en la partida toma el usuario de la cuenta.
function aplicarNombreJugador() {
  const nombre = nombreVisibleUsuario(nube.usuario());
  if (nombre && partida.jugador) partida.jugador.nombre = nombre;
}

// Retrato del compañero para la bienvenida (feliz si la especie lo tiene).
function retratoBienvenida() {
  const especie = obtenerEspecie(partida.nimbu.especie);
  return (especie && (especie.retratoFeliz || especie.retrato)) || 'assets/criaturas/nimbu/retrato.webp';
}

// Repinta Ajustes solo si está visible y el jugador no está escribiendo.
function refrescarAjustesSiVisible() {
  const panel = $('panel-ajustes');
  if (!panel || !panel.classList.contains('activa')) return;
  const activo = document.activeElement;
  if (activo && panel.contains(activo) && /^(INPUT|TEXTAREA|SELECT)$/.test(activo.tagName)) return;
  renderAjustes(ctx, panel);
}

function programarSubidaNube(espera = 800) {
  if (!nubeLista || !nube.usuario()) return;
  if (temporizadorNube) clearTimeout(temporizadorNube);
  temporizadorNube = setTimeout(() => {
    temporizadorNube = null;
    subirPartidaNube();
  }, espera);
}

async function subirPartidaNube(forzar = false) {
  if (!nube.usuario()) return { ok: false, motivo: 'sin_sesion' };
  if (estadoNube.sincronizando) {
    estadoNube.pendiente = true;
    return { ok: false, motivo: 'en_curso' };
  }
  estadoNube.sincronizando = true;
  estadoNube.ultimoError = null;
  refrescarAjustesSiVisible();
  let resultado = { ok: true };
  try {
    const respuesta = await nube.guardarPartida(partida);
    estadoNube.ultimaSincronizacion = ahoraIso();
    estadoNube.ultimoErrorAvisado = null;
    const actual = nube.usuario();
    if (actual) guardarDuenoLocal(actual.id);
    resultado = { ok: true, respuesta };
  } catch (error) {
    const texto = formatearErrorNube(error);
    estadoNube.ultimoError = texto;
    resultado = { ok: false, motivo: texto };
    if (forzar || estadoNube.ultimoErrorAvisado !== texto) {
      mensaje(`No se pudo guardar en la nube: ${texto}`, 'error');
      estadoNube.ultimoErrorAvisado = texto;
    }
  } finally {
    estadoNube.sincronizando = false;
    actualizarEstadoNube(); // la sesión pudo caducar durante la petición
    refrescarAjustesSiVisible();
    if (estadoNube.pendiente) {
      estadoNube.pendiente = false;
      programarSubidaNube(300);
    }
  }
  return resultado;
}

// Sustituye la partida en memoria y en la caché local por la de la nube
// (pasa por el mismo saneado/migración que una importación JSON).
function adoptarPartidaNube(datos) {
  const resultado = importarPartida(JSON.stringify(datos));
  if (!resultado.ok) return { ok: false, motivo: resultado.motivo };
  for (const clave of Object.keys(partida)) delete partida[clave];
  Object.assign(partida, resultado.partida);
  aplicarNombreJugador();
  ensureDia();
  guardar(almacen, partida);
  return { ok: true };
}

async function descargarDeNube({ silencioso = false } = {}) {
  if (!nube.usuario()) {
    if (!silencioso) mensaje('Inicia sesión para descargar de la nube.', 'error');
    return { ok: false, motivo: 'sin_sesion' };
  }
  try {
    const datos = await nube.cargarPartida();
    if (!datos) {
      // La cuenta aún no tiene partida: se sube la local como migración inicial,
      // salvo que el navegador conserve la partida de otra cuenta (multijugador).
      const actual = nube.usuario();
      const dueno = leerDuenoLocal();
      let partidaNueva = false;
      if (actual && dueno && dueno !== actual.id) {
        const nueva = crearPartidaInicial({ ubicacion: partida.jugador.ubicacion });
        for (const clave of Object.keys(partida)) delete partida[clave];
        Object.assign(partida, nueva);
        partidaNueva = true;
      }
      aplicarNombreJugador();
      if (partidaNueva) {
        ensureDia();
        guardar(almacen, partida);
        if (appIniciada) refrescarTodo();
      }
      const subida = await subirPartidaNube(true);
      if (!silencioso) {
        mensaje(
          subida.ok
            ? partidaNueva
              ? 'Cuenta nueva: empiezas una partida desde cero en la nube.'
              : 'Tu cuenta no tenía partida: se ha subido la local.'
            : `No se pudo subir: ${subida.motivo}`,
          subida.ok ? 'exito' : 'error',
        );
      }
      return subida;
    }
    const adopcion = adoptarPartidaNube(datos);
    if (!adopcion.ok) {
      const texto = `La partida de la nube no es válida (${adopcion.motivo}).`;
      estadoNube.ultimoError = texto;
      if (!silencioso) mensaje(texto, 'error');
      return { ok: false, motivo: texto };
    }
    estadoNube.ultimaCarga = ahoraIso();
    estadoNube.ultimoError = null;
    const actual = nube.usuario();
    if (actual) guardarDuenoLocal(actual.id);
    if (appIniciada) refrescarTodo();
    if (!silencioso) mensaje('Partida descargada de la nube.', 'exito');
    return { ok: true };
  } catch (error) {
    const texto = formatearErrorNube(error);
    estadoNube.ultimoError = texto;
    actualizarEstadoNube();
    if (!silencioso) mensaje(`No se pudo descargar de la nube: ${texto}`, 'error');
    return { ok: false, motivo: texto };
  }
}

async function cargarRanking(forzar = false) {
  if (!nube.usuario()) {
    estadoNube.ranking = [];
    return { ok: false, motivo: 'sin_sesion' };
  }
  if (estadoNube.cargandoRanking) return { ok: false, motivo: 'en_curso' };
  if (rankingCargado && !forzar) return { ok: true };
  estadoNube.cargandoRanking = true;
  estadoNube.errorRanking = null;
  refrescarAjustesSiVisible();
  try {
    estadoNube.ranking = await nube.ranking(50);
    rankingCargado = true;
  } catch (error) {
    estadoNube.errorRanking = formatearErrorNube(error);
    actualizarEstadoNube();
  } finally {
    estadoNube.cargandoRanking = false;
    refrescarAjustesSiVisible();
  }
  return { ok: !estadoNube.errorRanking };
}

// Acceso con nombre de usuario y contraseña (sin correo). `modo` es 'entrar'
// o 'crear'; devuelve { ok, usuario, modo, aviso? } o { ok:false, motivo }.
async function nubeEntrar(usuario, password) {
  const nombre = String(usuario || '').trim();
  if (!nombre || !password) return { ok: false, motivo: 'Escribe tu usuario y contraseña.' };
  try {
    const respuesta = await nube.iniciarSesion(nombre, password);
    return await completarAcceso('entrar', respuesta.usuario);
  } catch (error) {
    return { ok: false, motivo: formatearErrorNube(error) };
  }
}

async function nubeRegistrar(usuario, password) {
  const nombre = String(usuario || '').trim();
  if (!nombre || !password) return { ok: false, motivo: 'Escribe tu usuario y contraseña.' };
  try {
    const respuesta = await nube.registrar(nombre, password);
    return await completarAcceso('crear', respuesta.usuario);
  } catch (error) {
    return { ok: false, motivo: formatearErrorNube(error) };
  }
}

// Tras autenticar: descarga la partida de la nube (o migra/crea la local) y
// prepara el ranking. La interfaz de acceso se encarga de mostrar errores.
async function completarAcceso(modo, usuarioAuth) {
  actualizarEstadoNube();
  rankingCargado = false;
  const descarga = await descargarDeNube({ silencioso: true });
  nubeLista = true;
  cargarRanking(true);
  const usuario = { ...(usuarioAuth || estadoNube.usuario || {}) };
  return {
    ok: true,
    usuario,
    modo,
    aviso: descarga && descarga.ok === false ? descarga.motivo : null,
  };
}

async function nubeSalir() {
  await nube.cerrarSesion();
  actualizarEstadoNube();
  estadoNube.ranking = [];
  estadoNube.errorRanking = null;
  estadoNube.ultimaSincronizacion = null;
  estadoNube.ultimaCarga = null;
  estadoNube.ultimoError = null;
  rankingCargado = false;
  nubeLista = false;
  if (controlBienvenida) {
    controlBienvenida.cerrar();
    controlBienvenida = null;
  }
  if (combateControl) {
    combateControl.cerrar();
    combateControl = null;
    combateActual = null;
    if (musicaFondo) musicaFondo.ponerModo('normal');
  }
  document.body.classList.add('sin-sesion');
  mostrarLogin({ mensaje: 'Sesión cerrada. Entra de nuevo cuando quieras.' });
  return { ok: true };
}

// Historial de eventos en la nube (evolución, jefes, subidas de nivel…).
// Se retrasa para que el guardado en curso llegue antes que el evento.
function nubeEvento(tipo, detalle = {}) {
  if (!nube.usuario()) return;
  setTimeout(() => {
    if (!nube.usuario()) return;
    nube.registrarEvento(tipo, detalle).catch(() => {});
  }, 1500);
}

// Al abrir la página: si hay una sesión guardada se valida contra Supabase
// local y se entra directamente; si no (o si caducó), se muestra el acceso.
async function restaurarSesionNube() {
  actualizarEstadoNube();
  if (!estadoNube.usuario) {
    nubeLista = false;
    return false;
  }
  await descargarDeNube({ silencioso: true });
  if (!nube.usuario()) {
    // El token ya no sirve y no se pudo refrescar: vuelta a la pantalla de acceso.
    actualizarEstadoNube();
    nubeLista = false;
    return false;
  }
  nubeLista = true;
  cargarRanking(true);
  return true;
}

// ---------- Pantallas de acceso y bienvenida ----------

function mostrarLogin(opciones = {}) {
  opciones.mascota = opciones.mascota || (() => { const guardada = cargar(almacen); return guardada.ok ? datosMascotaLogin(guardada.partida) : null; })();
  document.body.classList.add('sin-sesion');
  controlLogin = iniciarPantallaLogin($('login-raiz'), {
    usuarioPrevio: opciones.usuarioPrevio || estadoNube.ultimoUsuario || '',
    mensaje: opciones.mensaje || '',
    alEntrar: async (datos) =>
      datos.modo === 'crear'
        ? nubeRegistrar(datos.usuario, datos.password)
        : nubeEntrar(datos.usuario, datos.password),
    alTerminar: (resultado) => entrarAlJuego(resultado),
  });
}

function ocultarLogin() {
  if (controlLogin) {
    controlLogin.cerrar();
    controlLogin = null;
  }
  const raizLogin = $('login-raiz');
  if (raizLogin) raizLogin.innerHTML = '';
}

function entrarAlJuego(resultado) {
  ocultarLogin();
  arrancarAplicacion();
  if (!resultado || !resultado.ok) return;
  if (resultado.aviso) mensaje(`Aviso de la nube: ${resultado.aviso}`, 'error');
  if (controlBienvenida) {
    controlBienvenida.cerrar();
    controlBienvenida = null;
  }
  controlBienvenida = mostrarBienvenida({
    usuario: nombreVisibleUsuario(resultado.usuario || nube.usuario()),
    modo: resultado.modo || 'entrar',
    retrato: retratoBienvenida(),
    alCerrar: () => {
      controlBienvenida = null;
      if (vistaMapa) vistaMapa.estadoMapa.mapa.invalidateSize();
    },
  });
}

// ---------- Día del mundo y zona ----------

function ensureDia() {
  const hoy = fechaLocalIso();
  if (partida.mundo.fecha !== hoy) {
    registrarEvento(partida.nimbu.memoria, 'dia_jugado');
  }
  const resultado = actualizarEncuentrosDelMundo(partida.mundo, hoy, partida.jugador.ubicacion, {
    nivelJugador: partida.nimbu.nivel,
    periodo: periodoActual(),
  });
  partida.mundo = resultado.mundo;
}

function regenerarZona(auto = false) {
  const fuerza = { fecha: '', encuentros: [] };
  const resultado = actualizarEncuentrosDelMundo(fuerza, fechaLocalIso(), partida.jugador.ubicacion, {
    nivelJugador: partida.nimbu.nivel,
    periodo: periodoActual(),
  });
  partida.mundo = resultado.mundo;
  guardarPartida();
  if (vistaMapa) vistaMapa.renderTodo();
  mensaje(auto ? 'Nueva zona detectada: criaturas regeneradas.' : 'Nueva ronda de criaturas en la zona.', 'exito');
}

// ---------- Criaturas de prueba (probar combate sin caminar) ----------
// Coloca 4 criaturas de nivel bajo (Nv 1–2) alrededor del marcador del jugador
// y siempre a menos de 20 m. Reemplaza las anteriores de prueba y conserva
// las criaturas normales del día.

function spawnearCriaturasPrueba() {
  const u = partida.jugador.ubicacion;
  const nuevas = generarEncuentrosDePrueba({
    lat: u.lat,
    lng: u.lng,
    fecha: partida.mundo.fecha || fechaLocalIso(),
  });
  const resto = quitarEncuentrosDePrueba(partida.mundo.encuentros || []);
  partida.mundo.encuentros = [...nuevas, ...resto].slice(0, 48);
  guardarPartida();
  refrescarTodo();
  const detalle = nuevas.map((e) => `${e.nombre} Nv ${e.nivel}`).join(' · ');
  mensaje(`🧪 Aparecen ${nuevas.length} criaturas de nivel bajo junto a ti: ${detalle}.`, 'exito');
  return { ok: true, encuentros: nuevas };
}

function limpiarCriaturasPrueba() {
  const antes = (partida.mundo.encuentros || []).filter((e) => e && e.prueba === true).length;
  if (!antes) {
    mensaje('No hay criaturas de prueba que quitar.', 'info');
    return { ok: true, quitadas: 0 };
  }
  partida.mundo.encuentros = quitarEncuentrosDePrueba(partida.mundo.encuentros || []);
  guardarPartida();
  refrescarTodo();
  mensaje(`🧹 ${antes} criatura${antes === 1 ? '' : 's'} de prueba quitada${antes === 1 ? '' : 's'}.`, 'exito');
  return { ok: true, quitadas: antes };
}

// ¿Está el jugador a menos de DISTANCIA_INTERACCION_M del punto? Si no,
// avisa con la distancia real y devuelve false. `nombre` es opcional.
function comprobarCerca(punto, nombre) {
  if (!punto || !Number.isFinite(Number(punto.lat)) || !Number.isFinite(Number(punto.lng))) {
    return false;
  }
  const u = partida.jugador.ubicacion;
  const metros = distanciaMetros(u.lat, u.lng, Number(punto.lat), Number(punto.lng));
  if (estaCercaDe(u.lat, u.lng, Number(punto.lat), Number(punto.lng), DISTANCIA_INTERACCION_M)) {
    return true;
  }
  mensaje(
    `🚶 Estás a ${Math.round(metros)} m de ${nombre || punto.nombre || 'ese lugar'}. Acércate a menos de ${DISTANCIA_INTERACCION_M} m para interactuar.`,
    'error'
  );
  return false;
}

function servicioMasCercano(tipo) {
  const u = partida.jugador.ubicacion;
  const puntos = obtenerServicios().filter((p) => p.tipo === tipo);
  if (!puntos.length) return null;
  return puntos.slice().sort(
    (a, b) =>
      distanciaMetros(u.lat, u.lng, a.lat, a.lng) - distanciaMetros(u.lat, u.lng, b.lat, b.lng)
  )[0];
}

function fijarUbicacionGps(ubic) {
  if (!ubic || !Number.isFinite(Number(ubic.lat)) || !Number.isFinite(Number(ubic.lng))) return;
  const t = Number(ubic.t) || Date.parse(ubic.fechaIso) || Date.now();
  const fecha = new Date(t);
  const b = partida.nimbu;
  const bono = bonoPorHora(b.ritmo, fecha);
  const paso = procesarPaso(
    b.actividad,
    {
      lat: Number(ubic.lat),
      lng: Number(ubic.lng),
      precisionM: ubic.precisionM,
      t,
    },
    { fechaHoy: fechaLocalIso(fecha), multiplicadorRitmo: bono.multiplicador }
  );
  b.actividad = paso.actividad;
  let subidaPendiente = null;

  if (paso.ok) {
    // El hábito de entrenar se aprende por sesiones (primera caminata del día
    // o tras 6 h sin entrenar), no por cada lectura del GPS.
    const ultimo = b.ritmo.ultimoEntrenamiento ? Date.parse(b.ritmo.ultimoEntrenamiento) : 0;
    if (paso.primerMovimientoDelDia || !ultimo || t - ultimo > 6 * 3600 * 1000) {
      b.ritmo = registrarEntrenamiento(b.ritmo, fecha);
    }
    if (paso.xpGanada > 0) {
      const nivelAntes = b.nivel;
      const progreso = otorgarXp(b, paso.xpGanada);
      b.nivel = progreso.nivel;
      b.xp = progreso.xp;
      b.puntosLibres = progreso.puntosLibres;
      xpEntrenamientoPendiente += paso.xpGanada;
      if (progreso.nivelesGanados > 0) {
        mensaje(
          `🎉 ¡${b.nombre} sube a nivel ${b.nivel}! +${progreso.puntosLibresGanados} puntos libres.`,
          'exito'
        );
        for (const aviso of novedadesNimbu()) mensaje(aviso, 'info');
        xpEntrenamientoPendiente = 0;
        ultimoAvisoEntrenamiento = Date.now();
        if (progreso.puntosLibres > 0) {
          subidaPendiente = {
            nivelAntes,
            nivelDespues: progreso.nivel,
            nivelesGanados: progreso.nivelesGanados,
            mejoras: progreso.mejoras,
          };
        }
      } else if (Date.now() - ultimoAvisoEntrenamiento > 8000) {
        const resumen = resumenEntrenamiento(b.actividad);
        mensaje(
          `🏃 ${paso.modo === 'correr' ? 'Corriendo' : 'Caminando'}: +${xpEntrenamientoPendiente} XP para ${b.nombre} · hoy ${Math.round(resumen.hoy.metros)} m`,
          'info'
        );
        xpEntrenamientoPendiente = 0;
        ultimoAvisoEntrenamiento = Date.now();
      }
    }
  }

  partida.jugador.ubicacion = {
    lat: Number(ubic.lat),
    lng: Number(ubic.lng),
    precisionM: ubic.precisionM || null,
    fuente: 'gps',
    fechaIso: ubic.fechaIso || fecha.toISOString(),
  };
  guardarPartida();
  if (paso.ok) refrescarTodo();
  if (subidaPendiente) abrirSubidaNivel(subidaPendiente);
}

// ---------- Acciones fuera de combate ----------

// Nido dinámico del jugador ({ lat, lng, fechaIso }) como punto de juego, o null
// si aún no lo ha establecido.
function puntoNidoActual() {
  return obtenerPuntosEspeciales(partida.nido).find((p) => p.tipo === 'nido') || null;
}

function descansar() {
  const nido = puntoNidoActual();
  if (!nido) {
    mensaje('🪺 Aún no tienes nido. Establécelo en tu ubicación desde el mapa o la ficha de Nimbu.', 'error');
    return false;
  }
  if (!comprobarCerca(nido, 'el Nido de Nimbu')) return false;
  const saludMax = atributosNimbu(partida).saludMax;
  partida.nimbu.salud = saludMax;
  mensaje('Nimbu descansa en el nido y recupera toda su salud.', 'exito');
  guardarPartida();
  refrescarTodo();
  return true;
}

// Establece el nido en la ubicación actual del jugador o lo muda a ella.
// Solo puede trasladarse una vez al día (fechaIso = fecha del último traslado).
function establecerNido() {
  const hoy = fechaLocalIso();
  const existente = partida.nido;
  if (existente && existente.fechaIso === hoy) {
    mensaje('🪺 Ya has mudado el nido hoy. Vuelve mañana para trasladarlo.', 'error');
    return false;
  }
  const nuevo = crearNido(partida.jugador.ubicacion, hoy);
  if (!nuevo) {
    mensaje('No se pudo establecer el nido: la ubicación actual no es válida.', 'error');
    return false;
  }
  partida.nido = nuevo;
  mensaje(
    existente
      ? '🪺 Has mudado el nido a tu ubicación actual. Nimbu ya puede descansar aquí.'
      : '🪺 Nido establecido en tu ubicación actual. Nimbu recupera toda su salud al descansar en él.',
    'exito'
  );
  guardarPartida();
  refrescarTodo();
  return true;
}

function registrarDespertarUI() {
  const ahora = new Date();
  partida.nimbu.ritmo = registrarDespertar(partida.nimbu.ritmo, ahora);
  mensaje(`☀️ ${partida.nimbu.nombre} apunta que te despiertas a las ${formatearHora(ahora.getHours())}.`, 'exito');
  guardarPartida();
  refrescarTodo();
}

function registrarDescansoUI() {
  const ahora = new Date();
  partida.nimbu.ritmo = registrarDescanso(partida.nimbu.ritmo, ahora);
  mensaje(`🌙 ${partida.nimbu.nombre} apunta que descansas a las ${formatearHora(ahora.getHours())}.`, 'exito');
  guardarPartida();
  refrescarTodo();
}

function usarConsumible(id) {
  const inv = partida.inventario;
  if (!tieneObjeto(inv, id, 1)) return;
  if (id === 'baya_vital') {
    quitarObjeto(inv, id, 1);
    const saludMax = atributosNimbu(partida).saludMax;
    const antes = partida.nimbu.salud;
    partida.nimbu.salud = clamp(antes + 35, 0, saludMax);
    mensaje(`Baya vital: +${partida.nimbu.salud - antes} de salud.`, 'exito');
    guardarPartida();
    refrescarTodo();
  } else {
    mensaje('Ese objeto solo se puede usar durante un combate.', 'error');
  }
}

// Reparto de puntos libres y pantalla de subida de nivel.
function abrirSubidaNivel(info = null) {
  const modal = $('subida-nivel-modal');
  if (!modal) return;
  infoSubidaNivel = info;
  renderSubidaNivel(ctx, modal, infoSubidaNivel);
  modal.classList.remove('oculto');
}

function cerrarSubidaNivel() {
  const modal = $('subida-nivel-modal');
  if (modal) modal.classList.add('oculto');
  infoSubidaNivel = null;
}

function confirmarSubidaNivel() {
  cerrarSubidaNivel();
  guardarPartida();
  refrescarTodo();
}

function asignarPuntoLibre(stat) {
  if (!NOMBRES_ATRIBUTOS.includes(stat)) return false;
  const b = partida.nimbu;
  if ((b.puntosLibres || 0) <= 0) return false;
  if (!b.puntosAsignados || typeof b.puntosAsignados !== 'object') b.puntosAsignados = {};
  b.puntosLibres -= 1;
  b.puntosAsignados[stat] = Math.max(0, Math.floor(Number(b.puntosAsignados[stat]) || 0)) + 1;
  guardarPartida();
  refrescarTodo();
  const modal = $('subida-nivel-modal');
  if (modal && !modal.classList.contains('oculto')) {
    renderSubidaNivel(ctx, modal, infoSubidaNivel);
  }
  return true;
}

function craftearReceta(recetaId) {
  const resultado = craftear(partida.inventario, recetaId);
  mensaje(resultado.mensaje || (resultado.ok ? 'Objeto fabricado.' : 'No se pudo fabricar.'), resultado.ok ? 'exito' : 'error');
  guardarPartida();
  refrescarTodo();
}

// Avisos tras subir de nivel: oferta de habilidad pendiente y evolución lista.
function novedadesNimbu() {
  const b = partida.nimbu;
  const avisos = [];
  const oferta = ofertaHabilidad(b);
  if (oferta) avisos.push(`💡 ${b.nombre} quiere aprender ${oferta.def.nombre}: míralo en su ficha.`);
  const req = requisitosEvolucion(b.especie, b.nivel);
  if (req && req.nivelCumplido) {
    const puede = puedeEvolucionar(b, partida.inventario);
    if (puede.ok) avisos.push(`✨ ${b.nombre} puede evolucionar a ${req.especieDestino.nombre}: entra en su ficha.`);
    else if (puede.motivo === 'sin_pocion') {
      avisos.push(`✨ ${b.nombre} ya puede evolucionar: fabrica la poción en su ficha.`);
    }
  }
  return avisos;
}

function evolucionarNimbu() {
  const b = partida.nimbu;
  const especieVieja = obtenerEspecie(b.especie);
  const resultado = evolucionar(b, partida.inventario);
  if (!resultado.ok) {
    const textos = {
      nivel_insuficiente: `Necesita nivel ${resultado.nivelRequerido} para evolucionar.`,
      sin_pocion: 'Falta la poción de evolución: fabrícala en la ficha o en la mochila.',
      sin_evolucion: 'Esta criatura no tiene evolución definida.',
      evolucion_invalida: 'La evolución está mal configurada.',
    };
    mensaje(textos[resultado.motivo] || 'No se pudo evolucionar.', 'error');
    return;
  }
  const nueva = resultado.especie;
  // Si Nimbu conservaba el nombre por defecto de su especie, adopta el nuevo.
  if (especieVieja && b.nombre === especieVieja.nombre) b.nombre = nueva.nombre;
  const saludMax = atributosNimbu(partida).saludMax;
  b.salud = saludMax;
  const textoEvolucion = `✨ ¡${b.nombre} ha evolucionado a ${nueva.nombre}! Salud restaurada (${saludMax}).`;
  mensaje(textoEvolucion, 'exito');
  guardarPartida();
  nubeEvento('evolucion', { especie: b.especie, nivel: b.nivel });
  refrescarTodo();
  const videoEvolucion = resultado.evolucion && resultado.evolucion.video;
  mostrarVideoEvolucion(videoEvolucion, () => mensaje(textoEvolucion, 'exito'), `Evolución a ${nueva.nombre}`);
}

// Overlay a pantalla completa con el vídeo de evolución (con su sonido).
// Cada salto de la cadena tiene su vídeo: se pasa la ruta de la evolución
// realizada. Mientras suena se pausa la música de fondo y se reanuda al cerrar.
function mostrarVideoEvolucion(video, alCerrar, titulo) {
  if (musicaFondo) musicaFondo.pausar();
  reproducirEvolucionVideo({ video, titulo })
    .catch(() => {})
    .then(() => {
      if (musicaFondo) musicaFondo.reanudar();
      if (typeof alCerrar === 'function') alCerrar();
    });
}

function aprenderHabilidadUI(habilidadId, reemplazarId = null) {
  const b = partida.nimbu;
  const resultado = aprenderHabilidad(b, habilidadId, reemplazarId);
  if (!resultado.ok) {
    const textos = {
      completo: 'Ya tiene 5 habilidades: elige una para olvidar.',
      reemplazo_invalido: 'Esa habilidad no está entre las suyas.',
      ya_conocida: 'Ya conoce esa habilidad.',
      desconocida: 'Habilidad desconocida.',
    };
    mensaje(textos[resultado.motivo] || 'No se pudo aprender la habilidad.', 'error');
    return;
  }
  const nueva = obtenerHabilidad(habilidadId);
  const vieja = resultado.reemplazada ? obtenerHabilidad(resultado.reemplazada) : null;
  if (resultado.reemplazada) {
    mensaje(`💡 ${b.nombre} olvida ${vieja ? vieja.nombre : resultado.reemplazada} y aprende ${nueva.nombre}.`, 'exito');
  } else {
    mensaje(`💡 ¡${b.nombre} ha aprendido ${nueva.nombre}!`, 'exito');
  }
  guardarPartida();
  refrescarTodo();
}

function rechazarHabilidadUI(habilidadId) {
  const b = partida.nimbu;
  const resultado = rechazarHabilidad(b, habilidadId);
  if (!resultado.ok) {
    mensaje('No se pudo rechazar la habilidad.', 'error');
    return;
  }
  const h = obtenerHabilidad(habilidadId);
  mensaje(`Ahora no: ${b.nombre} no volverá a preguntar por ${h ? h.nombre : habilidadId}.`, 'info');
  guardarPartida();
  refrescarTodo();
}

// ---------- Copias de seguridad ----------

function exportar() {
  const texto = exportarPartida(partida);
  const blob = new Blob([texto], { type: 'application/json' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = `petxante_partida_${fechaLocalIso()}.json`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 2000);
  mensaje('Partida exportada como JSON.', 'exito');
}

function importar(texto) {
  const resultado = importarPartida(texto);
  if (!resultado.ok) {
    mensaje(`Importación rechazada: ${resultado.motivo}.`, 'error');
    return;
  }
  for (const clave of Object.keys(partida)) delete partida[clave];
  Object.assign(partida, resultado.partida);
  ensureDia();
  guardarPartida();
  refrescarTodo();
  mensaje('Partida importada correctamente.', 'exito');
}

function reiniciar() {
  borrarPartida(almacen);
  const nueva = crearPartidaInicial({ ubicacion: partida.jugador.ubicacion });
  for (const clave of Object.keys(partida)) delete partida[clave];
  Object.assign(partida, nueva);
  ensureDia();
  guardarPartida();
  refrescarTodo();
  mensaje('Partida reiniciada desde cero.', 'exito');
}

// ---------- Combate ----------

function tipoEventoDeOrden(decision) {
  if (!decision) return null;
  if (decision.tipo === 'guardia') return 'orden_guardia';
  if (decision.tipo === 'huir') return 'orden_huir';
  if (decision.tipo === 'objeto') {
    const def = obtenerObjeto(decision.objetoId);
    if (def && def.efectos) {
      if (def.efectos.restauraEnergia) return 'orden_energia';
      return 'orden_cura';
    }
    return 'orden_cura';
  }
  if (decision.tipo === 'habilidad') {
    const h = obtenerHabilidad(decision.habilidadId);
    if (!h) return 'orden_ataque';
    if (h.tipo === 'soporte') return 'orden_velo';
    if (h.tipo === 'estado') return 'orden_control';
    return 'orden_ataque';
  }
  return null;
}

function iniciarCombate(encuentro) {
  if (combateActual) {
    mensaje('Ya hay un combate en curso.', 'error');
    return;
  }
  if (!encuentro || !comprobarCerca(encuentro, encuentro.nombre || 'esa criatura')) return;
  const especieEnemiga = obtenerEspecie(encuentro.especieId);
  if (!especieEnemiga) {
    mensaje('Esa criatura ya no está disponible.', 'error');
    return;
  }
  const b = partida.nimbu;
  const bono = bonoPorHora(b.ritmo, new Date());
  const combate = crearCombate({
    aliado: {
      especie: b.especie,
      nombre: b.nombre,
      nivel: b.nivel,
      puntosAsignados: { ...(b.puntosAsignados || {}) },
      obediencia: b.obediencia,
      habilidades: [...b.habilidades],
      esJugador: true,
      multiplicadorRitmo: bono.multiplicador,
    },
    enemigo: {
      especie: encuentro.especieId,
      nivel: encuentro.nivel,
      nombre: especieEnemiga.nombre,
    },
  });
  combate.aliado.salud = clamp(partida.nimbu.salud, 1, combate.aliado.saludMax);
  combateActual = { combate, encuentro };
  combateControl = abrirCombate($('combate-modal'), combate, {
    inventario: partida.inventario,
    escenario: escenarioDeEncuentro(encuentro, especieEnemiga),
    alAccion: turnoJugador,
    alCerrar: cerrarCombate,
    alError: (error) => mensaje(`Error en el combate: ${error.message}`, 'error'),
  });
  if (musicaFondo) musicaFondo.ponerModo('combate');
}

async function turnoJugador(decision) {
  if (!combateActual || !combateControl) return;
  const { combate } = combateActual;
  const memoria = partida.nimbu.memoria;

  if (decision.tipo === 'habilidad' && decision.habilidadId && decision.habilidadId === combate.ultimaOrden) {
    registrarEvento(memoria, 'orden_repetida');
  }
  const evento = tipoEventoDeOrden(decision);
  if (evento) registrarEvento(memoria, evento);

  ejecutarTurno(combate, decision, Math.random);

  // El consumible solo se gasta si Nimbu llegó a usarlo (obediencia mediante).
  if (decision.tipo === 'objeto' && combate.ultimaAccionAliado === decision) {
    quitarObjeto(partida.inventario, decision.objetoId, 1);
  }

  const control = combateControl;
  await control.render();
  if (!combateActual || combateActual.combate !== combate || combateControl !== control) return;
  if (combate.terminado) finalizarCombate();
}

function finalizarCombate() {
  const { combate, encuentro } = combateActual;
  const lineas = [];
  const inv = partida.inventario;
  let infoSubidaCombate = null;

  if (combate.resultado === 'victoria') {
    const esJefe = encuentro.esJefe === true || encuentro.tipo === 'jefe';
    const xp = xpPorEnemigo(encuentro.nivel, { esJefe });
    const oro = oroPorEnemigo(encuentro.nivel, { esJefe });
    const nivelAntes = partida.nimbu.nivel;
    const progreso = otorgarXp(partida.nimbu, xp);
    partida.nimbu.nivel = progreso.nivel;
    partida.nimbu.xp = progreso.xp;
    partida.nimbu.puntosLibres = progreso.puntosLibres;
    agregarOro(inv, oro);
    lineas.push(`+${xp} XP · +${oro} oro`);
    if (progreso.nivelesGanados > 0) {
      lineas.push(
        `¡Nimbu sube a nivel ${progreso.nivel}! (+${progreso.puntosLibresGanados} puntos libres)`
      );
      for (const aviso of novedadesNimbu()) lineas.push(aviso);
      nubeEvento('subida_nivel', { nivel: progreso.nivel });
      if (progreso.puntosLibres > 0) {
        infoSubidaCombate = {
          nivelAntes,
          nivelDespues: progreso.nivel,
          nivelesGanados: progreso.nivelesGanados,
          mejoras: progreso.mejoras,
        };
      }
    }
    const drops = aplicarDrops(inv, encuentro.especieId, Math.random);
    for (const id of drops) {
      const def = obtenerObjeto(id);
      lineas.push(`Objeto obtenido: ${def ? def.nombre : id}`);
    }
    if (esJefe) {
      const previa = partida.jefesDerrotados[encuentro.especieId];
      const primera = !previa;
      const recompensa = recompensaJefe(inv, encuentro.especieId, primera);
      if (recompensa.ok) {
        for (const id of recompensa.objetos) {
          const def = obtenerObjeto(id);
          lineas.push(`Botín del jefe: ${def ? def.nombre : id}`);
        }
        lineas.push(primera ? `¡Primera victoria contra ${encuentro.nombre}! +${recompensa.oro} oro.` : `Victoria contra ${encuentro.nombre}: +${recompensa.oro} oro.`);
      }
      partida.jefesDerrotados[encuentro.especieId] = {
        primera: previa ? previa.primera : ahoraIso(),
        victorias: (previa ? previa.victorias : 0) + 1,
      };
    }
    registrarEvento(partida.nimbu.memoria, 'combate_ganado');
    partida.nimbu.salud = Math.max(1, combate.aliado.salud);
    if (!esJefe) marcarEncuentro(partida.mundo, encuentro.id, 'derrotado', true);
    nubeEvento('combate_ganado', { enemigo: encuentro.especieId, nivel: encuentro.nivel, jefe: esJefe, xp, oro });
    if (esJefe) {
      nubeEvento('jefe_derrotado', {
        jefe: encuentro.especieId,
        victorias: partida.jefesDerrotados[encuentro.especieId].victorias,
      });
    }
  } else if (combate.resultado === 'derrota') {
    partida.nimbu.salud = 1;
    registrarEvento(partida.nimbu.memoria, 'combate_perdido');
    nubeEvento('combate_perdido', { enemigo: encuentro.especieId, nivel: encuentro.nivel });
    lineas.push('Nimbu se retira maltrecho: se queda con 1 de salud.');
    lineas.push('Sin recompensas. Descansa o usa una baya vital.');
  } else if (combate.resultado === 'huida') {
    registrarEvento(partida.nimbu.memoria, 'combate_huido');
    lineas.push('No hay recompensas al huir.');
  } else {
    lineas.push('El combate se agotó sin resolución.');
  }

  // Aprendizaje de Nimbu tras el combate.
  const aprendizaje = aplicarAprendizaje(partida.nimbu.obediencia, partida.nimbu.memoria);
  partida.nimbu.obediencia = aprendizaje.obediencia;
  const cambios = Object.entries(aprendizaje.cambios || {});
  if (cambios.length) {
    lineas.push(`Obediencia: ${cambios.map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k}`).join(', ')}`);
  }
  lineas.push(`Personalidad: ${aprendizaje.personalidad} · Afinidad ${aprendizaje.afinidad}/100`);

  combateControl.mostrarResultado({ lineas });
  guardarPartida();
  if (infoSubidaCombate) abrirSubidaNivel(infoSubidaCombate);
}

function cerrarCombate() {
  if (musicaFondo) musicaFondo.ponerModo('normal');
  if (combateControl) combateControl.cerrar();
  combateControl = null;
  combateActual = null;
  guardarPartida();
  refrescarTodo();
}

// ---------- Tienda y centro médico ----------

function comprar(id) {
  const tienda = servicioMasCercano('tienda');
  if (!comprobarCerca(tienda, tienda ? tienda.nombre : 'la tienda')) return false;
  const inv = partida.inventario;
  const oroAntes = inv.oro;
  const resultado = comprarObjeto(inv, id, 1);
  const ok =
    resultado === true ||
    (resultado && typeof resultado === 'object' && resultado.ok === true) ||
    inv.oro < oroAntes;
  if (ok) {
    const def = obtenerObjeto(id);
    mensaje(`🛒 Compraste ${def ? def.nombre : id}.`, 'exito');
    guardarPartida();
    refrescarTodo();
    return true;
  }
  const motivo = resultado && typeof resultado === 'object' ? resultado.motivo : resultado;
  if (motivo === 'sin_oro') mensaje('No tienes oro suficiente para esa compra.', 'error');
  else mensaje('No se pudo completar la compra.', 'error');
  return false;
}

function curar() {
  const medico = servicioMasCercano('medico');
  if (!comprobarCerca(medico, medico ? medico.nombre : 'el centro médico')) return false;
  const b = partida.nimbu;
  const max = atributosNimbu(partida).saludMax;
  if (b.salud >= max) {
    mensaje('Nimbu ya está al máximo de salud.', 'info');
    return false;
  }
  const inv = partida.inventario;
  if (inv.oro < PRECIO_CURACION) {
    mensaje(`Necesitas ${PRECIO_CURACION} de oro para curar a Nimbu.`, 'error');
    return false;
  }
  quitarOro(inv, PRECIO_CURACION);
  b.salud = max;
  mensaje(`🏥 ¡Nimbu recupera toda su salud! (-${PRECIO_CURACION} oro)`, 'exito');
  guardarPartida();
  refrescarTodo();
  return true;
}

// ---------- Administración (solo pruebas) ----------

function adminAplicar(resultado) {
  if (!resultado) return;
  if (resultado.mensaje) mensaje(resultado.mensaje, resultado.ok ? 'exito' : 'info');
  if (resultado.ok) {
    guardarPartida();
    refrescarTodo();
  }
}

const admin = {
  subirNivel: (n) => adminAplicar(adminMotor.subirNivel(partida, n)),
  ponerNivel: (n) => adminAplicar(adminMotor.ponerNivel(partida, n)),
  evolucionarYa: () => {
    const resultado = adminMotor.evolucionarYa(partida);
    adminAplicar(resultado);
    if (resultado && resultado.ok) {
      const videoEvolucion = resultado.evolucion && resultado.evolucion.video;
      const nombre = resultado.especie ? resultado.especie.nombre : partida.nimbu.nombre;
      mostrarVideoEvolucion(videoEvolucion, () => mensaje(resultado.mensaje, 'exito'), `Evolución a ${nombre}`);
    }
  },
  resetearNimbu: () => adminAplicar(adminMotor.resetearNimbu(partida)),
  curar: () => adminAplicar(adminMotor.curarNimbu(partida)),
  dejarAlBorde: () => adminAplicar(adminMotor.dejarAlBorde(partida)),
  darPuntosLibres: (n) => adminAplicar(adminMotor.darPuntosLibres(partida, n)),
  darOro: (n) => adminAplicar(adminMotor.darOro(partida, n)),
  darCatalogo: (tipo, n) => adminAplicar(adminMotor.darCatalogo(partida, tipo, n)),
  darObjeto: (id, n) => adminAplicar(adminMotor.darObjeto(partida, id, n)),
};

// ---------- Contexto compartido por las vistas ----------

const ctx = {
  admin,
  partida,
  mensaje,
  guardar: guardarPartida,
  refrescar: refrescarTodo,
  iniciarCombate,
  descansar,
  establecerNido,
  registrarDespertar: registrarDespertarUI,
  registrarDescanso: registrarDescansoUI,
  usarConsumible,
  abrirSubidaNivel,
  asignarPuntoLibre,
  confirmarSubidaNivel,
  craftear: craftearReceta,
  evolucionar: evolucionarNimbu,
  aprenderHabilidad: aprenderHabilidadUI,
  rechazarHabilidad: rechazarHabilidadUI,
  comprar,
  curar,
  fijarUbicacionGps,
  regenerarZona: () => regenerarZona(false),
  spawnearPrueba: spawnearCriaturasPrueba,
  limpiarPrueba: limpiarCriaturasPrueba,
  exportar,
  importar,
  reiniciar,
  resumenAlmacen: () => resumenAlmacen(almacen),
  nube: {
    estado: estadoNube,
    entrar: nubeEntrar,
    registrar: nubeRegistrar,
    salir: nubeSalir,
    sincronizar: () => subirPartidaNube(true),
    descargar: () => descargarDeNube(),
    cargarRanking,
  },
};

// ---------- Vistas y navegación ----------

function activarPanel(nombre) {
  for (const panel of document.querySelectorAll('.panel')) {
    panel.classList.toggle('activa', panel.id === `panel-${nombre}`);
  }
  for (const boton of document.querySelectorAll('#navegacion button')) {
    boton.classList.toggle('activa', boton.dataset.panel === nombre);
  }
  if (nombre === 'mapa' && vistaMapa) vistaMapa.estadoMapa.mapa.invalidateSize();
  if (nombre === 'ajustes') cargarRanking();
}

function refrescarTodo() {
  actualizarCabecera();
  ensureDia();
  renderFicha(ctx, $('panel-ficha'));
  renderInventario(ctx, $('panel-inventario'));
  renderAjustes(ctx, $('panel-ajustes'));
  renderAdmin(ctx, $('panel-admin'));
  if (vistaMapa) vistaMapa.renderTodo();
}

// ---------- Arranque ----------

// Monta mapa, navegación y vistas la primera vez; en accesos posteriores solo
// refresca la interfaz y el tamaño del mapa (el login es una capa encima).
function arrancarAplicacion() {
  document.body.classList.remove('sin-sesion');
  if (!appIniciada) {
    appIniciada = true;
    vistaMapa = iniciarVistaMapa(ctx, {
      contenedorMapa: $('mapa'),
      botonGps: $('boton-gps'),
      botonZona: $('boton-zona'),
      gpsEstado: $('gps-estado'),
      ficha: $('mapa-ficha'),
      lista: $('lista-encuentros'),
    });
    for (const boton of document.querySelectorAll('#navegacion button')) {
      boton.addEventListener('click', () => activarPanel(boton.dataset.panel));
    }
    if (globalThis.isSecureContext === false && location.hostname !== 'localhost') {
      mensaje('El GPS requiere HTTPS o localhost. Sirve el juego con servidor.py.', 'error');
    }
    activarPanel('mapa');
  } else if (vistaMapa) {
    vistaMapa.estadoMapa.mapa.invalidateSize();
  }
  refrescarTodo();
  guardarPartida();
}

function init() {
  musicaFondo = iniciarMusicaFondo();
  const botonSalirCabecera = $('cabecera-salir');
  if (botonSalirCabecera) { botonSalirCabecera.addEventListener('click', async () => { if (botonSalirCabecera.disabled) return; botonSalirCabecera.disabled = true; try { await nubeSalir(); } finally { botonSalirCabecera.disabled = false; } }); }
  $('cabecera-version').textContent = `v${VERSION}`;
  const habiaSesion = Boolean(nube.usuario());
  restaurarSesionNube()
    .then((restaurada) => {
      const carga = $('pantalla-carga');
      if (carga) carga.classList.add('oculto');
      if (restaurada) {
        arrancarAplicacion();
      } else {
        mostrarLogin(
          habiaSesion ? { mensaje: 'Tu sesión ha caducado. Vuelve a entrar para continuar.' } : {},
        );
      }
    })
    .catch(() => {
      const carga = $('pantalla-carga');
      if (carga) carga.classList.add('oculto');
      mostrarLogin();
    });
}

init();
