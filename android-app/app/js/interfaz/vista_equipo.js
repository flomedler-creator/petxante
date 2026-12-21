// PETXANTE — vista equipo de Nimbu (interfaz, solo DOM y eventos).
// Los 6 espacios con desequipar y la lista de equipo de la mochila con
// equipar. Reglas reales en js/motor/inventario.js; decisiones en principal.

import { ESPACIOS_EQUIPO, EQUIPO } from '../datos/objetos.js';
import { listarInventario } from '../motor/inventario.js';
import { escaparHtml } from '../nucleo/util.js';
import { iconoEspacio, iconoObjeto } from './iconos.js';

const NOMBRES_ESPACIO_ES = {
  cabeza: 'Cabeza',
  parte_superior: 'Parte superior',
  parte_inferior: 'Parte inferior',
  amuleto: 'Amuleto',
  arma: 'Arma',
  accesorio: 'Accesorio',
};

export function renderEquipo(ctx, contenedor) {
  const equipo = ctx.partida.nimbu.equipo;
  const mochila = listarInventario(ctx.partida.inventario).filter((o) => o.tipo === 'equipo');

  const slots = ESPACIOS_EQUIPO.map((espacio) => {
    const id = equipo[espacio];
    const def = id ? EQUIPO[id] : null;
    const bonos =
      def && def.bonos
        ? Object.entries(def.bonos)
            .map(([clave, valor]) => `${valor > 0 ? '+' : ''}${valor} ${clave}`)
            .join(', ')
        : '';
    return `
      <div class="slot-equipo ${def ? 'slot-ocupado' : ''}">
        <span class="slot-icono">${def ? iconoObjeto(id) : iconoEspacio(espacio)}</span>
        <div class="slot-datos">
          <span class="slot-espacio">${NOMBRES_ESPACIO_ES[espacio]}</span>
          <strong>${def ? escaparHtml(def.nombre) : 'Vacío'}</strong>
          ${bonos ? `<small>${escaparHtml(bonos)}</small>` : ''}
        </div>
        ${
          def
            ? `<button class="boton boton-pequeno" data-accion="desequipar" data-espacio="${espacio}">Quitar</button>`
            : ''
        }
      </div>`;
  }).join('');

  const disponibles = mochila.length
    ? mochila
        .map(
          (o) => `
        <div class="fila-objeto">
          <span class="objeto-icono">${iconoObjeto(o.id)}</span>
          <div class="datos">
            <div class="nombre">${escaparHtml(o.nombre)}</div>
            <div class="detalle">${escaparHtml(NOMBRES_ESPACIO_ES[o.espacio] || o.espacio || '')}</div>
          </div>
          <button class="boton boton-pequeno boton-primario" data-accion="equipar" data-id="${escaparHtml(
            o.id
          )}">Equipar</button>
        </div>`
        )
        .join('')
    : '<p class="vacio">🎒 No hay equipo en la mochila. Fabrica o compra objetos.</p>';

  contenedor.innerHTML = `
    <div class="rejilla-equipo">${slots}</div>
    <div class="equipo-mochila">
      <h4>🎒 En la mochila</h4>
      ${disponibles}
    </div>
  `;

  // onclick (no addEventListener) para no acumular listeners entre renders.
  contenedor.onclick = (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton || boton.disabled) return;
    if (boton.dataset.accion === 'desequipar') ctx.desequipar(boton.dataset.espacio);
    else if (boton.dataset.accion === 'equipar') ctx.equiparDesdeMochila(boton.dataset.id);
  };
}
