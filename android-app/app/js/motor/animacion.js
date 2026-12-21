// PETXANTE — animación por fotogramas (motor puro, sin DOM).
// Interpreta los manifiestos de sprites (frames recortados con offset, tamaño
// y duración) y calcula qué fotograma toca en cada momento, qué animación
// continúa al terminar y cómo colocar cada frame sobre el lienzo de 512×512
// sin que la figura tiemble. No toca el DOM ni carga archivos: lo usan tanto
// el reproductor del navegador como las pruebas de Node.

export const LIENZO_ANIMACION = Object.freeze([512, 512]);

// Recortes (en píxeles del lienzo de 512×512) que usan las distintas vistas.
// Todos respetan el pivote del manifiesto: los frames se colocan por su offset
// sobre el lienzo completo y la ventana solo decide qué trozo se ve.
export const VISTAS_ANIMACION = Object.freeze({
  completo: Object.freeze({ x: 0, y: 0, w: 512, h: 512 }),
  // Ficha: retrato de compañero (cubre companion/happy de Nimbu y su evolución).
  ficha: Object.freeze({ x: 68, y: 42, w: 378, h: 420 }),
  // Pin del mapa: cuadrado que encaja en la burbuja de 42 px (interior 36 px).
  pin: Object.freeze({ x: 44, y: 36, w: 424, h: 424 }),
  // Arena de combate: cubre todas las poses de battle/back y battle/front.
  combateAliado: Object.freeze({ x: 46, y: 35, w: 420, h: 429 }),
  combateEnemigo: Object.freeze({ x: 33, y: 35, w: 446, h: 427 }),
});

// Devuelve la definición de una animación o null si no existe / está vacía.
export function obtenerAnimacion(manifiesto, nombre) {
  if (!manifiesto || typeof manifiesto !== 'object' || !manifiesto.animations) return null;
  if (typeof nombre !== 'string') return null;
  const anim = manifiesto.animations[nombre];
  if (!anim || !Array.isArray(anim.frames) || anim.frames.length === 0) return null;
  return anim;
}

// Duración total de una animación en milisegundos.
export function duracionAnimacion(anim) {
  if (!anim || !Array.isArray(anim.frames)) return 0;
  return anim.frames.reduce((total, frame) => total + Math.max(0, Number(frame && frame.duration_ms) || 0), 0);
}

// Fotograma que corresponde a un tiempo (ms). En animaciones en bucle el tiempo
// se envuelve; en las de una sola vez se queda en el último frame y marca
// `terminada: true`.
// Devuelve { indice, frame, inicioMs, finMs, tiempoLocal, terminada } o null.
export function cuadroEnTiempo(anim, tiempoMs) {
  if (!anim || !Array.isArray(anim.frames) || anim.frames.length === 0) return null;
  const duracion = duracionAnimacion(anim);
  const tiempo = Math.max(0, Number(tiempoMs) || 0);
  if (duracion <= 0) {
    return { indice: 0, frame: anim.frames[0], inicioMs: 0, finMs: 0, tiempoLocal: 0, terminada: !anim.loop };
  }
  if (!anim.loop && tiempo >= duracion) {
    const indice = anim.frames.length - 1;
    const durUltimo = Math.max(0, Number(anim.frames[indice].duration_ms) || 0);
    return {
      indice,
      frame: anim.frames[indice],
      inicioMs: Math.max(0, duracion - durUltimo),
      finMs: duracion,
      tiempoLocal: duracion,
      terminada: true,
    };
  }
  const local = anim.loop ? tiempo % duracion : tiempo;
  let acumulado = 0;
  for (let i = 0; i < anim.frames.length; i += 1) {
    const dur = Math.max(0, Number(anim.frames[i].duration_ms) || 0);
    const esUltimo = i === anim.frames.length - 1;
    if (local < acumulado + dur || esUltimo) {
      return {
        indice: i,
        frame: anim.frames[i],
        inicioMs: acumulado,
        finMs: acumulado + dur,
        tiempoLocal: local,
        terminada: false,
      };
    }
    acumulado += dur;
  }
  return null;
}

// Animación que sigue cuando termina `nombre`: en un bucle vuelve a sí misma;
// en una animación de una sola vez usa `next` si existe en el manifiesto;
// si no hay siguiente devuelve null (se mantiene el último fotograma).
export function animacionTrasTerminar(manifiesto, nombre) {
  const anim = obtenerAnimacion(manifiesto, nombre);
  if (!anim) return null;
  if (anim.loop) return nombre;
  if (typeof anim.next === 'string' && obtenerAnimacion(manifiesto, anim.next)) return anim.next;
  return null;
}

// Posición de un frame recortado dentro del lienzo, en porcentajes del lienzo.
// Se usa el offset del manifiesto (no se centra cada PNG por separado) para
// que el pivote quede siempre en el mismo punto y la animación no tiemble.
export function posicionCuadro(frame, lienzo = LIENZO_ANIMACION) {
  const [anchoLienzo, altoLienzo] = lienzo || LIENZO_ANIMACION;
  if (!frame || !Array.isArray(frame.offset) || !Array.isArray(frame.size)) return null;
  const [ox, oy] = frame.offset;
  const [w, h] = frame.size;
  if (![ox, oy, w, h].every((n) => Number.isFinite(Number(n)))) return null;
  return {
    leftPct: (Number(ox) / anchoLienzo) * 100,
    topPct: (Number(oy) / altoLienzo) * 100,
    widthPct: (Number(w) / anchoLienzo) * 100,
    heightPct: (Number(h) / altoLienzo) * 100,
  };
}

// Acepta una vista por nombre ('ficha', 'pin'...) o un objeto {x,y,w,h}.
// Si no es válida devuelve el lienzo completo.
export function normalizarVista(vista) {
  if (typeof vista === 'string' && VISTAS_ANIMACION[vista]) return VISTAS_ANIMACION[vista];
  if (vista && typeof vista === 'object') {
    const x = Number(vista.x);
    const y = Number(vista.y);
    const w = Number(vista.w);
    const h = Number(vista.h);
    if ([x, y, w, h].every(Number.isFinite) && w > 0 && h > 0) return { x, y, w, h };
  }
  return VISTAS_ANIMACION.completo;
}

// Geometría para mostrar solo la ventana `vista` del lienzo completo:
// - aspectRatio: proporción que debe tener el elemento visible.
// - lienzo: posición y tamaño (en %) del lienzo de 512×512 dentro de la ventana.
export function geometriaVista(vista, lienzo = LIENZO_ANIMACION) {
  const [anchoLienzo, altoLienzo] = lienzo || LIENZO_ANIMACION;
  const v = normalizarVista(vista);
  return {
    vista: v,
    aspectRatio: v.w / v.h,
    lienzo: {
      leftPct: (-v.x / v.w) * 100,
      topPct: (-v.y / v.h) * 100,
      widthPct: (anchoLienzo / v.w) * 100,
      heightPct: (altoLienzo / v.h) * 100,
    },
  };
}

// Ruta de un frame relativa al manifiesto. Ej.: manifiesto en
// assets/criaturas/nimbu_evo/manifest.json + sprites/... → assets/.../sprites/...
export function rutaFrame(manifiestoUrl, archivo) {
  const url = String(manifiestoUrl || '');
  const corte = url.lastIndexOf('/');
  const base = corte >= 0 ? url.slice(0, corte + 1) : '';
  const relativo = String(archivo || '').replace(/^\.?\//, '');
  return `${base}${relativo}`;
}

// Acciones de animación de combate por lado ('attack', 'guard', 'hurt',
// 'faint', 'victory') deducidas de las líneas nuevas del registro de combate.
// Devuelve { aliado, enemigo, mantener }: listas de acciones en orden (sin
// poses repetidas seguidas) y `mantener` = true cuando el combate ha
// terminado y la última pose (victoria/derrota) debe quedarse fija.
// Es motor puro: lo usa la vista de combate y lo cubren las pruebas de Node.
export function accionesCombateAnimacion(nuevas, opciones = {}) {
  const {
    nombreAliado = '',
    nombreEnemigo = '',
    terminado = false,
    resultado = null,
    aliadoVivo = true,
    enemigoVivo = true,
    nombresObjetos = [],
  } = opciones;

  if (terminado) {
    if (resultado === 'victoria') {
      return {
        aliado: aliadoVivo ? ['victory'] : ['faint'],
        enemigo: ['hurt', 'faint'],
        mantener: true,
      };
    }
    if (resultado === 'derrota') {
      return {
        aliado: ['hurt', 'faint'],
        enemigo: enemigoVivo ? ['victory'] : ['faint'],
        mantener: true,
      };
    }
    return { aliado: [], enemigo: [], mantener: false };
  }

  const aliado = [];
  const enemigo = [];
  const anotar = (lista, accion) => {
    if (lista[lista.length - 1] !== accion) lista.push(accion);
  };
  const objetos = (Array.isArray(nombresObjetos) ? nombresObjetos : []).filter(Boolean).map(String);
  const lados = [
    { nombre: nombreAliado, propio: aliado },
    { nombre: nombreEnemigo, propio: enemigo },
  ];
  const actorDe = (texto) =>
    lados.find((lado) => lado.nombre && (texto === lado.nombre || texto.startsWith(`${lado.nombre} `))) || null;

  for (const linea of Array.isArray(nuevas) ? nuevas : []) {
    const texto = String((linea && linea.texto) || '').trim();
    if (!texto) continue;

    // Daño de estado (veneno, quemadura): «X sufre N de daño por ...».
    if (texto.includes('sufre') && texto.includes(' de daño')) {
      const victima = actorDe(texto);
      if (victima) anotar(victima.propio, 'hurt');
      continue;
    }

    const actor = actorDe(texto);
    if (!actor) continue;

    if (texto.startsWith(`${actor.nombre} se protege`)) {
      anotar(actor.propio, 'guard');
      continue;
    }

    if (!texto.startsWith(`${actor.nombre} usa `)) continue;

    // Consumibles: curar/energía/antídoto no tienen pose de ataque.
    if (objetos.some((nombre) => texto.startsWith(`${actor.nombre} usa ${nombre}`))) continue;

    // Escudo de apoyo: «usa X (−N% de daño durante N turnos).»
    if (texto.includes('de daño durante')) {
      anotar(actor.propio, 'guard');
      continue;
    }

    anotar(actor.propio, 'attack');

    // Ataque que hace daño: «... inflige N de daño a <objetivo> (<salud>/<máx>).»
    if (nombreEnemigo && texto.includes(` de daño a ${nombreEnemigo} (`)) anotar(enemigo, 'hurt');
    else if (nombreAliado && texto.includes(` de daño a ${nombreAliado} (`)) anotar(aliado, 'hurt');
  }

  return { aliado, enemigo, mantener: false };
}

// Números flotantes de combate a partir de las líneas nuevas del registro.
// Usa `linea.efectos` cuando existe; si no, deduce los efectos del texto como
// respaldo (registros antiguos o líneas sin efectos estructurados).
// Agrupa por lado + tipo: daño/crítico/curación/energía se suman, el daño
// mitigado se acumula y la defensa se muestra una sola vez por lado.
// Devuelve [{ lado, tipo, texto, valor }] en orden de aparición.
export function numerosFlotantesCombate(nuevas, opciones = {}) {
  const { nombreAliado = '', nombreEnemigo = '' } = opciones;
  const nombres = [
    { nombre: String(nombreAliado || '').trim(), lado: 'aliado' },
    { nombre: String(nombreEnemigo || '').trim(), lado: 'enemigo' },
  ].filter((n) => n.nombre);

  const ladoDeNombre = (valor) => {
    const nombre = String(valor == null ? '' : valor).trim();
    if (!nombre) return null;
    const exacto = nombres.find((n) => n.nombre === nombre);
    if (exacto) return exacto.lado;
    const minusculas = nombre.toLocaleLowerCase('es');
    const aproximado = nombres.find((n) => n.nombre.toLocaleLowerCase('es') === minusculas);
    return aproximado ? aproximado.lado : null;
  };

  const sujetoDeTexto = (texto) =>
    nombres.find((n) => texto === n.nombre || texto.startsWith(`${n.nombre} `)) || null;

  const grupos = new Map();
  const orden = [];
  const obtener = (lado, tipo) => {
    const clave = `${lado}|${tipo}`;
    if (!grupos.has(clave)) {
      grupos.set(clave, { lado, tipo, valor: 0, defensa: null });
      orden.push(clave);
    }
    return grupos.get(clave);
  };
  const sumar = (lado, tipo, cantidad) => {
    const valor = Math.round(Number(cantidad) || 0);
    if (!lado || valor <= 0) return;
    obtener(lado, tipo).valor += valor;
  };
  const porcentaje = (valor) => {
    const n = Number(valor);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.round(n <= 1 ? n * 100 : n);
  };
  const anotarDefensa = (lado, datos) => {
    if (!lado) return;
    const reduccionPct = Math.min(100, porcentaje(datos && datos.reduccion));
    if (reduccionPct <= 0) return;
    const entrada = obtener(lado, 'defensa');
    if (entrada.defensa) return; // una sola vez por lado y turno
    entrada.defensa = {
      reduccionPct,
      turnos: Math.max(0, Math.floor(Number(datos && datos.turnos) || 0)),
      reflejaPct: Math.min(100, porcentaje(datos && datos.refleja)),
    };
    entrada.valor = reduccionPct;
  };

  const procesarEfecto = (efecto) => {
    if (!efecto || typeof efecto !== 'object') return;
    const lado = ladoDeNombre(efecto.objetivo);
    if (!lado) return;
    const tipo = efecto.tipo;
    if (tipo === 'danio') {
      const cantidad = Math.round(Number(efecto.cantidad) || 0);
      if (cantidad <= 0) return;
      if (efecto.critico) sumar(lado, 'critico', cantidad);
      else sumar(lado, 'danio', cantidad);
      const mitigado = Math.round(Number(efecto.mitigado) || 0);
      if (mitigado > 0) sumar(lado, 'mitigado', mitigado);
    } else if (tipo === 'curacion' || tipo === 'energia') {
      sumar(lado, tipo, efecto.cantidad);
    } else if (tipo === 'defensa') {
      anotarDefensa(lado, efecto);
    }
  };

  let criticoPendiente = false;
  const parsearTexto = (textoOriginal) => {
    const texto = String(textoOriginal || '').trim();
    if (!texto) return;

    if (texto.includes('¡Golpe crítico!')) {
      criticoPendiente = true;
      return;
    }

    // Ataque o reflejo: «... inflige N de daño a <nombre> (<salud>/<máx>).»
    const mDanio = texto.match(/inflige (\d+) de daño a (.+?) \(/);
    if (mDanio) {
      const lado = ladoDeNombre(mDanio[2]);
      if (lado) sumar(lado, criticoPendiente ? 'critico' : 'danio', Number(mDanio[1]));
      criticoPendiente = false;
      return;
    }

    // Daño periódico: «<nombre> sufre N de daño por <estado> ...»
    const mSufre = texto.match(/^(.+?) sufre (\d+) de daño por /);
    if (mSufre) {
      sumar(ladoDeNombre(mSufre[1]), 'danio', Number(mSufre[2]));
      return;
    }

    const sujeto = sujetoDeTexto(texto);

    // Guardia: «<nombre> se protege ...»
    if (sujeto && texto.startsWith(`${sujeto.nombre} se protege`)) {
      anotarDefensa(sujeto.lado, { reduccion: 0.5 });
      return;
    }

    if (sujeto && texto.startsWith(`${sujeto.nombre} usa `)) {
      // Escudo: «... usa X (−N% de daño durante N turnos...).»
      const mEscudo = texto.match(/\([−-](\d+)% de daño durante (\d+) turnos([^)]*)\)/);
      if (mEscudo) {
        const mRefleja = mEscudo[3].match(/refleja un (\d+)%/);
        anotarDefensa(sujeto.lado, {
          reduccion: Number(mEscudo[1]),
          turnos: Number(mEscudo[2]),
          refleja: mRefleja ? Number(mRefleja[1]) : 0,
        });
        return;
      }
      // Curación o energía de habilidad u objeto: «...: +N salud, +N energía.»
      const mSalud = texto.match(/: \+(\d+) salud/);
      if (mSalud) sumar(sujeto.lado, 'curacion', Number(mSalud[1]));
      const mEnergia = texto.match(/: \+(\d+) energía/);
      if (mEnergia) sumar(sujeto.lado, 'energia', Number(mEnergia[1]));
      if (mSalud || mEnergia) return;
    }

    // Drenaje de Ansia del Abismo: «<nombre> drena N de salud ...»
    const mDrena = texto.match(/^(.+?) drena (\d+) de salud\b/);
    if (mDrena) {
      sumar(ladoDeNombre(mDrena[1]), 'curacion', Number(mDrena[2]));
    }
  };

  for (const linea of Array.isArray(nuevas) ? nuevas : []) {
    const efectos = linea && linea.efectos;
    if (efectos) {
      const lista = Array.isArray(efectos) ? efectos : [efectos];
      for (const efecto of lista) {
        procesarEfecto(efecto);
        if (efecto && efecto.tipo === 'danio') criticoPendiente = false;
      }
      continue;
    }
    parsearTexto(linea && linea.texto);
  }

  const formatear = (entrada) => {
    const { lado, tipo, valor } = entrada;
    if (tipo === 'defensa') {
      const defensa = entrada.defensa || { reduccionPct: valor, turnos: 0, reflejaPct: 0 };
      let texto = `−${defensa.reduccionPct}% daño`;
      if (defensa.turnos > 0) texto += ` · ${defensa.turnos} ${defensa.turnos === 1 ? 'turno' : 'turnos'}`;
      if (defensa.reflejaPct > 0) texto += ` · refleja ${defensa.reflejaPct}%`;
      return { lado, tipo, texto, valor: defensa.reduccionPct };
    }
    if (tipo === 'danio') return { lado, tipo, texto: `−${valor}`, valor };
    if (tipo === 'critico') return { lado, tipo, texto: `¡${valor}!`, valor };
    if (tipo === 'mitigado') return { lado, tipo, texto: `−${valor} mitigado`, valor };
    if (tipo === 'curacion') return { lado, tipo, texto: `+${valor} HP`, valor };
    if (tipo === 'energia') return { lado, tipo, texto: `+${valor} energía`, valor };
    return null;
  };

  const salida = [];
  for (const clave of orden) {
    const entrada = grupos.get(clave);
    if (entrada.valor <= 0) continue;
    const item = formatear(entrada);
    if (item) salida.push(item);
  }
  return salida;
}

// ---------------------------------------------------------------------------
// Ritmo de combate legible (0.17.0)
// ---------------------------------------------------------------------------

// Tiempos (ms) que usa la vista de combate para que cada paso del turno se
// pueda leer: pausa inicial para ver el idle, mínimo por pose, pausas tras
// cada tipo de línea, pausa de fin de turno y pausa de fin de combate.
export const RITMO_COMBATE = Object.freeze({
  inicio: 700,
  ataqueMinimoMs: 700,
  pausaTrasDanio: 450,
  pausaTrasCuracion: 450,
  pausaTrasDefensa: 400,
  pausaTrasEstado: 400,
  pausaTrasFallo: 350,
  pausaAviso: 400,
  pausaFinTurno: 300,
  lecturaTurno: 900,
  pausaFinCombate: 1200,
});

// Divide las líneas nuevas del registro en pasos reproducibles uno a uno.
// Cada paso: { tipo, lineas, plan, flotantes, pausaMs, final }. Nunca
// devuelve un array vacío. Los planes de poses de los pasos intermedios se
// calculan siempre con terminado=false para que ataque/golpe se vean aunque
// el combate acabe en ese turno; el último paso (final=true) fuerza el plan
// de victoria/derrota con `mantener: true` y la pausa de fin de combate.
export function planificarPasosCombate(nuevas, opciones = {}) {
  const {
    nombreAliado = '',
    nombreEnemigo = '',
    terminado = false,
    resultado = null,
    aliadoVivo = true,
    enemigoVivo = true,
    nombresObjetos = [],
    ritmo = RITMO_COMBATE,
  } = opciones;
  const tiempos = ritmo || RITMO_COMBATE;
  const opcionesPlan = {
    nombreAliado,
    nombreEnemigo,
    terminado: false,
    resultado: null,
    aliadoVivo,
    enemigoVivo,
    nombresObjetos,
  };
  const opcionesFlotantes = { nombreAliado, nombreEnemigo };

  const planFinal = () =>
    accionesCombateAnimacion([], {
      nombreAliado,
      nombreEnemigo,
      terminado: true,
      resultado,
      aliadoVivo,
      enemigoVivo,
      nombresObjetos,
    });

  const lineas = (Array.isArray(nuevas) ? nuevas : []).filter(
    (linea) => linea && String(linea.texto == null ? '' : linea.texto).trim()
  );

  if (!lineas.length) {
    if (!terminado) {
      return [
        {
          tipo: 'aviso',
          lineas: [],
          plan: { aliado: [], enemigo: [], mantener: false },
          flotantes: [],
          pausaMs: 0,
          final: false,
        },
      ];
    }
    return [
      {
        tipo: 'final',
        lineas: [],
        plan: planFinal(),
        flotantes: [],
        pausaMs: tiempos.pausaFinCombate,
        final: true,
      },
    ];
  }

  const pasos = [];
  const cierres = [];
  const avisos = [];
  let criticoPendiente = null;

  const nombres = [nombreAliado, nombreEnemigo]
    .map((n) => String(n || '').trim())
    .filter(Boolean);
  const empiezaPorNombre = (texto, sufijo) =>
    nombres.some((nombre) => texto.startsWith(`${nombre}${sufijo}`));

  const esCierre = (texto) =>
    texto.includes(' cae.') ||
    texto.includes('¡Victoria!') ||
    texto.includes('Derrota...') ||
    texto.includes('Ambos caen') ||
    texto.includes('huye del combate') ||
    texto.includes('El combate se agota') ||
    texto.includes('ha sido derrotado');

  const esDanioDirecto = (texto) =>
    (texto.includes(' inflige ') && texto.includes(' de daño a ')) ||
    (texto.startsWith('La refracción de') && texto.includes('inflige'));

  const esDanioPeriodico = (texto) =>
    texto.includes(' sufre ') && texto.includes(' de daño por ');

  const esDefensa = (texto) =>
    empiezaPorNombre(texto, ' se protege') || texto.includes('de daño durante');

  const esCuracion = (texto) =>
    (texto.includes(': +') && (texto.includes(' salud') || texto.includes(' energía'))) ||
    texto.includes(' drena ');

  const esFallo = (texto) => texto.includes('¡y falla!') || texto.includes('no surte efecto');

  const PREFIJOS_AVISO = [
    '¡Comienza el combate',
    ' actúa por su cuenta',
    ' duda y pierde el turno',
    ' sigue la orden',
    ' decide actuar por su cuenta',
    ' no hace nada',
    ' no encuentra ese objeto',
    ' no conoce esa habilidad',
    ' no tiene energía para',
    ' está congelado',
    ' intenta huir y no lo consigue',
    ' entra en «',
    ' revela las defensas',
    ' queda afectado por',
    ' obtiene ',
    ' surte efecto',
  ];
  const esAviso = (texto) => PREFIJOS_AVISO.some((patron) => texto.includes(patron));

  const anotarPaso = (tipo, lineasPaso, pausaMs) => {
    let cuerpo = lineasPaso;
    if (tipo === 'danio' && criticoPendiente) {
      cuerpo = [criticoPendiente, ...lineasPaso];
      criticoPendiente = null;
    }
    pasos.push({
      tipo,
      lineas: cuerpo,
      plan: accionesCombateAnimacion(cuerpo, opcionesPlan),
      flotantes: numerosFlotantesCombate(cuerpo, opcionesFlotantes),
      pausaMs,
      final: false,
    });
  };

  const vaciarAvisos = () => {
    if (!avisos.length) return;
    const cuerpo = avisos.splice(0);
    pasos.push({
      tipo: 'aviso',
      lineas: cuerpo,
      plan: accionesCombateAnimacion(cuerpo, opcionesPlan),
      flotantes: numerosFlotantesCombate(cuerpo, opcionesFlotantes),
      pausaMs: tiempos.pausaAviso,
      final: false,
    });
  };

  for (const linea of lineas) {
    const texto = String(linea.texto == null ? '' : linea.texto).trim();

    // «¡Golpe crítico!» no genera paso: se antepone al siguiente daño.
    if (texto.includes('¡Golpe crítico!')) {
      criticoPendiente = linea;
      continue;
    }

    if (esCierre(texto)) {
      vaciarAvisos();
      cierres.push(linea);
      continue;
    }

    if (esDanioDirecto(texto)) {
      vaciarAvisos();
      anotarPaso('danio', [linea], tiempos.pausaTrasDanio);
      continue;
    }

    if (esDanioPeriodico(texto)) {
      vaciarAvisos();
      anotarPaso('danio', [linea], tiempos.pausaTrasEstado);
      continue;
    }

    if (esFallo(texto)) {
      vaciarAvisos();
      anotarPaso('fallo', [linea], tiempos.pausaTrasFallo);
      continue;
    }

    if (esDefensa(texto)) {
      vaciarAvisos();
      anotarPaso('defensa', [linea], tiempos.pausaTrasDefensa);
      continue;
    }

    if (esCuracion(texto)) {
      vaciarAvisos();
      anotarPaso('curacion', [linea], tiempos.pausaTrasCuracion);
      continue;
    }

    if (esAviso(texto)) {
      avisos.push(linea);
      continue;
    }

    // Cualquier otra línea también se agrupa en un paso 'aviso'.
    avisos.push(linea);
  }

  if (criticoPendiente) {
    avisos.push(criticoPendiente);
    criticoPendiente = null;
  }
  vaciarAvisos();

  if (terminado) {
    pasos.push({
      tipo: 'final',
      lineas: cierres,
      plan: planFinal(),
      flotantes: numerosFlotantesCombate(cierres, opcionesFlotantes),
      pausaMs: tiempos.pausaFinCombate,
      final: true,
    });
  } else if (pasos.length) {
    pasos[pasos.length - 1].pausaMs += tiempos.pausaFinTurno + tiempos.lecturaTurno;
  }

  return pasos.length
    ? pasos
    : [
        {
          tipo: 'aviso',
          lineas: [],
          plan: { aliado: [], enemigo: [], mantener: false },
          flotantes: [],
          pausaMs: 0,
          final: false,
        },
      ];
}

// Duración en ms de un paso: la pose más larga de los dos lados (dividida por
// la velocidad), con mínimo `ataqueMinimoMs` si hay poses, más su pausa.
export function duracionPasoCombate(paso, opciones = {}) {
  const { duracionesAnimacion = {}, velocidad = 1, ritmo = RITMO_COMBATE } = opciones;
  const tiempos = ritmo || RITMO_COMBATE;
  const divisor = Number(velocidad) > 0 ? Number(velocidad) : 1;
  const aliado = Math.max(0, Number(duracionesAnimacion && duracionesAnimacion.aliado) || 0);
  const enemigo = Math.max(0, Number(duracionesAnimacion && duracionesAnimacion.enemigo) || 0);
  const anim = Math.max(aliado, enemigo) / divisor;
  const plan = (paso && paso.plan) || {};
  const tieneAcciones =
    (Array.isArray(plan.aliado) && plan.aliado.length > 0) ||
    (Array.isArray(plan.enemigo) && plan.enemigo.length > 0);
  const minimo = tieneAcciones ? tiempos.ataqueMinimoMs : 0;
  const pausa = Math.max(0, Number(paso && paso.pausaMs) || 0);
  return Math.round(Math.max(anim, minimo) + pausa);
}

// Duración en ms de una secuencia de animaciones del manifiesto. Los nombres
// inválidos no suman y los repetidos suman tal cual; se divide por la
// velocidad (> 0, por defecto 1).
export function duracionSecuencia(manifiesto, nombres, opciones = {}) {
  const lista = Array.isArray(nombres) ? nombres : [];
  let total = 0;
  for (const nombre of lista) {
    const anim = obtenerAnimacion(manifiesto, nombre);
    if (anim) total += duracionAnimacion(anim);
  }
  const divisor = Number(opciones && opciones.velocidad) > 0 ? Number(opciones.velocidad) : 1;
  return Math.round(total / divisor);
}
