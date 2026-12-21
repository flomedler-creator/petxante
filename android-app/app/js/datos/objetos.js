// PETXANTE — objetos (datos).
// Fuente única de verdad de equipamiento (6 espacios), consumibles,
// materiales, recetas de crafteo y oro.
// Solo cifras y textos; las reglas de uso viven en js/motor/inventario.js.

// Los 6 espacios de equipamiento fijados en el diseño.
export const ESPACIOS_EQUIPO = [
  'cabeza',
  'parte_superior',
  'parte_inferior',
  'amuleto',
  'arma',
  'accesorio',
];

export const ORO_INICIAL = 50;

// Precio de la curación completa en el Centro Médico.
export const PRECIO_CURACION = 20;

// Equipamiento por espacio.
// bonos: sumas fijas a atributos/defensa/velocidad.
// bonosPct: multiplicadores porcentuales sobre el atributo base (0.08 = +8%).
export const EQUIPO = {
  casco_cuero: {
    id: 'casco_cuero',
    nombre: 'Casco de cuero',
    espacio: 'cabeza',
    bonos: { defensa: 3 },
    bonosPct: { defensa: 0.04 },
    precio: 40,
    descripcion: 'Protección sencilla para la cabeza.',
  },
  coraza_peregrino: {
    id: 'coraza_peregrino',
    nombre: 'Coraza de peregrino',
    espacio: 'parte_superior',
    bonos: { defensa: 5, agilidad: -1 },
    bonosPct: { defensa: 0.08, vitalidad: 0.04 },
    precio: 70,
    descripcion: 'Robusta pero algo incómoda.',
  },
  botas_ligeras: {
    id: 'botas_ligeras',
    nombre: 'Botas ligeras',
    espacio: 'parte_inferior',
    bonos: { agilidad: 3 },
    bonosPct: { agilidad: 0.05 },
    precio: 45,
    descripcion: 'Pasos rápidos por el monte.',
  },
  amuleto_bruma: {
    id: 'amuleto_bruma',
    nombre: 'Amuleto de bruma',
    espacio: 'amuleto',
    bonos: { inteligencia: 3 },
    bonosPct: { inteligencia: 0.08 },
    precio: 90,
    descripcion: 'Aporta lucidez; se craftea con bruma cristalizada.',
  },
  vara_peregrina: {
    id: 'vara_peregrina',
    nombre: 'Vara de peregrino',
    espacio: 'arma',
    bonos: { fuerza: 4 },
    bonosPct: { fuerza: 0.08 },
    precio: 80,
    descripcion: 'Bastón reforzado para el combate.',
  },
  anillo_musgo: {
    id: 'anillo_musgo',
    nombre: 'Anillo de musgo',
    espacio: 'accesorio',
    bonos: { vitalidad: 4 },
    bonosPct: { vitalidad: 0.08 },
    precio: 75,
    descripcion: 'Anillo vivo que fortalece el cuerpo.',
  },
};

// Consumibles de un solo uso.
export const CONSUMIBLES = {
  baya_vital: {
    id: 'baya_vital',
    nombre: 'Baya vital',
    efectos: { curaSalud: 35 },
    precio: 15,
    descripcion: 'Restaura 35 de salud.',
  },
  elixir_energia: {
    id: 'elixir_energia',
    nombre: 'Elixir de energía',
    efectos: { restauraEnergia: 25 },
    precio: 20,
    descripcion: 'Restaura 25 de energía.',
  },
  antidoto: {
    id: 'antidoto',
    nombre: 'Antídoto',
    efectos: { quitaEstado: 'veneno' },
    precio: 18,
    descripcion: 'Elimina el veneno.',
  },
  pomada_quemaduras: {
    id: 'pomada_quemaduras',
    nombre: 'Pomada para quemaduras',
    efectos: { quitaEstado: 'quemadura' },
    precio: 18,
    descripcion: 'Elimina la quemadura.',
  },
};

// Materiales de crafteo.
export const MATERIALES = {
  fibra_vegetal: {
    id: 'fibra_vegetal',
    nombre: 'Fibra vegetal',
    rareza: 'comun',
    precio: 4,
    descripcion: 'Fibra resistente de la pradera.',
  },
  piedra_pulida: {
    id: 'piedra_pulida',
    nombre: 'Piedra pulida',
    rareza: 'comun',
    precio: 6,
    descripcion: 'Piedra lista para tallar.',
  },
  escama_ondrina: {
    id: 'escama_ondrina',
    nombre: 'Escama ondrina',
    rareza: 'comun',
    precio: 7,
    descripcion: 'Escama fría y flexible.',
  },
  ceniza_caliente: {
    id: 'ceniza_caliente',
    nombre: 'Ceniza caliente',
    rareza: 'comun',
    precio: 6,
    descripcion: 'Aún conserva calor.',
  },
  musgo_luminoso: {
    id: 'musgo_luminoso',
    nombre: 'Musgo luminoso',
    rareza: 'raro',
    precio: 22,
    descripcion: 'Brilla tenuemente de noche.',
  },
  bruma_cristalizada: {
    id: 'bruma_cristalizada',
    nombre: 'Bruma cristalizada',
    rareza: 'raro',
    precio: 28,
    descripcion: 'Gotas de bruma solidificadas.',
  },
  helecho_de_rio: {
    id: 'helecho_de_rio',
    nombre: 'Helecho de río',
    rareza: 'comun',
    precio: 8,
    descripcion: 'Hojas frescas de las orillas; ingrediente de pociones acuáticas.',
  },
  raiz_de_monte: {
    id: 'raiz_de_monte',
    nombre: 'Raíz de monte',
    rareza: 'comun',
    precio: 8,
    descripcion: 'Tubérculo terroso de las laderas; ingrediente de pociones terrestres.',
  },
  pluma_de_brisa: {
    id: 'pluma_de_brisa',
    nombre: 'Pluma de brisa',
    rareza: 'comun',
    precio: 8,
    descripcion: 'Pluma ligera que flota en la pradera; ingrediente de pociones volátiles.',
  },
  diente_vorak: {
    id: 'diente_vorak',
    nombre: 'Diente de Vorak',
    rareza: 'raro',
    precio: 18,
    descripcion: 'Colmillo afilado del depredador de la pradera.',
  },
  piel_putrida: {
    id: 'piel_putrida',
    nombre: 'Piel pútrida',
    rareza: 'raro',
    precio: 22,
    descripcion: 'Retal de piel de Vorak aún impregnado de sombra.',
  },
  gotas_evolutivas: {
    id: 'gotas_evolutivas',
    nombre: 'Gotas evolutivas',
    rareza: 'raro',
    precio: 30,
    descripcion: 'Base de pociones de evolución.',
  },
  cristal_profundo: {
    id: 'cristal_profundo',
    nombre: 'Cristal profundo',
    rareza: 'raro',
    precio: 28,
    descripcion: 'Prisma que Nerumi arranca de las galerías de la montaña.',
  },
};

// Pociones de evolución: consumibles especiales que se administran desde la
// ficha de la criatura (no se usan en combate ni se venden en la tienda).
// Cada poción sirve para un tipo de criatura y una etapa (baja/alta/final).
export const POCIONES = {
  pocion_evolucion_baja_agua: {
    id: 'pocion_evolucion_baja_agua',
    nombre: 'Poción de evolución baja acuática',
    etapa: 'baja',
    tipoCriatura: 'acuatico',
    precio: 80,
    descripcion: 'Evoluciona criaturas acuáticas de nivel bajo. Se administra desde la ficha de la criatura.',
  },
  pocion_evolucion_baja_terrestre: {
    id: 'pocion_evolucion_baja_terrestre',
    nombre: 'Poción de evolución baja terrestre',
    etapa: 'baja',
    tipoCriatura: 'terrestre',
    precio: 80,
    descripcion: 'Evoluciona criaturas terrestres de nivel bajo. Se administra desde la ficha de la criatura.',
  },
  pocion_evolucion_baja_volatil: {
    id: 'pocion_evolucion_baja_volatil',
    nombre: 'Poción de evolución baja volátil',
    etapa: 'baja',
    tipoCriatura: 'volatil',
    precio: 80,
    descripcion: 'Evoluciona criaturas volátiles de nivel bajo. Se administra desde la ficha de la criatura.',
  },
  pocion_evolucion_baja_eterea: {
    id: 'pocion_evolucion_baja_eterea',
    nombre: 'Poción de evolución baja etérea',
    etapa: 'baja',
    tipoCriatura: 'etereo',
    precio: 80,
    descripcion: 'Evoluciona criaturas etéreas de nivel bajo. Se administra desde la ficha de la criatura.',
  },
  pocion_evolucion_alta_agua: {
    id: 'pocion_evolucion_alta_agua',
    nombre: 'Poción de evolución alta acuática',
    etapa: 'alta',
    tipoCriatura: 'acuatico',
    precio: 200,
    descripcion: 'Evoluciona criaturas acuáticas a su forma avanzada. Se administra desde la ficha de la criatura.',
  },
  pocion_evolucion_final_agua: {
    id: 'pocion_evolucion_final_agua',
    nombre: 'Poción de evolución final acuática',
    etapa: 'final',
    tipoCriatura: 'acuatico',
    precio: 450,
    descripcion: 'Evoluciona criaturas acuáticas a su forma final. Se administra desde la ficha de la criatura.',
  },
};

// Recetas de crafteo: materiales + oro para fabricar un objeto.
export const RECETAS = {
  casco_cuero: {
    id: 'receta_casco_cuero',
    resultado: 'casco_cuero',
    materiales: { fibra_vegetal: 3, piedra_pulida: 1 },
    oro: 10,
  },
  amuleto_bruma: {
    id: 'receta_amuleto_bruma',
    resultado: 'amuleto_bruma',
    materiales: { bruma_cristalizada: 3, musgo_luminoso: 2 },
    oro: 30,
  },
  pocion_evolucion_baja_agua: {
    id: 'receta_pocion_evolucion_baja_agua',
    resultado: 'pocion_evolucion_baja_agua',
    materiales: { escama_ondrina: 10, helecho_de_rio: 4 },
    oro: 0,
  },
  pocion_evolucion_baja_terrestre: {
    id: 'receta_pocion_evolucion_baja_terrestre',
    resultado: 'pocion_evolucion_baja_terrestre',
    materiales: { piedra_pulida: 10, raiz_de_monte: 4 },
    oro: 0,
  },
  pocion_evolucion_baja_volatil: {
    id: 'receta_pocion_evolucion_baja_volatil',
    resultado: 'pocion_evolucion_baja_volatil',
    materiales: { fibra_vegetal: 10, pluma_de_brisa: 4 },
    oro: 0,
  },
  pocion_evolucion_baja_eterea: {
    id: 'receta_pocion_evolucion_baja_eterea',
    resultado: 'pocion_evolucion_baja_eterea',
    materiales: { bruma_cristalizada: 10, musgo_luminoso: 4 },
    oro: 0,
  },
  pocion_evolucion_alta_agua: {
    id: 'receta_pocion_evolucion_alta_agua',
    resultado: 'pocion_evolucion_alta_agua',
    materiales: { escama_ondrina: 20, helecho_de_rio: 8 },
    oro: 0,
  },
  pocion_evolucion_final_agua: {
    id: 'receta_pocion_evolucion_final_agua',
    resultado: 'pocion_evolucion_final_agua',
    materiales: { escama_ondrina: 30, helecho_de_rio: 12, musgo_luminoso: 4 },
    oro: 0,
  },
};

// Tablas de drop por especie (probabilidades 0..1).
export const DROPS = {
  vorak: [
    { objeto: 'diente_vorak', probabilidad: 0.5 },
    { objeto: 'piel_putrida', probabilidad: 0.35 },
  ],
  rocadrilo: [
    { objeto: 'piedra_pulida', probabilidad: 0.55 },
    { objeto: 'baya_vital', probabilidad: 0.2 },
  ],
  mopi: [
    { objeto: 'gotas_evolutivas', probabilidad: 1.0 },
  ],
  nerumi: [
    { objeto: 'cristal_profundo', probabilidad: 0.45 },
  ],
  pedregol: [
    { objeto: 'piedra_pulida', probabilidad: 0.6 },
    { objeto: 'raiz_de_monte', probabilidad: 0.25 },
  ],
  ascuin: [
    { objeto: 'ceniza_caliente', probabilidad: 0.55 },
    { objeto: 'pomada_quemaduras', probabilidad: 0.12 },
  ],
  ignis: [
    { objeto: 'ceniza_caliente', probabilidad: 1.0 },
    { objeto: 'bruma_cristalizada', probabilidad: 0.8 },
  ],
};

// Recompensas del jefe: única y grande la primera vez; reducida después.
export const RECOMPENSAS_JEFE = {
  ignis: {
    primera: { oro: 500, objetos: ['amuleto_bruma'] },
    posterior: { oro: 80, objetos: [] },
  },
};

// Devuelve un objeto por id buscando en equipo, consumibles, pociones y materiales.
export function obtenerObjeto(id) {
  return EQUIPO[id] || CONSUMIBLES[id] || POCIONES[id] || MATERIALES[id] || null;
}
