// PETXANTE — evoluciones (datos).
// Fuente única de verdad de las cadenas de evolución: a qué nivel puede
// evolucionar una especie, en qué especie se convierte y qué poción consume.
// Las reglas viven en js/motor/evolucion.js.
//
// Para añadir una evolución nueva:
//   1. Crea la especie evolucionada en js/datos/especies.js.
//   2. Añade aquí la entrada con { desde, hacia, nivel, pocion }.
//   3. Si hace falta una poción nueva, añádela en js/datos/objetos.js
//      (POCIONES + RECETAS + materiales).

export const EVOLUCIONES = {
  nimbu: {
    id: 'evolucion_nimbu_baja',
    desde: 'nimbu',
    hacia: 'nimbu_evo',
    nivel: 10,
    pocion: 'pocion_evolucion_baja_agua',
    nombre: 'Evolución baja',
    descripcion: 'Nimbu está listo para dar el salto a su forma radiante.',
    video: 'assets/animaciones/evolucion_nimbu.mp4',
  },
  nimbu_evo: {
    id: 'evolucion_nimbu_alta',
    desde: 'nimbu_evo',
    hacia: 'nimbu_evo2',
    nivel: 30,
    pocion: 'pocion_evolucion_alta_agua',
    nombre: 'Evolución alta',
    descripcion: 'Nimbu radiante está listo para madurar hacia su forma abisal.',
    video: 'assets/animaciones/evolucion_nimbu_evo2.mp4',
  },
  nimbu_evo2: {
    id: 'evolucion_nimbu_final',
    desde: 'nimbu_evo2',
    hacia: 'nimbu_evo_final',
    nivel: 60,
    pocion: 'pocion_evolucion_final_agua',
    nombre: 'Evolución final',
    descripcion: 'Nimbu abisal puede alcanzar su forma final de agua y hielo.',
    video: 'assets/animaciones/evolucion_nimbu_final.mp4',
  },
};

// Devuelve la evolución de una especie; null si no tiene.
export function obtenerEvolucion(especieId) {
  return EVOLUCIONES[especieId] || null;
}

// Devuelve la evolución por su id (p. ej. 'evolucion_nimbu_alta'); null si no existe.
export function obtenerEvolucionPorId(evolucionId) {
  return Object.values(EVOLUCIONES).find((evolucion) => evolucion.id === evolucionId) || null;
}
