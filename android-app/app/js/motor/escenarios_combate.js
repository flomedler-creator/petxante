// PETXANTE — escenarios de combate por hábitat (motor, sin DOM, Node-ready).
// La escena de combate usa una ilustración fija (parches de pradera) como
// fondo. Cada hábitat la tiñe con un escenario CSS (pradera, montaña o río) y
// conserva un degradado propio como respaldo si la imagen no carga.
//
// Hábitats de Vilamarxant (js/datos/vilamarxant.js):
//   pradera, bruma           → pradera
//   montana, roca, fuego     → montaña (roca y barrancos de brasa)
//   agua                     → río

export const FONDO_COMBATE_IMAGEN = 'assets/fondos/fondo_combate_parches_ajustados.png';
// Legado: el vídeo de viento quedó en assets/fondos pero ya no se usa en combate.
export const FONDO_COMBATE_VIDEO = 'assets/fondos/fondo_combate_viento_loop.mp4';

export const ESCENARIOS_COMBATE = Object.freeze({
  pradera: Object.freeze({
    id: 'pradera',
    nombre: 'Pradera',
    descripcion: 'Viento entre hierba y flores silvestres.',
    clase: 'combate-escena-pradera',
  }),
  montana: Object.freeze({
    id: 'montana',
    nombre: 'Montaña',
    descripcion: 'Aire frío y roca alta.',
    clase: 'combate-escena-montana',
  }),
  rio: Object.freeze({
    id: 'rio',
    nombre: 'Río',
    descripcion: 'Brisa húmeda junto al agua.',
    clase: 'combate-escena-rio',
  }),
});

export const ESCENARIO_COMBATE_POR_DEFECTO = 'pradera';

// Hábitat → escenario. Cualquier hábitat desconocido cae a pradera.
export const HABITAT_A_ESCENARIO = Object.freeze({
  agua: 'rio',
  rio: 'rio',
  montana: 'montana',
  roca: 'montana',
  fuego: 'montana',
  pradera: 'pradera',
  secano: 'pradera',
  bruma: 'pradera',
});

export function normalizarEscenario(id) {
  return Object.prototype.hasOwnProperty.call(ESCENARIOS_COMBATE, id)
    ? id
    : ESCENARIO_COMBATE_POR_DEFECTO;
}

export function escenarioDeHabitat(habitat) {
  const clave = String(habitat || '').trim().toLowerCase();
  return normalizarEscenario(HABITAT_A_ESCENARIO[clave] || ESCENARIO_COMBATE_POR_DEFECTO);
}

// Escenario para un encuentro: manda su hábitat; si no lo trae (por ejemplo
// un jefe), se usa el hábitat de la especie. Sin datos → pradera.
export function escenarioDeEncuentro(encuentro, especie = null) {
  const habitat =
    (encuentro && typeof encuentro === 'object' && encuentro.habitat) ||
    (especie && typeof especie === 'object' && especie.habitat) ||
    null;
  return habitat ? escenarioDeHabitat(habitat) : ESCENARIO_COMBATE_POR_DEFECTO;
}
