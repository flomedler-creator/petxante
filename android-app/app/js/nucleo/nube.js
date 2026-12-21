// PETXANTE — cliente de la nube local (Supabase Auth + PostgREST).
// Sin dependencias externas: usa fetch. La sesión se guarda en el almacén
// inyectado (localStorage en el navegador; memoria en Node/pruebas) bajo la
// clave CLAVE_SESION_NUBE, de modo que el jugador sigue con la sesión abierta
// al recargar.
//
// Cuentas: nombre de usuario + contraseña, sin correo ni verificación. Supabase
// Auth exige un email, así que se sintetiza <usuario>@petxante.local (nunca se
// muestra) y el nombre de usuario viaja en user_metadata para el ranking.
//
// Operaciones:
//   registrar(usuario, password)       crear cuenta (Auth) e iniciar sesión
//   iniciarSesion(usuario, password)   entrar con usuario (o correo) y contraseña
//   cerrarSesion()
//   usuario()                          { id, email, nombreUsuario } o null
//   guardarPartida(partida)            RPC guardar_partida (snapshot + tablas)
//   cargarPartida()                    RPC cargar_partida -> partida | null
//   registrarEvento(tipo, det)         RPC registrar_evento (historial)
//   ranking()                          vista pública ranking_jugadores
//
// La partida local (localStorage) sigue siendo la caché/offline; esta capa es
// la fuente de verdad cuando hay sesión iniciada.

export const CLAVE_SESION_NUBE = 'petxante_sesion_v1';
export const DOMINIO_USUARIO = 'petxante.local';
export const USUARIO_MIN = 3;
export const USUARIO_MAX = 20;
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 72;

// Normaliza el nombre de usuario que escribe la persona: quita espacios y una
// posible @ inicial y pasa a minúsculas (los usuarios no distinguen mayúsculas).
export function normalizarUsuario(valor) {
  return String(valor == null ? '' : valor)
    .trim()
    .replace(/^@+/, '')
    .toLowerCase();
}

// Valida el formato del nombre de usuario y devuelve { ok, usuario, motivo }.
export function validarUsuario(valor) {
  const usuario = normalizarUsuario(valor);
  if (!usuario) return { ok: false, usuario, motivo: 'Escribe un nombre de usuario.' };
  if (usuario.length < USUARIO_MIN || usuario.length > USUARIO_MAX) {
    return {
      ok: false,
      usuario,
      motivo: `El usuario debe tener entre ${USUARIO_MIN} y ${USUARIO_MAX} caracteres.`,
    };
  }
  if (!/^[a-z0-9_]+$/.test(usuario)) {
    return { ok: false, usuario, motivo: 'Usa solo letras sin tildes, números y guion bajo.' };
  }
  return { ok: true, usuario, motivo: null };
}

// Valida la contraseña (mínimo local de Supabase Auth y máximo de bcrypt).
export function validarPassword(valor) {
  const clave = String(valor == null ? '' : valor);
  if (clave.length < PASSWORD_MIN) {
    return { ok: false, motivo: `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.` };
  }
  if (clave.length > PASSWORD_MAX) {
    return { ok: false, motivo: `La contraseña no puede superar los ${PASSWORD_MAX} caracteres.` };
  }
  return { ok: true, motivo: null };
}

// Correo interno y determinista para Supabase Auth (no se muestra ni se usa).
export function correoDeUsuario(usuario) {
  return `${normalizarUsuario(usuario)}@${DOMINIO_USUARIO}`;
}

// Nombre visible de una sesión: el usuario de la cuenta o el prefijo del correo.
export function nombreVisibleUsuario(usuario) {
  if (!usuario) return '';
  if (usuario.nombreUsuario) return String(usuario.nombreUsuario);
  if (usuario.email) {
    const correo = String(usuario.email);
    const arroba = correo.indexOf('@');
    return arroba > 0 ? correo.slice(0, arroba) : correo;
  }
  return '';
}

const MARGEN_REFRESCO_MS = 60 * 1000;

// Almacén en memoria para Node/pruebas (misma interfaz que localStorage).
export function almacenMemoria() {
  const datos = new Map();
  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => {
      datos.set(clave, String(valor));
    },
    removeItem: (clave) => {
      datos.delete(clave);
    },
  };
}

// Traduce errores de Auth/PostgREST/red a mensajes en español para la interfaz.
export function formatearErrorNube(error) {
  const texto = String((error && error.message) || error || '');
  const codigo = String((error && error.codigo) || '');
  const estado = Number(error && error.estado) || 0;

  if (codigo === 'invalid_credentials' || /invalid login credentials/i.test(texto)) {
    return 'Usuario o contraseña incorrectos.';
  }
  if (
    codigo === 'user_already_exists' ||
    codigo === 'email_exists' ||
    /already registered|already been registered/i.test(texto)
  ) {
    return 'Ese nombre de usuario ya está en uso. Elige otro o inicia sesión.';
  }
  if (codigo === 'email_not_confirmed' || /email not confirmed/i.test(texto)) {
    return 'La cuenta aún no está activada.';
  }
  if (codigo === 'weak_password' || (/password/i.test(texto) && /(6|short|weak)/i.test(texto))) {
    return 'La contraseña es demasiado corta: usa al menos 6 caracteres.';
  }
  if (codigo === 'email_address_invalid' || /invalid format|unable to validate email/i.test(texto)) {
    return 'El nombre de usuario no es válido.';
  }
  if (codigo === 'signup_disabled' || /signups not allowed/i.test(texto)) {
    return 'El registro está desactivado en este Supabase.';
  }
  if (codigo === 'user_banned' || /banned/i.test(texto)) {
    return 'Esta cuenta está bloqueada.';
  }
  if (codigo === 'rate_limit' || estado === 429) {
    return 'Demasiados intentos seguidos. Espera un momento.';
  }
  if (/autenticacion_requerida/i.test(texto) || texto === 'sin_sesion') {
    return 'Inicia sesión para usar la nube.';
  }
  if (texto === 'sesion_caducada' || estado === 401) {
    return 'La sesión ha caducado: vuelve a iniciar sesión.';
  }
  if (/partida_no_guardada/i.test(texto)) {
    return 'Primero guarda la partida en la nube.';
  }
  if (/partida_invalida/i.test(texto)) {
    return 'La partida enviada no es válida.';
  }
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(texto) || error instanceof TypeError) {
    return 'No se puede conectar con Supabase local. ¿Está arrancado el stack (supabase start)?';
  }
  if (/duplicate key|unique constraint/i.test(texto)) {
    return 'Conflicto al guardar datos duplicados.';
  }
  return texto || 'Error desconocido de la nube.';
}

export function crearNube(opciones = {}) {
  const url = String(opciones.url || '').replace(/\/+$/, '');
  const anonKey = String(opciones.anonKey || '');
  const fetchImpl =
    opciones.fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
  const almacen = opciones.almacen || almacenMemoria();
  const ahoraMs = opciones.ahora || (() => Date.now());
  const configurada = Boolean(url && anonKey && fetchImpl);

  // ---------- Sesión ----------

  function leerSesion() {
    try {
      const texto = almacen.getItem(CLAVE_SESION_NUBE);
      if (!texto) return null;
      const sesion = JSON.parse(texto);
      if (!sesion || typeof sesion.access_token !== 'string') return null;
      if (!sesion.usuario || typeof sesion.usuario.id !== 'string') return null;
      return sesion;
    } catch {
      return null;
    }
  }

  function guardarSesion(sesion) {
    try {
      almacen.setItem(CLAVE_SESION_NUBE, JSON.stringify(sesion));
      return true;
    } catch {
      return false;
    }
  }

  function borrarSesion() {
    try {
      almacen.removeItem(CLAVE_SESION_NUBE);
    } catch {
      /* ignore */
    }
  }

  function sesionDesdeToken(datos) {
    if (!datos || typeof datos.access_token !== 'string') return null;
    const usuario = datos.user || datos.usuario || null;
    if (!usuario || typeof usuario.id !== 'string') return null;
    const meta =
      usuario.user_metadata && typeof usuario.user_metadata === 'object' ? usuario.user_metadata : {};
    const correo = usuario.email || null;
    const nombreUsuario =
      normalizarUsuario(meta.nombre_usuario || meta.username || '') ||
      (correo ? String(correo).split('@')[0] : '');
    return {
      access_token: datos.access_token,
      refresh_token: typeof datos.refresh_token === 'string' ? datos.refresh_token : null,
      expira_en: ahoraMs() + (Number(datos.expires_in) || 3600) * 1000,
      usuario: { id: usuario.id, email: correo, nombreUsuario: nombreUsuario || null },
    };
  }

  // ---------- HTTP ----------

  async function pedir(ruta, opcionesPedido = {}) {
    if (!configurada) throw new Error('nube_no_configurada');
    const { metodo = 'GET', cuerpo, token, cabeceras = {}, auth = true } = opcionesPedido;
    const headers = { apikey: anonKey, Accept: 'application/json', ...cabeceras };
    if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
    if (auth) headers.Authorization = `Bearer ${token || anonKey}`;

    const respuesta = await fetchImpl(`${url}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });

    const texto = await respuesta.text();
    let datos = null;
    if (texto) {
      try {
        datos = JSON.parse(texto);
      } catch {
        datos = texto;
      }
    }

    if (!respuesta.ok) {
      const mensaje =
        (datos && (datos.msg || datos.message || datos.error_description || datos.error)) ||
        `http_${respuesta.status}`;
      const error = new Error(String(mensaje));
      error.estado = respuesta.status;
      error.codigo = (datos && (datos.error_code || datos.code)) || null;
      throw error;
    }
    return datos;
  }

  async function refrescarSesion(sesion) {
    if (!sesion || !sesion.refresh_token) throw new Error('sesion_caducada');
    let datos;
    try {
      datos = await pedir('/auth/v1/token?grant_type=refresh_token', {
        metodo: 'POST',
        cuerpo: { refresh_token: sesion.refresh_token },
        auth: false,
      });
    } catch (error) {
      borrarSesion();
      throw new Error('sesion_caducada');
    }
    const nueva = sesionDesdeToken(datos);
    if (!nueva) {
      borrarSesion();
      throw new Error('sesion_caducada');
    }
    guardarSesion(nueva);
    return nueva;
  }

  async function sesionValida() {
    let sesion = leerSesion();
    if (!sesion) throw new Error('sin_sesion');
    if (sesion.expira_en - MARGEN_REFRESCO_MS <= ahoraMs()) {
      sesion = await refrescarSesion(sesion);
    }
    return sesion;
  }

  // Petición autenticada con reintento único si el token acaba de caducar.
  async function pedirConSesion(ruta, opcionesPedido = {}) {
    let sesion = await sesionValida();
    try {
      return await pedir(ruta, { ...opcionesPedido, token: sesion.access_token });
    } catch (error) {
      if (error && error.estado === 401) {
        sesion = await refrescarSesion(sesion);
        return await pedir(ruta, { ...opcionesPedido, token: sesion.access_token });
      }
      throw error;
    }
  }

  // ---------- Auth ----------

  // Entra con nombre de usuario (se deriva el correo interno) o, por
  // compatibilidad, con un correo completo.
  async function iniciarSesion(usuarioEntrada, password) {
    const entrada = String(usuarioEntrada || '').trim();
    const clave = String(password || '');
    const soloUsuario = !entrada.includes('@');
    if (soloUsuario) {
      const revision = validarUsuario(entrada);
      if (!revision.ok) {
        const error = new Error('invalid_credentials');
        error.codigo = 'invalid_credentials';
        throw error;
      }
    }
    const correo = soloUsuario ? correoDeUsuario(entrada) : entrada.toLowerCase();
    const datos = await pedir('/auth/v1/token?grant_type=password', {
      metodo: 'POST',
      cuerpo: { email: correo, password: clave },
      auth: false,
    });
    const sesion = sesionDesdeToken(datos);
    if (!sesion) throw new Error('respuesta_de_sesion_invalida');
    guardarSesion(sesion);
    return { usuario: { ...sesion.usuario } };
  }

  // Crea una cuenta con nombre de usuario y contraseña, sin correo ni
  // verificación. El correo <usuario>@petxante.local es interno.
  async function registrar(usuarioEntrada, password) {
    const revision = validarUsuario(usuarioEntrada);
    if (!revision.ok) {
      const error = new Error(revision.motivo);
      error.codigo = 'usuario_invalido';
      throw error;
    }
    const claveRevision = validarPassword(password);
    if (!claveRevision.ok) {
      const error = new Error(claveRevision.motivo);
      error.codigo = 'password_invalida';
      throw error;
    }
    const usuario = revision.usuario;
    const clave = String(password);
    const correo = correoDeUsuario(usuario);
    const datos = await pedir('/auth/v1/signup', {
      metodo: 'POST',
      cuerpo: { email: correo, password: clave, data: { nombre_usuario: usuario } },
      auth: false,
    });
    // Si el usuario ya existe, GoTrue puede responder con un usuario sin
    // identidades para no revelar cuentas: se trata como nombre ocupado.
    if (datos && datos.user && Array.isArray(datos.user.identities) && datos.user.identities.length === 0) {
      const error = new Error('user_already_exists');
      error.codigo = 'user_already_exists';
      throw error;
    }
    // Con confirmación de correo desactivada (config local), el registro ya
    // devuelve sesión. Si el servidor pidiera confirmación, se intenta entrar.
    let sesion = sesionDesdeToken(datos);
    if (!sesion) {
      return iniciarSesion(usuario, clave);
    }
    guardarSesion(sesion);
    return { usuario: { ...sesion.usuario } };
  }

  async function cerrarSesion() {
    const sesion = leerSesion();
    if (sesion && sesion.access_token) {
      try {
        await pedir('/auth/v1/logout', { metodo: 'POST', token: sesion.access_token });
      } catch {
        /* aunque el servidor falle, la sesión local se cierra */
      }
    }
    borrarSesion();
    return true;
  }

  function usuario() {
    const sesion = leerSesion();
    return sesion ? { ...sesion.usuario } : null;
  }

  function sesion() {
    const sesionLeida = leerSesion();
    return sesionLeida ? { ...sesionLeida, usuario: { ...sesionLeida.usuario } } : null;
  }

  // ---------- Datos ----------

  async function rpc(nombre, argumentos = {}) {
    return pedirConSesion(`/rest/v1/rpc/${nombre}`, { metodo: 'POST', cuerpo: argumentos });
  }

  async function guardarPartida(partida) {
    return rpc('guardar_partida', { p_datos: partida });
  }

  async function cargarPartida() {
    const datos = await rpc('cargar_partida', {});
    return datos && typeof datos === 'object' ? datos : null;
  }

  async function registrarEvento(tipo, detalle = {}) {
    return rpc('registrar_evento', { p_tipo: String(tipo || 'evento'), p_detalle: detalle || {} });
  }

  async function ranking(limite = 50) {
    const tope = Math.max(1, Math.min(100, Math.floor(Number(limite) || 50)));
    const filas = await pedirConSesion(
      `/rest/v1/ranking_jugadores?select=*&order=nivel.desc,xp.desc&limit=${tope}`,
      { metodo: 'GET' },
    );
    return Array.isArray(filas) ? filas : [];
  }

  return {
    configurada,
    url,
    iniciarSesion,
    registrar,
    cerrarSesion,
    usuario,
    sesion,
    guardarPartida,
    cargarPartida,
    registrarEvento,
    ranking,
  };
}
