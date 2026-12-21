// PETXANTE — iconografía de la interfaz (solo presentación).
// Centraliza emojis y nombres legibles para vistas y mapa. Las especies leen su
// icono de js/datos/especies.js (campo `icono`), de modo que al sustituir las
// criaturas de prueba por las definitivas solo hay que cambiar los datos.

import { obtenerEspecie, HABITATS } from '../datos/especies.js';
import { escaparHtml } from '../nucleo/util.js';

export const ICONO_ESPECIE_POR_DEFECTO = '🐾';

export const ICONOS_ELEMENTO = {
  normal: { icono: '💥', nombre: 'Normal' },
  planta: { icono: '🍃', nombre: 'Planta' },
  agua: { icono: '💧', nombre: 'Agua' },
  roca: { icono: '🪨', nombre: 'Roca' },
  fuego: { icono: '🔥', nombre: 'Fuego' },
  bruma: { icono: '🌫️', nombre: 'Bruma' },
  sombra: { icono: '👻', nombre: 'Sombra' },
  cristal: { icono: '💎', nombre: 'Cristal' },
  veneno: { icono: '🧪', nombre: 'Veneno' },
};

export const ICONOS_ESTADO = {
  veneno: { icono: '🧪', nombre: 'Veneno' },
  quemadura: { icono: '🔥', nombre: 'Quemadura' },
  congelacion: { icono: '❄️', nombre: 'Congelación' },
  ralentizacion: { icono: '🌀', nombre: 'Ralentización' },
  guardia: { icono: '🛡️', nombre: 'Guardia' },
  escudo: { icono: '🌫️', nombre: 'Escudo' },
  corrosion: { icono: '🧪', nombre: 'Corrosión' },
  evasion_reducida: { icono: '👁️', nombre: 'Evasión reducida' },
  sonda: { icono: '📡', nombre: 'Sonda' },
  ansia_abismo: { icono: '😈', nombre: 'Ansia del Abismo' },
  enfado: { icono: '😠', nombre: 'Enfado' },
  agotado: { icono: '😵', nombre: 'Agotado' },
};

export const ICONOS_ESPACIO = {
  cabeza: '🪖',
  parte_superior: '👕',
  parte_inferior: '👢',
  amuleto: '📿',
  arma: '🪄',
  accesorio: '💍',
};

export const ICONOS_OBJETO = {
  casco_cuero: '⛑️',
  coraza_peregrino: '🥋',
  botas_ligeras: '🥾',
  amuleto_bruma: '📿',
  vara_peregrina: '🪄',
  anillo_musgo: '💍',
  baya_vital: '🍓',
  elixir_energia: '🧪',
  antidoto: '💊',
  pomada_quemaduras: '🧴',
  fibra_vegetal: '🌾',
  piedra_pulida: '🪨',
  escama_ondrina: '🐟',
  ceniza_caliente: '🔥',
  musgo_luminoso: '🍀',
  bruma_cristalizada: '💎',
  helecho_de_rio: '🌿',
  raiz_de_monte: '🪵',
  pluma_de_brisa: '🪶',
  diente_vorak: '🦷',
  piel_putrida: '🧫',
  gotas_evolutivas: '💧',
  cristal_profundo: '💠',
  pocion_evolucion_baja_agua: '🧪',
  pocion_evolucion_baja_terrestre: '🧪',
  pocion_evolucion_baja_volatil: '🧪',
  pocion_evolucion_baja_eterea: '🧪',
  pocion_evolucion_alta_agua: '🧪',
  pocion_evolucion_final_agua: '🧪',
};

export const ICONOS_ATRIBUTO = {
  vitalidad: '❤️',
  fuerza: '💪',
  agilidad: '⚡',
  resistencia: '🛡️',
  inteligencia: '🧠',
  defensa: '🛡️',
  velocidad: '💨',
};

export const ICONOS_SERVICIO = {
  nido: '🏡',
  jefe: '🐉',
  tienda: '🛒',
  medico: '🏥',
};

export function iconoEspecie(especieId) {
  const especie = obtenerEspecie(especieId);
  return (especie && especie.icono) || ICONO_ESPECIE_POR_DEFECTO;
}

// Imagen de criatura con cadena de respaldo: primera ruta disponible →
// ruta alternativa (data-respaldo) → emoji de la especie. El manejador de
// error es nulo si no hay más imágenes y muestra el emoji hermano.
function mediaCriaturaHtml(fuentes, emoji, opciones = {}) {
  const { clase = '', caja = '', alt = '' } = opciones;
  const lista = [];
  for (const fuente of fuentes) {
    const ruta = typeof fuente === 'string' ? fuente.trim() : '';
    if (ruta && !lista.includes(ruta)) lista.push(ruta);
  }
  const clasesCaja = ['media-criatura', caja].filter(Boolean).map(escaparHtml).join(' ');
  const clasesImagen = ['media-criatura-img', clase].filter(Boolean).map(escaparHtml).join(' ');
  if (!lista.length) {
    return `<span class="${clasesCaja}"><span class="media-criatura-emoji" aria-hidden="true">${escaparHtml(emoji)}</span></span>`;
  }
  const [principal, respaldo = ''] = lista;
  const attrRespaldo = respaldo ? ` data-respaldo="${escaparHtml(respaldo)}"` : '';
  const onError =
    "if(this.dataset.respaldo){this.src=this.dataset.respaldo;delete this.dataset.respaldo;}else{this.hidden=true;this.nextElementSibling.hidden=false;}";
  return `<span class="${clasesCaja}"><img class="${clasesImagen}" src="${escaparHtml(principal)}" alt="${escaparHtml(
    alt
  )}" draggable="false"${attrRespaldo} onerror="${onError}"><span class="media-criatura-emoji" aria-hidden="true" hidden>${escaparHtml(
    emoji
  )}</span></span>`;
}

// Avatar circular (pin, tarjeta): avatar → avatarRespaldo → emoji.
// Con `pin: true` se prefiere `avatarPin` (encuadre propio para el pin: Mopi
// usa ahí su retrato completo; también lo usa la tarjeta de la lista) →
// avatar → avatarRespaldo → emoji.
export function avatarCriaturaHtml(especie, opciones = {}) {
  const emoji = (especie && especie.icono) || ICONO_ESPECIE_POR_DEFECTO;
  const fuentes = opciones.pin
    ? [especie && especie.avatarPin, especie && especie.avatar, especie && especie.avatarRespaldo]
    : [especie && especie.avatar, especie && especie.avatarRespaldo];
  return mediaCriaturaHtml(fuentes, emoji, {
    alt: (especie && especie.nombre) || '',
    ...opciones,
  });
}

// Retrato de ficha: retrato → retratoRespaldo → emoji.
export function retratoCriaturaHtml(especie, opciones = {}) {
  const emoji = (especie && especie.icono) || ICONO_ESPECIE_POR_DEFECTO;
  return mediaCriaturaHtml([especie && especie.retrato, especie && especie.retratoRespaldo], emoji, {
    alt: (especie && especie.nombre) || '',
    ...opciones,
  });
}

// Ilustración de arena: combate → retrato → retratoRespaldo → emoji.
export function retratoCombateHtml(especie, opciones = {}) {
  const emoji = (especie && especie.icono) || ICONO_ESPECIE_POR_DEFECTO;
  return mediaCriaturaHtml(
    [especie && especie.combate, especie && especie.retrato, especie && especie.retratoRespaldo],
    emoji,
    { alt: (especie && especie.nombre) || '', ...opciones }
  );
}

export function elementoDeEspecie(especieId) {
  const especie = obtenerEspecie(especieId);
  return (especie && especie.elementos && especie.elementos[0]) || 'normal';
}

export function iconoElemento(elemento) {
  return (ICONOS_ELEMENTO[elemento] || ICONOS_ELEMENTO.normal).icono;
}

export function nombreElemento(elemento) {
  return (ICONOS_ELEMENTO[elemento] || ICONOS_ELEMENTO.normal).nombre;
}

export function iconoObjeto(id) {
  return ICONOS_OBJETO[id] || '🎒';
}

export function iconoEspacio(espacio) {
  return ICONOS_ESPACIO[espacio] || '🎽';
}

export function nombreHabitat(id) {
  return HABITATS[id] || id || '';
}
