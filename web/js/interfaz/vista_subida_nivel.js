// PETXANTE — pantalla de subida de nivel (interfaz, solo DOM y eventos).
// Muestra el nivel alcanzado, la clase de la especie con sus etiquetas de
// crecimiento, los seis atributos antes/después del crecimiento automático y
// los puntos libres que el jugador puede repartir. La lógica (asignar puntos,
// guardar y cerrar) vive en js/principal.js vía ctx.

import { obtenerClase } from '../datos/clases.js';
import { obtenerEspecie } from '../datos/especies.js';
import { atributosNimbu } from '../nucleo/estado.js';
import { NOMBRES_ATRIBUTOS } from '../motor/atributos.js';
import { VALOR_PUNTO } from '../nucleo/constantes.js';
import { escaparHtml } from '../nucleo/util.js';
import { ICONOS_ATRIBUTO } from './iconos.js';

const NOMBRES_STAT = {
  vida: 'Vida',
  fuerza: 'Fuerza',
  inteligencia: 'Inteligencia',
  resistencia: 'Resistencia',
  agilidad: 'Agilidad',
  energia: 'Energía',
};

function textoValorPunto(stat) {
  if (stat === 'vida') return `+${VALOR_PUNTO.vida} salud máx.`;
  return `+${VALOR_PUNTO[stat]} ${NOMBRES_STAT[stat]}`;
}

export function renderSubidaNivel(ctx, contenedor, info = null) {
  if (!contenedor) return;
  const partida = ctx.partida;
  const b = partida.nimbu;
  const especie = obtenerEspecie(b.especie);
  const clase = obtenerClase(especie && especie.clase);
  const atributos = atributosNimbu(partida);
  const puntosLibres = Math.max(0, Math.floor(Number(b.puntosLibres) || 0));
  const nivel = info && info.nivelDespues ? info.nivelDespues : b.nivel;
  const mejoras = (info && info.mejoras) || {};
  const asignados = b.puntosAsignados || {};

  const titulo = info && info.nivelDespues
    ? `¡${escaparHtml(b.nombre)} sube a nivel ${info.nivelDespues}!`
    : `Puntos libres de ${escaparHtml(b.nombre)}`;

  const filas = NOMBRES_ATRIBUTOS.map((stat) => {
    const icono = ICONOS_ATRIBUTO[stat] || '✨';
    const etiqueta = (clase.etiquetas && clase.etiquetas[stat]) || '';
    const mejora = mejoras[stat];
    const valor = atributos[stat];
    const pts = Math.max(0, Math.floor(Number(asignados[stat]) || 0));
    const cambio = mejora
      ? `<span class="subida-cambio">${mejora.antes} → ${mejora.despues} <em>(+${mejora.despues - mejora.antes})</em></span>`
      : '<span class="subida-cambio subida-sin-cambio">—</span>';
    return `
      <div class="subida-fila" data-stat-fila="${stat}">
        <span class="subida-stat"><span class="subida-icono">${icono}</span>${NOMBRES_STAT[stat]}</span>
        <span class="subida-etiqueta" title="Crecimiento de la clase ${escaparHtml(clase.nombre)}">${etiqueta}</span>
        <span class="subida-valor">${valor}</span>
        ${cambio}
        <span class="subida-pts" title="Puntos libres invertidos">${pts > 0 ? `+${pts}` : ''}</span>
        <button class="boton boton-pequeno boton-primario subida-mas" type="button" data-stat="${stat}" ${
          puntosLibres <= 0 ? 'disabled' : ''
        } aria-label="Asignar un punto libre a ${NOMBRES_STAT[stat]}">+</button>
      </div>`;
  }).join('');

  contenedor.innerHTML = `
    <div class="subida-nivel" role="document">
      <div class="subida-cabecera">
        <span class="subida-nivel-badge">Nv ${nivel}</span>
        <h2>${titulo}</h2>
        <p class="subida-clase"><strong>${escaparHtml(clase.nombre)}</strong> · ${escaparHtml(clase.descripcion)}</p>
      </div>
      <div class="subida-tabla" aria-label="Atributos antes y después">
        <div class="subida-fila subida-cabecera-fila">
          <span>Atributo</span><span>Clase</span><span>Actual</span><span>Automático</span><span>Libres</span><span></span>
        </div>
        ${filas}
      </div>
      <p class="subida-ayuda">Cada punto libre suma: ${NOMBRES_ATRIBUTOS.map(
        (stat) => `${NOMBRES_STAT[stat]} ${textoValorPunto(stat)}`
      ).join(' · ')}.</p>
      <div class="subida-pie">
        <span class="subida-restantes">Puntos libres: <strong>${puntosLibres}</strong></span>
        <button class="boton boton-primario" type="button" data-subida="confirmar">
          ${puntosLibres > 0 ? `Confirmar (quedan ${puntosLibres})` : 'Confirmar'}
        </button>
      </div>
    </div>`;

  contenedor.onclick = (evento) => {
    const boton = evento.target.closest('button');
    if (!boton || boton.disabled) return;
    if (boton.dataset.stat) {
      ctx.asignarPuntoLibre(boton.dataset.stat);
    } else if (boton.dataset.subida === 'confirmar') {
      ctx.confirmarSubidaNivel();
    }
  };
}
