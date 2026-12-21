// PETXANTE — arquetipos de combate (datos).
// Fuente única de verdad de los 7 arquetipos y sus multiplicadores.
// Regla de diseño fijada: el arquetipo NO sustituye la biología. Modula
// estadísticas (vida, daño, defensa), pero no convierte una criatura en veloz.

export const ARQUETIPOS = {
  tanque: {
    id: 'tanque',
    nombre: 'Tanque',
    funcion: 'Resistente',
    vida: 1.55,
    danio: 0.72,
    defensa: 1.25,
  },
  agresivo: {
    id: 'agresivo',
    nombre: 'Agresivo',
    funcion: 'Daño elevado',
    vida: 0.88,
    danio: 1.48,
    defensa: 0.72,
  },
  veneno: {
    id: 'veneno',
    nombre: 'Veneno',
    funcion: 'Veneno',
    vida: 1.08,
    danio: 0.94,
    defensa: 0.92,
  },
  quemadura: {
    id: 'quemadura',
    nombre: 'Quemaduras',
    funcion: 'Quemaduras',
    vida: 1.02,
    danio: 1.16,
    defensa: 0.88,
  },
  control: {
    id: 'control',
    nombre: 'Control',
    funcion: 'Ralentización/control',
    vida: 1.12,
    danio: 0.82,
    defensa: 1.05,
  },
  congelacion: {
    id: 'congelacion',
    nombre: 'Congelación',
    funcion: 'Congelación',
    vida: 1.10,
    danio: 0.90,
    defensa: 1.08,
  },
  equilibrado: {
    id: 'equilibrado',
    nombre: 'Equilibrado',
    funcion: 'Equilibrado',
    vida: 1.00,
    danio: 1.00,
    defensa: 1.00,
  },
};

// Orden canónico para iteraciones, pruebas y simulaciones de balance.
export const ORDEN_ARQUETIPOS = [
  'tanque',
  'agresivo',
  'veneno',
  'quemadura',
  'control',
  'congelacion',
  'equilibrado',
];

// Devuelve el arquetipo por id; si el id no existe, cae al equilibrado.
export function obtenerArquetipo(id) {
  return ARQUETIPOS[id] || ARQUETIPOS.equilibrado;
}
