// PETXANTE — simulación de balance (Node, sin navegador).
// Ejecutar con: npm run balance   (node pruebas/simulacion_balance.mjs)
//
// 1) Nimbu contra los 7 arquetipos a niveles 1, 10, 25, 45, 70, 90 y 100.
// 2) Ignis (nivel fijo 85) contra Nimbu 80–90 con y sin equipo completo.
//
// Cada combate usa el motor real (simularCombate → ejecutarTurno →
// decisionIA en ambos lados, con obediencia incluida). Las cifras son
// orientativas: sirven para detectar desequilibrios, no son una promesa.

import { crearRng } from '../js/nucleo/util.js';
import { ARQUETIPOS, ORDEN_ARQUETIPOS } from '../js/datos/arquetipos.js';
import { calcularAtributosEfectivos } from '../js/motor/atributos.js';
import { calcularVelocidad } from '../js/motor/velocidad.js';
import { simularCombate } from '../js/motor/combate.js';
import { ESPECIES } from '../js/datos/especies.js';

// ---------- Configuración ----------

const NIVELES = [1, 10, 25, 45, 70, 90, 100];
const NIVELES_IGNIS = [80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90];
const REPETICIONES = 300;
const REPETICIONES_IGNIS = 200;
const SEMILLA = 20261219;

// Especie base para aislar el efecto del arquetipo (se sobrescribe el arquetipo).
const ESPECIE_ENEMIGO = 'rocadrilo';

const EQUIPO_COMPLETO = [
  'casco_cuero',
  'coraza_peregrino',
  'botas_ligeras',
  'amuleto_bruma',
  'vara_peregrina',
  'anillo_musgo',
];

const entrenamientoPara = (nivel) => Math.min(10, Math.floor(nivel / 10));

// ---------- Utilidades ----------

function porcentaje(parte, total) {
  return total ? Math.round((parte / total) * 100) : 0;
}

function simularSerie(aliadoBase, enemigoBase, veces, semilla) {
  const rng = crearRng(semilla);
  let victorias = 0;
  let derrotas = 0;
  let otros = 0;
  let turnos = 0;
  let saludRestante = 0;

  for (let i = 0; i < veces; i++) {
    const combate = simularCombate({ aliado: { ...aliadoBase }, enemigo: { ...enemigoBase }, rng });
    if (combate.resultado === 'victoria') {
      victorias += 1;
      if (combate.aliado.salud > 0) saludRestante += combate.aliado.salud / combate.aliado.saludMax;
    } else if (combate.resultado === 'derrota') {
      derrotas += 1;
    } else {
      otros += 1;
    }
    turnos += combate.turno;
  }

  return {
    victorias,
    derrotas,
    otros,
    tasa: porcentaje(victorias, veces),
    turnosMedios: Number((turnos / veces).toFixed(1)),
    saludMediaPct: victorias ? Math.round((saludRestante / victorias) * 100) : 0,
  };
}

function tabla(cabeceras, filas, anchos) {
  const linea = (valores) => valores.map((v, i) => String(v).padStart(anchos[i])).join(' | ');
  console.log(linea(cabeceras));
  console.log(anchos.map((a) => '─'.repeat(a)).join('─┼─'));
  for (const fila of filas) console.log(linea(fila));
}

// ---------- 1) Nimbu vs 7 arquetipos ----------

console.log('PETXANTE — Simulación de balance');
console.log(`Semilla ${SEMILLA} · ${REPETICIONES} combates por celda · enemigo base: ${ESPECIE_ENEMIGO} (arquetipo sobrescrito)`);
console.log('Nimbu: entrenamiento = floor(nivel/10), obediencia inicial, IA en ambos lados.');

console.log('\n1) Tasa de victoria de Nimbu CON equipo completo (%)');
const cabeceras = ['Nivel', ...ORDEN_ARQUETIPOS.map((id) => ARQUETIPOS[id].nombre), 'Turnos'];
const anchos = [6, ...ORDEN_ARQUETIPOS.map(() => 10), 7];
const filasConEquipo = [];

for (const nivel of NIVELES) {
  const aliado = {
    especie: 'nimbu',
    nivel,
    entrenamiento: entrenamientoPara(nivel),
    equipo: EQUIPO_COMPLETO,
  };
  const fila = [nivel];
  let sumTurnos = 0;
  for (const id of ORDEN_ARQUETIPOS) {
    const enemigo = { especie: ESPECIE_ENEMIGO, nivel, arquetipo: id };
    const r = simularSerie(aliado, enemigo, REPETICIONES, SEMILLA + nivel * 31 + id.length);
    fila.push(`${r.tasa}%`);
    sumTurnos += r.turnosMedios;
  }
  fila.push((sumTurnos / ORDEN_ARQUETIPOS.length).toFixed(1));
  filasConEquipo.push(fila);
}
tabla(cabeceras, filasConEquipo, anchos);

console.log('\n   Detalle por nivel (con equipo): salud media restante tras ganar y turnos');
for (const nivel of NIVELES) {
  const aliado = { especie: 'nimbu', nivel, entrenamiento: entrenamientoPara(nivel), equipo: EQUIPO_COMPLETO };
  const partes = ORDEN_ARQUETIPOS.map((id) => {
    const r = simularSerie(aliado, { especie: ESPECIE_ENEMIGO, nivel, arquetipo: id }, REPETICIONES, SEMILLA + nivel * 31 + id.length);
    return `${id}:${r.tasa}%/${r.turnosMedios}t`;
  });
  console.log(`   N${String(nivel).padStart(3)} ${partes.join('  ')}`);
}

console.log('\n2) Tasa de victoria de Nimbu SIN equipo (%)');
const filasSinEquipo = [];
for (const nivel of NIVELES) {
  const aliado = { especie: 'nimbu', nivel, entrenamiento: entrenamientoPara(nivel), equipo: {} };
  const fila = [nivel];
  let suma = 0;
  for (const id of ORDEN_ARQUETIPOS) {
    const enemigo = { especie: ESPECIE_ENEMIGO, nivel, arquetipo: id };
    const r = simularSerie(aliado, enemigo, REPETICIONES, SEMILLA + 1000 + nivel * 31 + id.length);
    fila.push(`${r.tasa}%`);
    suma += r.tasa;
  }
  fila.push(`${Math.round(suma / ORDEN_ARQUETIPOS.length)}%`);
  filasSinEquipo.push(fila);
}
tabla([...cabeceras.slice(0, -1), 'Media'], filasSinEquipo, anchos);

// ---------- 3) Ignis ----------

console.log('\n3) Ignis (nivel 85) contra Nimbu 80–90 — tasa de victoria de Nimbu (%)');
const filasIgnis = [];
for (const nivel of NIVELES_IGNIS) {
  const base = { especie: 'nimbu', nivel, entrenamiento: 10 };
  const sinEquipo = simularSerie(base, { especie: 'ignis' }, REPETICIONES_IGNIS, SEMILLA + 5000 + nivel);
  const conEquipo = simularSerie({ ...base, equipo: EQUIPO_COMPLETO }, { especie: 'ignis' }, REPETICIONES_IGNIS, SEMILLA + 6000 + nivel);
  filasIgnis.push([
    nivel,
    `${sinEquipo.tasa}%`,
    `${sinEquipo.turnosMedios}`,
    `${conEquipo.tasa}%`,
    `${conEquipo.turnosMedios}`,
    `${conEquipo.saludMediaPct}%`,
  ]);
}
tabla(
  ['Nimbu', 'Sin equipo', 'Turnos', 'Con equipo', 'Turnos', 'Salud al ganar'],
  filasIgnis,
  [8, 12, 7, 12, 7, 14]
);

// ---------- 4) Ficha rápida de referencia ----------

console.log('\n4) Referencia de atributos (sin equipo)');
for (const nivel of [1, 10, 25, 45, 70, 90, 100]) {
  const b = calcularAtributosEfectivos({ especie: 'nimbu', nivel, entrenamiento: entrenamientoPara(nivel) });
  const i = calcularAtributosEfectivos({ especie: 'ignis', nivel: 85 });
  const velB = calcularVelocidad({ especie: 'nimbu', nivel, entrenamiento: entrenamientoPara(nivel) });
  console.log(
    `   Nimbu N${String(nivel).padStart(3)}: salud ${b.saludMax}, defensa ${b.defensa}, fuerza ${b.fuerza}, agilidad ${b.agilidad}, vel ${velB}`
  );
  if (nivel === 1) {
    console.log(`   Ignis  N85 : salud ${i.saludMax}, defensa ${i.defensa}, fuerza ${i.fuerza}, agilidad ${i.agilidad}, vel ${calcularVelocidad({ especie: 'ignis' })}`);
  }
}

console.log('\nArquetipos:');
for (const id of ORDEN_ARQUETIPOS) {
  const a = ARQUETIPOS[id];
  console.log(`   ${id.padEnd(12)} vida ×${a.vida}  daño ×${a.danio}  defensa ×${a.defensa}`);
}

console.log(`\nEspecies definidas: ${Object.keys(ESPECIES).join(', ')}`);
