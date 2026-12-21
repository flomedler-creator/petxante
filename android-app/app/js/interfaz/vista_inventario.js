// PETXANTE — vista mochila (interfaz, solo DOM y eventos).
// Lista del inventario (usar consumibles / equipar), oro y recetas de crafteo.
// Reglas en js/motor/inventario.js; decisiones en js/principal.js (ctx).

import { RECETAS, obtenerObjeto } from '../datos/objetos.js';
import { listarInventario, recetaPosible, cantidadObjeto } from '../motor/inventario.js';
import { escaparHtml } from '../nucleo/util.js';
import { formatearNumero } from '../nucleo/constantes.js';
import { iconoObjeto } from './iconos.js';

const ETIQUETAS_TIPO = { equipo: 'Equipo', consumible: 'Consumible', pocion: 'Poción', material: 'Material' };

export function renderInventario(ctx, contenedor) {
  const inv = ctx.partida.inventario;
  const lista = listarInventario(inv);

  const filas = lista.length
    ? lista
        .map((o) => {
          const acciones = [];
          if (o.tipo === 'equipo') {
            acciones.push(
              `<button class="boton boton-pequeno boton-primario" data-accion="equipar" data-id="${escaparHtml(
                o.id
              )}">Equipar</button>`
            );
          }
          if (o.tipo === 'consumible') {
            const utilFuera = o.id === 'baya_vital';
            acciones.push(
              `<button class="boton boton-pequeno" data-accion="usar" data-id="${escaparHtml(
                o.id
              )}" ${utilFuera ? '' : 'disabled title="Solo en combate"'}>Usar</button>`
            );
          }
          const detalle = o.descripcion ? escaparHtml(o.descripcion) : '';
          const bonos = o.bonos
            ? Object.entries(o.bonos)
                .map(([c, v]) => `${v > 0 ? '+' : ''}${v} ${c}`)
                .join(', ')
            : '';
          return `
            <div class="fila-objeto">
              <span class="objeto-icono">${iconoObjeto(o.id)}</span>
              <div class="datos">
                <div class="nombre">${escaparHtml(o.nombre)} <span class="cantidad">×${o.cantidad}</span></div>
                <div class="detalle">${detalle}${bonos ? ` · ${escaparHtml(bonos)}` : ''}</div>
              </div>
              <span class="etiqueta ${o.tipo}">${ETIQUETAS_TIPO[o.tipo] || o.tipo}</span>
              ${acciones.join('')}
            </div>`;
        })
        .join('')
    : '<p class="vacio">🎒 La mochila está vacía. Gana combates para conseguir objetos.</p>';

  const recetas = Object.values(RECETAS)
    .map((receta) => {
      // RECETAS está indexada por resultado; recetaPosible espera esa clave.
      const estado = recetaPosible(inv, receta.resultado);
      const materiales = Object.entries(receta.materiales || {})
        .map(([material, necesario]) => {
          const tengo = cantidadObjeto(inv, material);
          const def = obtenerObjeto(material);
          const clase = tengo >= necesario ? 'si' : 'no';
          return `<span class="material-chip material-${clase}">${iconoObjeto(material)} ${escaparHtml(
            def ? def.nombre : material
          )} ${tengo}/${necesario}</span>`;
        })
        .join('');
      const defResultado = obtenerObjeto(receta.resultado);
      const oro = receta.oro ? `<span class="material-chip material-oro">🪙 ${receta.oro} oro</span>` : '';
      return `
        <div class="fila-receta">
          <span class="objeto-icono">${iconoObjeto(receta.resultado)}</span>
          <div class="datos">
            <div class="nombre">${escaparHtml(defResultado ? defResultado.nombre : receta.resultado)}</div>
            <div class="materiales">${materiales}${oro}</div>
          </div>
          <button class="boton boton-pequeno boton-primario" data-accion="craftear" data-receta="${escaparHtml(
            receta.resultado
          )}" ${estado.ok ? '' : 'disabled'}>Fabricar</button>
        </div>`;
    })
    .join('');

  contenedor.innerHTML = `
    <div class="tarjeta tarjeta-oro">
      <div class="oro-cabecera">
        <span class="oro-icono">🪙</span>
        <div>
          <span class="mini-etiqueta">TU TESORO</span>
          <h3>${formatearNumero(inv.oro)} de oro</h3>
        </div>
      </div>
      <p class="detalle">Se gana oro derrotando criaturas; gástalo en la tienda del mapa o en el Centro Médico.</p>
    </div>
    <div class="tarjeta">
      <h3>🎒 Mochila</h3>
      <div class="lista-objetos">${filas}</div>
    </div>
    <div class="tarjeta">
      <h3>🛠️ Crafteo</h3>
      <div class="lista-recetas">${recetas}</div>
    </div>
  `;

  // onclick (no addEventListener) para no acumular listeners entre renders.
  contenedor.onclick = (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton || boton.disabled) return;
    if (boton.dataset.accion === 'equipar') ctx.equiparDesdeMochila(boton.dataset.id);
    else if (boton.dataset.accion === 'usar') ctx.usarConsumible(boton.dataset.id);
    else if (boton.dataset.accion === 'craftear') ctx.craftear(boton.dataset.receta);
  };
}
