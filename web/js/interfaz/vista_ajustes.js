// PETXANTE — vista ajustes (interfaz, solo DOM y eventos).
// Información del juego, cuenta y nube local (Supabase), ranking de jugadores,
// estado del almacenamiento, exportar, importar y reiniciar la partida.
// La lógica vive en js/principal.js (ctx).

import { NOMBRE_JUEGO, VERSION, NOMBRE_VERSION } from '../nucleo/constantes.js';
import { ESQUEMA_PARTIDA } from '../nucleo/estado.js';
import { escaparHtml } from '../nucleo/util.js';
import { obtenerEspecie } from '../datos/especies.js';

function bytesTexto(n) {
  if (!n) return '0 B';
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(1)} KB`;
}

function pintaTarjetaNube(nube) {
  const usuario = nube.usuario && nube.usuario.id ? nube.usuario : null;

  if (!usuario) {
    return `
      <div class="tarjeta tarjeta-nube">
        <h3>☁️ Cuenta y nube (Supabase local)</h3>
        <p class="detalle">No hay ninguna sesión abierta. Vuelve a entrar desde la pantalla de acceso para guardar tu partida en Supabase local (Docker).</p>
      </div>
    `;
  }

  const nombre = nube.usuario && nube.usuario.nombreUsuario
    ? nube.usuario.nombreUsuario
    : String(usuario.email || 'jugador').split('@')[0];
  const estado = nube.sincronizando
    ? 'Sincronizando…'
    : nube.ultimoError
      ? 'Error de conexión'
      : 'Conectada · guardado automático';

  return `
    <div class="tarjeta tarjeta-nube">
      <h3>☁️ Cuenta y nube (Supabase local)</h3>
      <div class="fila"><span class="clave">👤 Usuario</span><span class="nube-usuario">@${escaparHtml(nombre)}</span></div>
      <div class="fila"><span class="clave">📡 Estado</span><span>${escaparHtml(estado)}</span></div>
      <div class="fila"><span class="clave">⬆️ Última subida</span><span>${escaparHtml(nube.ultimaSincronizacion || '—')}</span></div>
      <div class="fila"><span class="clave">⬇️ Última descarga</span><span>${escaparHtml(nube.ultimaCarga || '—')}</span></div>
      ${nube.ultimoError ? `<p class="detalle aviso-error">⚠️ ${escaparHtml(nube.ultimoError)}</p>` : ''}
      <div class="acciones-fila">
        <button id="nube-sincronizar" class="boton boton-primario">☁️ Guardar ahora en la nube</button>
        <button id="nube-descargar" class="boton boton-aqua">⬇️ Descargar de la nube</button>
        <button id="nube-salir" class="boton boton-peligroso">🚪 Cerrar sesión</button>
      </div>
      <p class="detalle">Cada guardado del juego se sube automáticamente a Supabase local. Al iniciar sesión, la partida de la nube sustituye a la local de este navegador; si la cuenta aún no tiene partida, se sube la local (o se empieza de cero si el navegador conservaba la partida de otra cuenta).</p>
      <p class="detalle">API: <code>${escaparHtml(nube.url || '—')}</code> · Studio: <code>http://127.0.0.1:54423</code></p>
    </div>
  `;
}

function pintaTarjetaJugadores(nube) {
  const usuario = nube.usuario && nube.usuario.id ? nube.usuario : null;
  if (!usuario) {
    return `
      <div class="tarjeta">
        <h3>🏆 Jugadores (multijugador)</h3>
        <p class="detalle">Inicia sesión para ver el ranking de jugadores guardados en este Supabase local.</p>
      </div>
    `;
  }

  let cuerpo;
  if (nube.cargandoRanking && !nube.ranking.length) {
    cuerpo = '<p class="detalle">Cargando ranking…</p>';
  } else if (nube.errorRanking) {
    cuerpo = `<p class="detalle aviso-error">No se pudo cargar el ranking: ${escaparHtml(nube.errorRanking)}</p>`;
  } else if (!nube.ranking.length) {
    cuerpo = '<p class="detalle">Aún no hay jugadores con partida guardada en la nube.</p>';
  } else {
    const filas = nube.ranking
      .map((fila, indice) => {
        const especie = obtenerEspecie(fila.especie);
        const nombreEspecie = especie ? especie.nombre : fila.especie || '—';
        const yo = fila.jugador_id === usuario.id;
        const nombre = fila.jugador_nombre || 'Peregrino';
        return `
          <div class="fila-ranking${yo ? ' yo' : ''}">
            <span class="puesto">#${indice + 1}</span>
            <span class="quien">
              <strong>${escaparHtml(nombre)}${yo ? ' (tú)' : ''}</strong>
              <small>${escaparHtml(fila.nimbu_nombre || 'Nimbu')} · ${escaparHtml(nombreEspecie)} · Nv ${Number(fila.nivel) || 1}</small>
            </span>
            <span class="marcador">⚔️ ${Number(fila.victorias) || 0} · 👑 ${Number(fila.jefes_derrotados) || 0}</span>
          </div>
        `;
      })
      .join('');
    cuerpo = `<div class="tabla-ranking">${filas}</div>`;
  }

  return `
    <div class="tarjeta">
      <h3>🏆 Jugadores (multijugador)</h3>
      <p class="detalle">Ranking público de este Supabase local: nombre, Nimbu, nivel, victorias y jefes derrotados. No muestra ubicación ni datos privados.</p>
      ${cuerpo}
      <div class="acciones-fila">
        <button id="nube-ranking-refrescar" class="boton boton-aqua">🔄 Actualizar ranking</button>
      </div>
    </div>
  `;
}

export function renderAjustes(ctx, contenedor) {
  const resumen = ctx.resumenAlmacen();
  const nube = ctx.nube.estado;
  const encuentros = (ctx.partida && ctx.partida.mundo && ctx.partida.mundo.encuentros) || [];
  const activasPrueba = encuentros.filter((e) => e && e.prueba === true).length;
  const quedanPrueba = encuentros.filter((e) => e && e.prueba === true && !e.derrotado).length;

  contenedor.innerHTML = `
    <div class="tarjeta tarjeta-ajustes-hero">
      <div class="ajustes-logo" aria-hidden="true">✨</div>
      <h3>${escaparHtml(NOMBRE_JUEGO)} <span class="ajustes-version">${escaparHtml(VERSION)}</span></h3>
      <p class="detalle">${escaparHtml(NOMBRE_VERSION)} · Vilamarxant</p>
      <div class="fila"><span class="clave">🗂️ Esquema de guardado</span><span>v${ESQUEMA_PARTIDA}</span></div>
      <div class="fila"><span class="clave">🌱 Partida creada</span><span>${escaparHtml(ctx.partida.creado || '—')}</span></div>
      <div class="fila"><span class="clave">💾 Último guardado</span><span>${escaparHtml(ctx.partida.actualizado || '—')}</span></div>
    </div>

    ${pintaTarjetaNube(nube)}

    ${pintaTarjetaJugadores(nube)}

    <div class="tarjeta">
      <h3>🗄️ Almacenamiento local</h3>
      <div class="fila"><span class="clave">Partida principal</span><span>${resumen.principal.existe ? bytesTexto(resumen.principal.bytes) : 'vacía'}</span></div>
      <div class="fila"><span class="clave">Respaldo (guardado anterior)</span><span>${resumen.respaldo.existe ? bytesTexto(resumen.respaldo.bytes) : 'vacío'}</span></div>
    </div>

    <div class="tarjeta">
      <h3>📦 Copias de seguridad</h3>
      <p class="detalle">Exporta la partida a un archivo JSON o importa una copia anterior.</p>
      <div class="acciones-fila">
        <button id="boton-exportar" class="boton boton-primario">⬇️ Exportar JSON</button>
        <label class="boton boton-aqua boton-archivo">
          ⬆️ Importar JSON
          <input id="entrada-importar" type="file" accept="application/json,.json" />
        </label>
      </div>
    </div>

    <div class="tarjeta tarjeta-pruebas">
      <h3>🧪 Zona de pruebas</h3>
      <p class="detalle">Hace aparecer 4 criaturas de nivel bajo (Nv 1–2) alrededor de tu posición actual, siempre a menos de 20 m, para probar el combate en el navegador sin tener que caminar.</p>
      <div class="fila"><span class="clave">Criaturas de prueba</span><span>${
        activasPrueba ? `${activasPrueba} activas · ${quedanPrueba} por derrotar` : 'ninguna'
      }</span></div>
      <div class="acciones-fila">
        <button id="boton-spawn-prueba" class="boton boton-aqua">🧪 Aparecer criaturas cerca de mí</button>
        <button id="boton-limpiar-prueba" class="boton boton-volver">🧹 Quitar criaturas de prueba</button>
      </div>
      <p class="detalle">Se colocan junto al marcador «Tú» (tu última ubicación GPS o, si no hay GPS, el centro de Vilamarxant). Desaparecen solas al cambiar el día o al pulsar «Nueva zona».</p>
    </div>

    <div class="tarjeta tarjeta-peligro">
      <h3>⚠️ Zona peligrosa</h3>
      <p class="detalle">Reiniciar borra la partida guardada y el respaldo de este navegador. Descarga antes una copia si la quieres conservar.</p>
      <button id="boton-reiniciar" class="boton boton-peligroso">🗑️ Reiniciar partida</button>
    </div>
  `;

  // ---------- Cuenta y nube ----------
  const botonSincronizar = contenedor.querySelector('#nube-sincronizar');
  if (botonSincronizar) {
    botonSincronizar.addEventListener('click', async () => {
      const resultado = await ctx.nube.sincronizar();
      if (resultado && resultado.ok) ctx.mensaje('Partida guardada en la nube.', 'exito');
    });
  }
  const botonDescargar = contenedor.querySelector('#nube-descargar');
  if (botonDescargar) {
    botonDescargar.addEventListener('click', () => {
      if (
        globalThis.confirm &&
        !globalThis.confirm('¿Sustituir la partida de este navegador por la guardada en la nube?')
      ) {
        return;
      }
      ctx.nube.descargar();
    });
  }
  const botonSalir = contenedor.querySelector('#nube-salir');
  if (botonSalir) {
    botonSalir.addEventListener('click', () => ctx.nube.salir());
  }
  const botonRanking = contenedor.querySelector('#nube-ranking-refrescar');
  if (botonRanking) {
    botonRanking.addEventListener('click', () => ctx.nube.cargarRanking(true));
  }

  // ---------- Zona de pruebas ----------
  const botonSpawn = contenedor.querySelector('#boton-spawn-prueba');
  if (botonSpawn) botonSpawn.addEventListener('click', () => ctx.spawnearPrueba());
  const botonLimpiar = contenedor.querySelector('#boton-limpiar-prueba');
  if (botonLimpiar) botonLimpiar.addEventListener('click', () => ctx.limpiarPrueba());

  // ---------- Copias de seguridad ----------
  contenedor.querySelector('#boton-exportar').addEventListener('click', () => ctx.exportar());
  contenedor.querySelector('#entrada-importar').addEventListener('change', (evento) => {
    const archivo = evento.target.files && evento.target.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => ctx.importar(String(lector.result || ''));
    lector.onerror = () => ctx.mensaje('No se pudo leer el archivo.', 'error');
    lector.readAsText(archivo);
    evento.target.value = '';
  });
  contenedor.querySelector('#boton-reiniciar').addEventListener('click', () => {
    if (
      globalThis.confirm &&
      !globalThis.confirm('¿Seguro que quieres reiniciar la partida? Se borrará todo el progreso de este navegador.')
    )
      return;
    ctx.reiniciar();
  });
}
