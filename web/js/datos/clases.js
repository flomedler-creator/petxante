// PETXANTE — clases (naturaleza de crecimiento) de criatura (datos).
// Cada clase define la naturaleza base de una especie: su tabla de referencia
// de crecimiento por nivel para las 6 estadísticas y las etiquetas cualitativas
// (+++, ++, +, −) que se muestran en la pantalla de subida de nivel. El
// crecimiento numérico real de cada especie vive en js/datos/especies.js.

export const ORDEN_CLASES = ['tanque', 'guerrero', 'mago', 'agil', 'equilibrado'];

export const ETIQUETAS_CRECIMIENTO = ['+++', '++', '+', '−'];

export const CLASES = {
  tanque: {
    id: 'tanque',
    nombre: 'Tanque',
    descripcion: 'Naturaleza defensiva: crece sobre todo en Vida y Resistencia.',
    crecimiento: { vida: 4.2, fuerza: 1.6, inteligencia: 0.7, resistencia: 2.3, agilidad: 0.8, energia: 1.2 },
    etiquetas: { vida: '+++', fuerza: '++', inteligencia: '−', resistencia: '+++', agilidad: '−', energia: '+' },
  },
  guerrero: {
    id: 'guerrero',
    nombre: 'Guerrero',
    descripcion: 'Naturaleza combativa: crece sobre todo en Fuerza y Vida.',
    crecimiento: { vida: 3.6, fuerza: 2.3, inteligencia: 0.8, resistencia: 1.8, agilidad: 1.2, energia: 1.4 },
    etiquetas: { vida: '++', fuerza: '+++', inteligencia: '−', resistencia: '++', agilidad: '+', energia: '+' },
  },
  mago: {
    id: 'mago',
    nombre: 'Mago',
    descripcion: 'Naturaleza arcana: crece sobre todo en Inteligencia y Energía.',
    crecimiento: { vida: 2.8, fuerza: 0.8, inteligencia: 2.4, resistencia: 1.2, agilidad: 1.2, energia: 2.0 },
    etiquetas: { vida: '+', fuerza: '−', inteligencia: '+++', resistencia: '+', agilidad: '+', energia: '+++' },
  },
  agil: {
    id: 'agil',
    nombre: 'Ágil',
    descripcion: 'Naturaleza veloz: crece sobre todo en Agilidad y Energía.',
    crecimiento: { vida: 2.8, fuerza: 1.6, inteligencia: 1.2, resistencia: 1.2, agilidad: 2.4, energia: 1.7 },
    etiquetas: { vida: '+', fuerza: '++', inteligencia: '+', resistencia: '+', agilidad: '+++', energia: '++' },
  },
  equilibrado: {
    id: 'equilibrado',
    nombre: 'Equilibrado',
    descripcion: 'Naturaleza versátil: reparte crecimiento en las seis estadísticas sin picos.',
    crecimiento: { vida: 3.4, fuerza: 1.3, inteligencia: 1.5, resistencia: 1.5, agilidad: 1.7, energia: 1.6 },
    etiquetas: { vida: '++', fuerza: '++', inteligencia: '++', resistencia: '++', agilidad: '++', energia: '++' },
  },
};

// Devuelve la clase por id; si no existe o no es válida, repliega a equilibrado.
export function obtenerClase(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(CLASES, id)
    ? CLASES[id]
    : CLASES.equilibrado;
}
