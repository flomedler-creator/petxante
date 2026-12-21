// PETXANTE — aprendizaje de habilidades por nivel (datos).
// Fuente única de verdad de qué habilidad puede aprender cada criatura y a
// qué nivel. El motor (js/motor/habilidades.js) convierte esto en ofertas
// cuando la criatura alcanza el nivel indicado.
//
// Regla de diseño: una oferta cada 10 niveles (10, 20, 30…). Casi todas las
// habilidades comparten el elemento principal de la criatura. El catálogo se
// amplía añadiendo entradas aquí; no hace falta tocar el motor.

export const CADA_NIVELES_APRENDIZAJE = 10;

// Si una especie define `aprendizaje` en js/datos/especies.js, se usa esa
// lista; si no, se usa la de su elemento principal.
export const APRENDIZAJE_POR_ELEMENTO = {
  agua: [
    { nivel: 10, habilidad: 'burbuja' },
    { nivel: 20, habilidad: 'torrente' },
    { nivel: 30, habilidad: 'marea_protectora' },
    { nivel: 40, habilidad: 'canto_de_lluvia' },
    { nivel: 50, habilidad: 'tsunami' },
    { nivel: 60, habilidad: 'ola_de_marea' },
  ],
  planta: [
    { nivel: 10, habilidad: 'espina_verde' },
    { nivel: 20, habilidad: 'enredadera' },
    { nivel: 30, habilidad: 'fotosintesis' },
    { nivel: 40, habilidad: 'polen_explosivo' },
  ],
  roca: [
    { nivel: 10, habilidad: 'lanza_roca' },
    { nivel: 20, habilidad: 'coraza_petrea' },
    { nivel: 30, habilidad: 'terremoto' },
    { nivel: 40, habilidad: 'avalancha' },
  ],
  fuego: [
    { nivel: 10, habilidad: 'chispa' },
    { nivel: 20, habilidad: 'colmillo_igneo' },
    { nivel: 30, habilidad: 'manto_de_llamas' },
    { nivel: 40, habilidad: 'erupcion' },
  ],
  bruma: [
    { nivel: 10, habilidad: 'golpe_brumoso' },
    { nivel: 20, habilidad: 'neblina' },
    { nivel: 30, habilidad: 'velo_espeso' },
  ],
  sombra: [
    { nivel: 10, habilidad: 'garra_sombria' },
    { nivel: 20, habilidad: 'susurro_aterrador' },
    { nivel: 30, habilidad: 'manto_sombrio' },
  ],
  normal: [
    { nivel: 10, habilidad: 'embestida' },
    { nivel: 20, habilidad: 'grito_de_guerra' },
    { nivel: 30, habilidad: 'golpe_certero' },
  ],
};
