// PETXANTE — geografía de Vilamarxant (datos).
// Fuente única de verdad del término municipal: límites, contorno simplificado
// y zonas de hábitat reales (agua, montaña, roca, pradera y secano).
// Procedencia: límite administrativo de OpenStreetMap (relación 344867) y
// elementos naturales del término (Riu Túria, embalses, barrancos, cimas de
// la Rodana, bosques y secanos) consultados vía Overpass el 2026-12-19.
// Las coordenadas están en [lat, lng]; el polígono se recorre en el mismo orden.

export const LIMITES_VILAMARXANT = Object.freeze({
  sur: 39.51779,
  norte: 39.60748,
  oeste: -0.72125,
  este: -0.59066,
});

// Contorno del término municipal simplificado (~90 m de tolerancia).
// Se usa para limitar el mapa, validar posiciones y dibujar la frontera.
export const POLIGONO_VILAMARXANT = Object.freeze([
  [39.55278, -0.72125],
  [39.5449, -0.71771],
  [39.53376, -0.69153],
  [39.52584, -0.65924],
  [39.52477, -0.63792],
  [39.51779, -0.60632],
  [39.56228, -0.59066],
  [39.56667, -0.59251],
  [39.56918, -0.5953],
  [39.57214, -0.60221],
  [39.57505, -0.60115],
  [39.57556, -0.60471],
  [39.57271, -0.60556],
  [39.57188, -0.61018],
  [39.57567, -0.61215],
  [39.57781, -0.61032],
  [39.57952, -0.61113],
  [39.57752, -0.61241],
  [39.58501, -0.62056],
  [39.58465, -0.62698],
  [39.58656, -0.63533],
  [39.59064, -0.64009],
  [39.59599, -0.64223],
  [39.60131, -0.64693],
  [39.59792, -0.65897],
  [39.60164, -0.66207],
  [39.60231, -0.66634],
  [39.60748, -0.67394],
  [39.60537, -0.67901],
  [39.60706, -0.68953],
  [39.60605, -0.69155],
  [39.60221, -0.69052],
  [39.60048, -0.69465],
  [39.58737, -0.69707],
  [39.5817, -0.69995],
  [39.57158, -0.70929],
  [39.56554, -0.7183],
  [39.56028, -0.71791],
]);

// ¿Está el punto (lat, lng) dentro del término municipal? Ray casting.
export function enVilamarxant(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return false;
  let dentro = false;
  const n = POLIGONO_VILAMARXANT.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [yi, xi] = POLIGONO_VILAMARXANT[i];
    const [yj, xj] = POLIGONO_VILAMARXANT[j];
    if (yi > la !== yj > la && ln < ((xj - xi) * (la - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

// Zonas de hábitat: cada una es un disco (centro y radio en metros) apoyado en
// un elemento real del término. Las criaturas se generan dentro de estos discos
// (y siempre dentro del término municipal), nunca en el casco urbano al azar.
export const ZONAS_HABITAT = Object.freeze([
  // Agua: Riu Túria, embalses, balsas y barrancos.
  { id: 'rio_turia_poniente', habitat: 'agua', nombre: 'Riu Túria (poniente)', lat: 39.5824, lng: -0.6716, radioM: 380 },
  { id: 'rio_turia_centro', habitat: 'agua', nombre: 'Riu Túria (centro)', lat: 39.578, lng: -0.64, radioM: 320 },
  { id: 'rio_turia_este', habitat: 'agua', nombre: 'Riu Túria (este)', lat: 39.5715, lng: -0.6145, radioM: 230 },
  { id: 'rio_turia_salida', habitat: 'agua', nombre: 'Riu Túria (salida)', lat: 39.5635, lng: -0.598, radioM: 220 },
  { id: 'embalse_norte', habitat: 'agua', nombre: 'Embalse del norte', lat: 39.597, lng: -0.6545, radioM: 300 },
  { id: 'balsa_la_pea', habitat: 'agua', nombre: 'Balsa de La Pea', lat: 39.6049, lng: -0.6795, radioM: 150 },
  { id: 'balsas_este', habitat: 'agua', nombre: 'Balsas del este', lat: 39.545, lng: -0.5995, radioM: 300 },
  { id: 'bassa_barreta', habitat: 'agua', nombre: 'Bassa de Barreta', lat: 39.5387, lng: -0.6181, radioM: 170 },
  { id: 'embalse_oeste', habitat: 'agua', nombre: 'Embalse del oeste', lat: 39.5665, lng: -0.713, radioM: 150 },
  { id: 'balsa_sur', habitat: 'agua', nombre: 'Balsa del sur', lat: 39.5317, lng: -0.6279, radioM: 150 },
  { id: 'barranc_monxolina', habitat: 'agua', nombre: 'Barranc de la Monxolina', lat: 39.558, lng: -0.605, radioM: 210 },
  { id: 'barranc_teulada', habitat: 'agua', nombre: 'Barranc de Teulada', lat: 39.5653, lng: -0.6583, radioM: 180 },
  { id: 'ribera_acequia_mayor', habitat: 'agua', nombre: 'Ribera de la Acequia Mayor', lat: 39.5755, lng: -0.6265, radioM: 190 },
  { id: 'balsa_del_azud', habitat: 'agua', nombre: 'Balsa del Azud', lat: 39.5795, lng: -0.646, radioM: 160 },

  // Montaña: cimas y laderas de la Rodana y el resto de alturas del término.
  { id: 'la_rodana', habitat: 'montana', nombre: 'La Rodana', lat: 39.5429, lng: -0.6264, radioM: 480 },
  { id: 'la_rodana_del_pic', habitat: 'montana', nombre: 'La Rodana del Pic', lat: 39.5418, lng: -0.6078, radioM: 340 },
  { id: 'la_rodaneta_blanca', habitat: 'montana', nombre: 'La Rodaneta Blanca', lat: 39.5488, lng: -0.6199, radioM: 250 },
  { id: 'el_para_rajos', habitat: 'montana', nombre: 'El Para-rajos', lat: 39.5468, lng: -0.7052, radioM: 340 },
  { id: 'pic_de_l_aguila', habitat: 'montana', nombre: "Pic de l'Àguila", lat: 39.5317, lng: -0.6022, radioM: 300 },
  { id: 'alt_de_corbella', habitat: 'montana', nombre: 'Alt de Corbella', lat: 39.5389, lng: -0.6924, radioM: 300 },
  { id: 'senda_rodanas', habitat: 'montana', nombre: 'Senda de las Rodanas', lat: 39.5525, lng: -0.6265, radioM: 240 },
  { id: 'pedrera_del_viento', habitat: 'montana', nombre: 'Pedrera del Viento', lat: 39.5345, lng: -0.615, radioM: 220 },

  // Roca: peñascos y riberas pedregosas.
  { id: 'la_ferradura', habitat: 'roca', nombre: 'La Ferradura', lat: 39.5469, lng: -0.6037, radioM: 230 },
  { id: 'mollo_crusso', habitat: 'roca', nombre: 'Molló Crussó', lat: 39.5649, lng: -0.61, radioM: 200 },
  { id: 'penyetes_del_turia', habitat: 'roca', nombre: 'Penyetes del Túria', lat: 39.5715, lng: -0.6125, radioM: 160 },

  // Pradera: huertas, campos y plans con hierba.
  { id: 'plans_oest', habitat: 'pradera', nombre: 'Plans de poniente', lat: 39.565, lng: -0.695, radioM: 380 },
  { id: 'horta_sud', habitat: 'pradera', nombre: 'Horta del sur', lat: 39.558, lng: -0.665, radioM: 320 },
  { id: 'horta_centre', habitat: 'pradera', nombre: 'Horta del centro', lat: 39.56, lng: -0.632, radioM: 300 },
  { id: 'horta_est', habitat: 'pradera', nombre: 'Horta del este', lat: 39.5605, lng: -0.61, radioM: 240 },
  { id: 'plans_nord', habitat: 'pradera', nombre: 'Plans del norte', lat: 39.59, lng: -0.655, radioM: 260 },
  { id: 'plans_oest_nord', habitat: 'pradera', nombre: 'Plans del noroeste', lat: 39.578, lng: -0.684, radioM: 230 },
  { id: 'barranco_de_la_sombra', habitat: 'pradera', nombre: 'Barranco de la Sombra', lat: 39.575, lng: -0.69, radioM: 200 },
  { id: 'masia_de_la_pea', habitat: 'pradera', nombre: 'Masía de la Pea', lat: 39.604, lng: -0.675, radioM: 180 },

  // Secano y brasas: matorral seco y laderas soleadas.
  { id: 'secanos_del_este', habitat: 'fuego', nombre: 'Secanos del este', lat: 39.5543, lng: -0.596, radioM: 190 },
  { id: 'barranc_rocos', habitat: 'fuego', nombre: 'Barranc rocoso', lat: 39.5312, lng: -0.6241, radioM: 170 },
].map((z) => Object.freeze(z)));

// Reparto diario de criaturas por hábitat (suma 1). El número de criaturas de
// cada hábitat se calcula por reparto de restos mayores en encuentros.js.
export const PESOS_HABITAT = Object.freeze({
  agua: 0.22,
  montana: 0.28,
  roca: 0.1,
  pradera: 0.34,
  fuego: 0.06,
});

// Especies salvajes por hábitat (id, peso relativo). Todas son criaturas de
// prueba salvo que se indique lo contrario; Nimbu es el compañero inicial.
export const ESPECIES_POR_HABITAT = Object.freeze({
  agua: [
    ['mopi', 0.85],
    ['rocadrilo', 0.15],
  ],
  montana: [
    ['nerumi', 0.6],
    ['pedregol', 0.25],
    ['rocadrilo', 0.15],
  ],
  roca: [
    ['rocadrilo', 0.65],
    ['pedregol', 0.35],
  ],
  pradera: [
    ['vorak', 0.8],
    ['nerumi', 0.2],
  ],
  fuego: [['ascuin', 1]],
  bruma: [['vorak', 1]],
});

export function zonasDeHabitat(habitat) {
  return ZONAS_HABITAT.filter((z) => z.habitat === habitat);
}

export function obtenerZona(id) {
  return ZONAS_HABITAT.find((z) => z.id === id) || null;
}
