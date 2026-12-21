// PETXANTE — vista admin (solo DOM y eventos).
// Panel de pruebas: subir niveles, evolucionar, dar objetos y oro, poner a
// Nimbu al borde de la derrota y atajos de mundo. La lógica vive en
// js/motor/admin.js y en ctx.admin (js/principal.js).

import { escaparHtml } from '../nucleo/util.js';
import { NIVEL_MAXIMO, xpParaSiguienteNivel } from '../nucleo/constantes.js';
import { atributosNimbu } from '../nucleo/estado.js';
import { obtenerEspecie } from '../datos/especies.js';
import { EQUIPO, CONSUMIBLES, MATERIALES, POCIONES } from '../datos/objetos.js';

function pintarOpciones(catalogo) {
  return Object.entries(catalogo)
    .map(([id, def]) => `<option value="${escaparHtml(id)}">${escaparHtml(def.nombre)}</option>`)
    .join('');
}

export function renderAdmin(ctx, contenedor) {
  const p = ctx.partida;
  const b = p.nimbu;
  const especie = obtenerEspecie(b.especie);
  const max = atributosNimbu(p).saludMax;
  const xpNec = b.nivel >= NIVEL_MAXIMO ? 0 : xpParaSiguienteNivel(b.nivel);
  const oro = (p.inventario && p.inventario.oro) || 0;

  contenedor.innerHTML = `
    <div class="tarjeta tarjeta-admin-hero">
      <h3>🛠️ Panel de administración</h3>
      <p class="detalle">Solo para pruebas: niveles, evolución, objetos y atajos. Los cambios se guardan como cualquier otro avance (local y nube).</p>
      <div class="fila"><span class="clave">Especie</span><span>${escaparHtml((especie && especie.nombre) || b.especie)}</span></div>
      <div class="fila"><span class="clave">Nivel</span><span>${b.nivel}${b.nivel >= NIVEL_MAXIMO ? ' (máx.)' : ` · XP ${b.xp}/${xpNec}`}</span></div>
      <div class="fila"><span class="clave">Salud</span><span>${b.salud}/${max}</span></div>
      <div class="fila"><span class="clave">Puntos de habilidad</span><span>${b.puntosHabilidad || 0}</span></div>
      <div class="fila"><span class="clave">Entrenamiento</span><span>${b.entrenamiento || 0}</span></div>
      <div class="fila"><span class="clave">Oro</span><span>${oro}</span></div>
    </div>

    <div class="tarjeta">
      <h3>🧙 Nimbu</h3>
      <div class="admin-grid">
        <button class="boton boton-primario boton-pequeno" data-admin="nivel-1">➕ 1 nivel</button>
        <button class="boton boton-primario boton-pequeno" data-admin="nivel-5">➕ 5 niveles</button>
        <button class="boton boton-primario boton-pequeno" data-admin="nivel-10">➕ 10 niveles</button>
        <button class="boton boton-primario boton-pequeno" data-admin="nivel-max">⏫ Nivel ${NIVEL_MAXIMO}</button>
        <button class="boton boton-aqua boton-pequeno" data-admin="curar">❤️ Salud al máximo</button>
        <button class="boton boton-aqua boton-pequeno" data-admin="entrenar">💪 Entrenamiento al máximo</button>
        <button class="boton boton-aqua boton-pequeno" data-admin="borde">💔 Dejar a 1 de salud</button>
        <button class="boton boton-primario boton-pequeno" data-admin="evolucionar">✨ Evolucionar ya</button>
        <button class="boton boton-volver boton-pequeno" data-admin="reset-nimbu">♻️ Nimbu nivel 1</button>
      </div>
    </div>

    <div class="tarjeta">
      <h3>🎒 Mochila y oro</h3>
      <div class="admin-grid">
        <button class="boton boton-aqua boton-pequeno" data-admin="oro">💰 +1.000 oro</button>
        <button class="boton boton-aqua boton-pequeno" data-admin="materiales">🌿 +10 materiales</button>
        <button class="boton boton-aqua boton-pequeno" data-admin="consumibles">🧪 +5 consumibles</button>
        <button class="boton boton-aqua boton-pequeno" data-admin="equipo">⚔️ +1 de cada equipo</button>
        <button class="boton boton-aqua boton-pequeno" data-admin="pociones">🧬 +1 de cada poción</button>
      </div>
      <div class="admin-fila-objeto">
        <select id="admin-objeto" aria-label="Objeto">
          <optgroup label="Equipo">${pintarOpciones(EQUIPO)}</optgroup>
          <optgroup label="Consumibles">${pintarOpciones(CONSUMIBLES)}</optgroup>
          <optgroup label="Materiales">${pintarOpciones(MATERIALES)}</optgroup>
          <optgroup label="Pociones">${pintarOpciones(POCIONES)}</optgroup>
        </select>
        <input id="admin-cantidad" type="number" min="1" max="99" value="1" aria-label="Cantidad" />
        <button id="admin-dar" class="boton boton-primario boton-pequeno">🎁 Dar</button>
      </div>
    </div>

    <div class="tarjeta">
      <h3>⚔️ Mundo y combate</h3>
      <div class="admin-grid">
        <button class="boton boton-aqua boton-pequeno" data-admin="spawn">🧪 Aparecer criaturas cerca</button>
        <button class="boton boton-volver boton-pequeno" data-admin="limpiar">🧹 Quitar criaturas de prueba</button>
        <button class="boton boton-aqua boton-pequeno" data-admin="zona">🗺️ Nueva zona</button>
      </div>
      <p class="detalle">Con Nimbu a 1 de salud y una criatura cerca puedes probar la derrota y la salida con el botón Salir.</p>
    </div>
  `;

  const acciones = {
    'nivel-1': () => ctx.admin.subirNivel(1),
    'nivel-5': () => ctx.admin.subirNivel(5),
    'nivel-10': () => ctx.admin.subirNivel(10),
    'nivel-max': () => ctx.admin.ponerNivel(NIVEL_MAXIMO),
    curar: () => ctx.admin.curar(),
    entrenar: () => ctx.admin.entrenarAlMaximo(),
    borde: () => ctx.admin.dejarAlBorde(),
    evolucionar: () => ctx.admin.evolucionarYa(),
    'reset-nimbu': () => {
      if (globalThis.confirm && !globalThis.confirm('¿Volver a Nimbu nivel 1? Se pierde la evolución y los niveles de Nimbu.')) return;
      ctx.admin.resetearNimbu();
    },
    oro: () => ctx.admin.darOro(1000),
    materiales: () => ctx.admin.darCatalogo('materiales', 10),
    consumibles: () => ctx.admin.darCatalogo('consumibles', 5),
    equipo: () => ctx.admin.darCatalogo('equipo', 1),
    pociones: () => ctx.admin.darCatalogo('pociones', 1),
    spawn: () => ctx.spawnearPrueba(),
    limpiar: () => ctx.limpiarPrueba(),
    zona: () => ctx.regenerarZona(),
  };

  for (const boton of contenedor.querySelectorAll('[data-admin]')) {
    boton.addEventListener('click', () => {
      const accion = acciones[boton.dataset.admin];
      if (accion) accion();
    });
  }

  contenedor.querySelector('#admin-dar').addEventListener('click', () => {
    const id = contenedor.querySelector('#admin-objeto').value;
    const cantidad = Number(contenedor.querySelector('#admin-cantidad').value) || 1;
    ctx.admin.darObjeto(id, cantidad);
  });
}
