// PETXANTE — especies de criaturas (datos).
// Fuente única de verdad de especies, morfologías y hábitats.
// La morfología define la biología de partida (modificador de velocidad);
// el arquetipo solo modula estadísticas. Cada especie tiene curva de
// crecimiento propia para que no todas crezcan igual.

export const MORFOLOGIAS = {
  muy_ligera: { id: 'muy_ligera', nombre: 'Muy ligera', modificadorVelocidad: 1.35 },
  ligera: { id: 'ligera', nombre: 'Ligera', modificadorVelocidad: 1.2 },
  mediana: { id: 'mediana', nombre: 'Mediana', modificadorVelocidad: 1.0 },
  pesada: { id: 'pesada', nombre: 'Pesada', modificadorVelocidad: 0.8 },
  colosal: { id: 'colosal', nombre: 'Colosal', modificadorVelocidad: 0.6 },
};

export const HABITATS = {
  pradera: 'Pradera',
  agua: 'Agua',
  roca: 'Roca',
  montana: 'Montaña',
  fuego: 'Fuego y brasa',
  bruma: 'Bruma',
};

// Tipo de criatura: modula la velocidad junto con la morfología y la agilidad.
export const TIPOS_CRIATURA = {
  terrestre: { id: 'terrestre', nombre: 'Terrestre', modificadorVelocidad: 1.0 },
  acuatico: { id: 'acuatico', nombre: 'Acuático', modificadorVelocidad: 0.9 },
  volatil: { id: 'volatil', nombre: 'Volátil', modificadorVelocidad: 1.15 },
  etereo: { id: 'etereo', nombre: 'Etéreo', modificadorVelocidad: 1.1 },
};

// Frecuencia de aparición día/noche de las especies salvajes. El factor se
// aplica al peso de la especie en ESPECIES_POR_HABITAT al generar encuentros
// (js/mundo/encuentros.js).
export const FRECUENCIAS = Object.freeze({
  baja: Object.freeze({ id: 'baja', nombre: 'Baja', factor: 0.55 }),
  'baja-media': Object.freeze({ id: 'baja-media', nombre: 'Baja-media', factor: 0.85 }),
  media: Object.freeze({ id: 'media', nombre: 'Media', factor: 1 }),
  'media-alta': Object.freeze({ id: 'media-alta', nombre: 'Media-alta', factor: 1.25 }),
  alta: Object.freeze({ id: 'alta', nombre: 'Alta', factor: 1.6 }),
});

// Factor multiplicador del peso de una especie según el periodo ('dia' | 'noche').
export function factorFrecuencia(especie, periodo = 'dia') {
  const clave = especie && especie.frecuencia && especie.frecuencia[periodo];
  return (FRECUENCIAS[clave] && FRECUENCIAS[clave].factor) || 1;
}

// Nombre legible de la frecuencia de una especie en un periodo.
export function etiquetaFrecuencia(especie, periodo = 'dia') {
  const clave = especie && especie.frecuencia && especie.frecuencia[periodo];
  return (FRECUENCIAS[clave] && FRECUENCIAS[clave].nombre) || 'Media';
}

// Especies salvajes que aparecen en los encuentros de prueba del mapa.
export const ENCUENTROS_PRUEBA = ['vorak', 'rocadrilo', 'mopi', 'nerumi'];

export const ESPECIES = {
  // Compañero inicial. Sustituye al antiguo Brumel: misma curva base para no
  // alterar el balance mientras llegan las especies definitivas.
  nimbu: {
    id: 'nimbu',
    nombre: 'Nimbu',
    icono: '💧',
    descripcion: 'Nutria acuática turquesa de branquias coral; tu compañera desde el primer paso.',
    companero: true,
    jefe: false,
    nivelBase: 1,
    nivelFijo: false,
    habitat: 'agua',
    tipo: 'acuatico',
    morfologia: 'ligera',
    arquetipo: 'equilibrado',
    elementos: ['agua'],
    base: { vitalidad: 24, fuerza: 8, agilidad: 12, resistencia: 10, inteligencia: 11 },
    crecimiento: { vitalidad: 3.4, fuerza: 1.3, agilidad: 1.7, resistencia: 1.5, inteligencia: 1.5 },
    habilidades: ['golpe_basico', 'pulso_bruma', 'velo_bruma', 'chorro'],
    // Recursos visuales (sprite animado del paquete Nimbu_agua_sprites).
    sprite: 'assets/criaturas/nimbu/manifest.json',
    retrato: 'assets/criaturas/nimbu/retrato.webp',
    avatar: 'assets/criaturas/nimbu/avatar.webp',
  },
  // Evolución baja de Nimbu (nivel 10 + Poción de evolución baja acuática).
  // Recursos propios en assets/criaturas/nimbu_evo/: manifest v2 con 26
  // animaciones (287 PNG: compañero, mapa y combate frontal/trasero),
  // retrato.webp y avatar.webp. Los respaldos de Nimbu quedan por si faltara
  // algún archivo.
  nimbu_evo: {
    id: 'nimbu_evo',
    nombre: 'Nimbu radiante',
    icono: '💧',
    descripcion: 'La forma evolucionada de Nimbu: branquias coralinas más luminosas y un manto de agua que lo protege.',
    companero: true,
    jefe: false,
    nivelBase: 10,
    nivelFijo: false,
    habitat: 'agua',
    tipo: 'acuatico',
    morfologia: 'ligera',
    arquetipo: 'equilibrado',
    elementos: ['agua'],
    base: { vitalidad: 30, fuerza: 10, agilidad: 14, resistencia: 12, inteligencia: 13 },
    crecimiento: { vitalidad: 3.9, fuerza: 1.5, agilidad: 1.9, resistencia: 1.7, inteligencia: 1.7 },
    habilidades: ['golpe_basico', 'pulso_bruma', 'velo_bruma', 'chorro'],
    sprite: 'assets/criaturas/nimbu_evo/manifest.json',
    retrato: 'assets/criaturas/nimbu_evo/retrato.webp',
    retratoFeliz: 'assets/criaturas/nimbu_evo/retrato_feliz.webp',
    avatar: 'assets/criaturas/nimbu_evo/avatar.webp',
    retratoRespaldo: 'assets/criaturas/nimbu/retrato.webp',
    avatarRespaldo: 'assets/criaturas/nimbu/avatar.webp',
    evolucionaDe: 'nimbu',
    esEvolucion: true,
  },
  // Segunda evolución de Nimbu (nivel 30 + Poción de evolución alta acuática):
  // tercera forma de la cadena, madura y peligrosa (cresta dorsal, aletas
  // acuáticas, cola bifurcada y colmillos con la boca abierta). Recursos
  // propios en assets/criaturas/nimbu_evo2/: manifest v2 con 26 animaciones
  // (287 PNG: compañero, mapa y combate frontal/trasero), retrato.webp,
  // retrato_feliz.webp y avatar.webp. Los respaldos apuntan a la forma anterior.
  nimbu_evo2: {
    id: 'nimbu_evo2',
    nombre: 'Nimbu abisal',
    icono: '🌊',
    descripcion: 'Tercera forma de Nimbu: silueta madura y peligrosa, con cresta dorsal, aletas acuáticas, cola bifurcada y colmillos discretos.',
    companero: true,
    jefe: false,
    nivelBase: 30,
    nivelFijo: false,
    habitat: 'agua',
    tipo: 'acuatico',
    morfologia: 'ligera',
    arquetipo: 'equilibrado',
    elementos: ['agua'],
    base: { vitalidad: 38, fuerza: 13, agilidad: 17, resistencia: 15, inteligencia: 16 },
    crecimiento: { vitalidad: 4.5, fuerza: 1.8, agilidad: 2.2, resistencia: 2.0, inteligencia: 2.0 },
    habilidades: ['golpe_basico', 'pulso_bruma', 'velo_bruma', 'chorro'],
    sprite: 'assets/criaturas/nimbu_evo2/manifest.json',
    retrato: 'assets/criaturas/nimbu_evo2/retrato.webp',
    retratoFeliz: 'assets/criaturas/nimbu_evo2/retrato_feliz.webp',
    avatar: 'assets/criaturas/nimbu_evo2/avatar.webp',
    retratoRespaldo: 'assets/criaturas/nimbu_evo/retrato.webp',
    avatarRespaldo: 'assets/criaturas/nimbu_evo/avatar.webp',
    evolucionaDe: 'nimbu_evo',
    esEvolucion: true,
  },
  // Evolución final de Nimbu (nivel 60 + Poción de evolución final acuática):
  // forma feroz de agua y hielo, con cristales gélidos. Recursos propios en
  // assets/criaturas/nimbu_evo_final/: manifest v3 con 26 animaciones
  // (287 PNG: compañero, mapa y combate frontal/trasero; incluye atlas de
  // revisión que el juego no usa), retrato.webp, retrato_feliz.webp y
  // avatar.webp. Los respaldos apuntan a la forma anterior.
  nimbu_evo_final: {
    id: 'nimbu_evo_final',
    nombre: 'Nimbu glacial',
    icono: '❄️',
    descripcion: 'Evolución final feroz de Nimbu: agua y hielo en estado puro, con cristales gélidos y una determinación inquebrantable.',
    companero: true,
    jefe: false,
    nivelBase: 60,
    nivelFijo: false,
    habitat: 'agua',
    tipo: 'acuatico',
    morfologia: 'ligera',
    arquetipo: 'equilibrado',
    elementos: ['agua'],
    base: { vitalidad: 48, fuerza: 17, agilidad: 20, resistencia: 19, inteligencia: 20 },
    crecimiento: { vitalidad: 5.2, fuerza: 2.2, agilidad: 2.5, resistencia: 2.4, inteligencia: 2.4 },
    habilidades: ['golpe_basico', 'pulso_bruma', 'velo_bruma', 'chorro'],
    sprite: 'assets/criaturas/nimbu_evo_final/manifest.json',
    retrato: 'assets/criaturas/nimbu_evo_final/retrato.webp',
    retratoFeliz: 'assets/criaturas/nimbu_evo_final/retrato_feliz.webp',
    avatar: 'assets/criaturas/nimbu_evo_final/avatar.webp',
    retratoRespaldo: 'assets/criaturas/nimbu_evo2/retrato.webp',
    avatarRespaldo: 'assets/criaturas/nimbu_evo2/avatar.webp',
    evolucionaDe: 'nimbu_evo2',
    esEvolucion: true,
    esEvolucionFinal: true,
  },
  vorak: {
    id: 'vorak',
    nombre: 'Vorak',
    icono: '👹',
    descripcion: 'Demonio de bajo nivel: agresivo, sucio y sin técnica refinada; mucha presión física y estados alterados.',
    companero: false,
    jefe: false,
    nivelBase: 1,
    nivelFijo: false,
    // Sustituye a Brizal conservando hábitat, tipo, morfología, arquetipo,
    // estadísticas y crecimiento para no alterar el balance.
    habitat: 'pradera',
    tipo: 'volatil',
    morfologia: 'muy_ligera',
    arquetipo: 'control',
    elementos: ['sombra'],
    base: { vitalidad: 18, fuerza: 6, agilidad: 13, resistencia: 7, inteligencia: 9 },
    crecimiento: { vitalidad: 2.8, fuerza: 1.0, agilidad: 1.9, resistencia: 1.2, inteligencia: 1.4 },
    habilidades: ['golpe_basico', 'saliva_corrosiva', 'laceracion', 'cargar_a_ciegas', 'ansia_del_abismo'],
    retrato: 'assets/criaturas/vorak/retrato.webp',
    avatar: 'assets/criaturas/vorak/avatar.webp',
    // avatar.webp es un primer plano que toca los bordes del archivo: el pin usa el retrato completo.
    avatarPin: 'assets/criaturas/vorak/retrato.webp',
    combate: 'assets/criaturas/vorak/combate.webp',
    zonasRespawn: ['barranco_de_la_sombra', 'masia_de_la_pea'],
    frecuencia: { dia: 'baja', noche: 'alta' },
  },
  rocadrilo: {
    id: 'rocadrilo',
    nombre: 'Rocadrilo',
    icono: '🐊',
    descripcion: 'Cocodrilo de piedra de las riberas rocosas; lento y resistente.',
    companero: false,
    jefe: false,
    nivelBase: 1,
    nivelFijo: false,
    habitat: 'roca',
    tipo: 'terrestre',
    morfologia: 'pesada',
    arquetipo: 'tanque',
    elementos: ['roca'],
    base: { vitalidad: 26, fuerza: 10, agilidad: 6, resistencia: 14, inteligencia: 5 },
    crecimiento: { vitalidad: 4.0, fuerza: 1.6, agilidad: 0.9, resistencia: 2.0, inteligencia: 0.7 },
    habilidades: ['golpe_basico', 'roquedo', 'mordisco'],
  },
  mopi: {
    id: 'mopi',
    nombre: 'Mopi',
    icono: '🐡',
    descripcion: 'Criatura acuática triste y adorablemente furiosa: defensiva, explosiva y caprichosa en rabieta.',
    companero: false,
    jefe: false,
    nivelBase: 1,
    nivelFijo: false,
    // Sustituye a Ondrino conservando hábitat, tipo, morfología, arquetipo,
    // estadísticas y crecimiento para no alterar el balance.
    habitat: 'agua',
    tipo: 'acuatico',
    morfologia: 'mediana',
    arquetipo: 'veneno',
    elementos: ['agua'],
    base: { vitalidad: 20, fuerza: 8, agilidad: 10, resistencia: 9, inteligencia: 10 },
    crecimiento: { vitalidad: 3.2, fuerza: 1.2, agilidad: 1.4, resistencia: 1.4, inteligencia: 1.5 },
    habilidades: ['golpe_basico', 'charco_de_consuelo', 'puchero_presurizado', 'punos_de_pataleta', 'marea_de_berrinche'],
    retrato: 'assets/criaturas/mopi/retrato.webp',
    avatar: 'assets/criaturas/mopi/avatar.webp',
    // avatar.webp es un primer plano de la cara que toca los bordes del archivo:
    // en un pin circular se veía recortada. El pin usa el retrato completo.
    avatarPin: 'assets/criaturas/mopi/retrato.webp',
    combate: 'assets/criaturas/mopi/combate.webp',
    zonasRespawn: ['ribera_acequia_mayor', 'balsa_del_azud'],
    frecuencia: { dia: 'alta', noche: 'media-alta' },
  },
  nerumi: {
    id: 'nerumi',
    nombre: 'Nerumi',
    icono: '💎',
    descripcion: 'Roedor cristalino de las profundidades: preciso, disciplinado y táctico en combate.',
    companero: false,
    jefe: false,
    nivelBase: 1,
    nivelFijo: false,
    // Sustituye a Cervalto conservando hábitat, tipo, morfología, arquetipo,
    // estadísticas y crecimiento para no alterar el balance.
    habitat: 'montana',
    tipo: 'terrestre',
    morfologia: 'ligera',
    arquetipo: 'agresivo',
    elementos: ['cristal'],
    base: { vitalidad: 21, fuerza: 11, agilidad: 12, resistencia: 8, inteligencia: 7 },
    crecimiento: { vitalidad: 3.2, fuerza: 1.8, agilidad: 1.7, resistencia: 1.2, inteligencia: 1.0 },
    habilidades: ['golpe_basico', 'bigotes_de_sonda', 'estocada_de_rubi', 'refraccion_abisal', 'lluvia_de_esquirlas'],
    retrato: 'assets/criaturas/nerumi/retrato.webp',
    avatar: 'assets/criaturas/nerumi/avatar.webp',
    // avatar.webp es un primer plano que toca los bordes del archivo: el pin usa el retrato completo.
    avatarPin: 'assets/criaturas/nerumi/retrato.webp',
    combate: 'assets/criaturas/nerumi/combate.webp',
    zonasRespawn: ['senda_rodanas', 'pedrera_del_viento'],
    frecuencia: { dia: 'baja-media', noche: 'alta' },
  },
  pedregol: {
    id: 'pedregol',
    nombre: 'Pedregol',
    icono: '🪨',
    descripcion: 'Colosal de piedra; aplasta lentamente todo lo que pisó.',
    companero: false,
    jefe: false,
    nivelBase: 1,
    nivelFijo: false,
    habitat: 'roca',
    tipo: 'terrestre',
    morfologia: 'colosal',
    arquetipo: 'tanque',
    elementos: ['roca'],
    base: { vitalidad: 30, fuerza: 12, agilidad: 4, resistencia: 16, inteligencia: 5 },
    crecimiento: { vitalidad: 4.6, fuerza: 1.8, agilidad: 0.7, resistencia: 2.2, inteligencia: 0.7 },
    habilidades: ['golpe_basico', 'roquedo', 'aplastar'],
  },
  ascuin: {
    id: 'ascuin',
    nombre: 'Ascuín',
    icono: '🔥',
    descripcion: 'Ascuas con patas; su contacto deja quemaduras.',
    companero: false,
    jefe: false,
    nivelBase: 1,
    nivelFijo: false,
    habitat: 'fuego',
    morfologia: 'mediana',
    tipo: 'terrestre',
    arquetipo: 'quemadura',
    elementos: ['fuego'],
    base: { vitalidad: 20, fuerza: 11, agilidad: 9, resistencia: 9, inteligencia: 8 },
    crecimiento: { vitalidad: 3.2, fuerza: 1.7, agilidad: 1.3, resistencia: 1.3, inteligencia: 1.2 },
    habilidades: ['golpe_basico', 'brasas', 'ascuas'],
  },
  ignis: {
    id: 'ignis',
    nombre: 'Ignis',
    icono: '🐉',
    descripcion: 'Jefe. Nivel 85, no se debilita. Mecánicas por fases.',
    companero: false,
    jefe: true,
    nivelBase: 85,
    nivelFijo: true,
    habitat: 'fuego',
    morfologia: 'mediana',
    tipo: 'terrestre',
    arquetipo: 'agresivo',
    elementos: ['fuego'],
    base: { vitalidad: 40, fuerza: 18, agilidad: 14, resistencia: 16, inteligencia: 14 },
    crecimiento: { vitalidad: 4.5, fuerza: 2.2, agilidad: 1.8, resistencia: 2.0, inteligencia: 1.8 },
    habilidades: ['golpe_basico', 'llamarada', 'incendio_persistente', 'pulso_ardiente'],
    // Mecánicas por fases según el porcentaje de vida restante.
    fases: [
      { hastaVidaPct: 1.0, multiplicadorDanio: 1.0, descripcion: 'Fuego constante' },
      { hastaVidaPct: 0.66, multiplicadorDanio: 1.15, descripcion: 'Furia creciente' },
      { hastaVidaPct: 0.33, multiplicadorDanio: 1.3, descripcion: 'Última ascua' },
    ],
  },
};

// Devuelve la especie por id; null si no existe.
export function obtenerEspecie(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(ESPECIES, id)
    ? ESPECIES[id]
    : null;
}
