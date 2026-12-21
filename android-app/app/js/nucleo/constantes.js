// PETXANTE — constantes globales del juego.
// Fuente única de verdad para versión, fórmulas de progresión y límites.

export const NOMBRE_JUEGO = 'PETXANTE';
export const VERSION = '0.17.0';
export const NOMBRE_VERSION = 'Ritmo de combate legible';

// Persistencia (localStorage). La clave cambia solo en migraciones mayores.
export const CLAVE_GUARDADO = 'petxante_partida_v1';
export const CLAVE_RESPALDO = 'petxante_partida_respaldo_v1';

// Progresión
export const NIVEL_MAXIMO = 100;
export const NIVEL_INICIAL = 1;
export const PUNTOS_HABILIDAD_POR_NIVEL = 1;
export const CURACION_SUBIR_NIVEL = 10;

// Nimbu / IA
export const MEMORIA_MAXIMA = 320;

// Mundo
export const VILAMARXANT = { lat: 39.5683, lng: -0.6217, zoom: 16 };
// Radio histórico de los encuentros de prueba alrededor del jugador. Los
// encuentros actuales se reparten por todo Vilamarxant (js/datos/vilamarxant.js).
export const RADIO_ENCUENTROS_M = 70;
// Número de criaturas salvajes que aparecen cada día en el término municipal.
export const NUM_ENCUENTROS = 28;
// Distancia máxima en metros para interactuar con tienda, centro médico, nido,
// jefe y criaturas. Hay que acercarse caminando hasta el punto del mapa.
export const DISTANCIA_INTERACCION_M = 20;

// Fórmula de experiencia del documento maestro:
//   XP(n) = 120 + 35n + 5n^1.30
// Es la experiencia necesaria para pasar del nivel n al nivel n+1.
export function xpParaSiguienteNivel(nivel) {
  const n = Math.max(1, Math.floor(nivel));
  return Math.round(120 + 35 * n + 5 * Math.pow(n, 1.3));
}

// Experiencia acumulada necesaria para llegar desde el nivel 1 hasta `nivel`.
export function xpAcumuladaHasta(nivel) {
  let total = 0;
  for (let n = 1; n < nivel; n++) total += xpParaSiguienteNivel(n);
  return total;
}

// Formato de números con separador de miles español (1.234).
export function formatearNumero(n) {
  const valor = Math.round(Number(n) || 0);
  return String(valor).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
