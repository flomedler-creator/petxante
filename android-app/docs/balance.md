# PETXANTE 0.17.0 — Balance (línea base)

Estado: **línea base registrada, ajuste fino pendiente**. Las especies actuales son de prueba y
se sustituirán por las definitivas; estos números sirven para comparar versiones futuras.
La simulación usa **Nimbu base** (sin Nimbu radiante ni habilidades aprendidas).

## Cómo repetir la simulación

```bash
cd C:\Users\Usuario\Desktop\PETXANTE
npm run balance
```

- Semilla fija `20261219`, 300 combates por celda.
- Enemigo base: rocadrilo con el arquetipo sobrescrito (7 arquetipos).
- Nimbu: entrenamiento = `floor(nivel/10)`, obediencia inicial, IA en ambos lados.
- Niveles simulados: 1, 10, 25, 45, 70, 90 y 100.

## 1. Nimbu CON equipo completo — tasa de victoria (%)

| Nivel | Tanque | Agresivo | Veneno | Quemadura | Control | Congelación | Equilibrado | Turnos |
|---|---|---|---|---|---|---|---|---|
| 1 | 84 | 76 | 70 | 46 | 90 | 80 | 69 | 1,9 |
| 10 | 95 | 20 | 74 | 37 | 93 | 83 | 51 | 4,3 |
| 25 | 85 | 5 | 51 | 15 | 83 | 67 | 34 | 5,6 |
| 45 | 80 | 5 | 62 | 16 | 77 | 46 | 34 | 6,1 |
| 70 | 82 | 2 | 56 | 19 | 77 | 45 | 37 | 6,4 |
| 90 | 78 | 3 | 46 | 16 | 81 | 47 | 36 | 6,6 |
| 100 | 83 | 3 | 48 | 17 | 81 | 47 | 27 | 6,6 |

Equipo completo = los 6 objetos de `js/datos/objetos.js` con sus `bonos` y `bonosPct`
(casco de cuero, coraza de peregrino, botas ligeras, amuleto de bruma, vara de peregrino y
anillo de musgo).

## 2. Nimbu SIN equipo — tasa de victoria (%)

| Nivel | Tanque | Agresivo | Veneno | Quemadura | Control | Congelación | Equilibrado | Media |
|---|---|---|---|---|---|---|---|---|
| 1 | 14 | 42 | 17 | 18 | 28 | 19 | 14 | 22 |
| 10 | 45 | 10 | 31 | 6 | 47 | 30 | 18 | 27 |
| 25 | 30 | 1 | 28 | 6 | 39 | 13 | 12 | 18 |
| 45 | 39 | 2 | 21 | 7 | 34 | 21 | 11 | 19 |
| 70 | 43 | 2 | 24 | 7 | 49 | 28 | 11 | 23 |
| 90 | 44 | 0 | 28 | 4 | 43 | 24 | 13 | 22 |
| 100 | 47 | 1 | 32 | 4 | 40 | 24 | 11 | 23 |

## 3. Ignis (nivel 85) vs Nimbu 80–90

| Nimbu | Sin equipo | Turnos | Con equipo | Turnos |
|---|---|---|---|---|
| 80 | 0 % | 2,4 | 0 % | 2,3 |
| 81 | 0 % | 2,4 | 1 % | 2,4 |
| 82 | 0 % | 2,4 | 1 % | 2,4 |
| 83 | 1 % | 2,4 | 1 % | 2,4 |
| 84 | 0 % | 2,3 | 1 % | 2,3 |
| 85 | 1 % | 2,4 | 1 % | 2,3 |
| 86 | 0 % | 2,3 | 1 % | 2,4 |
| 87 | 0 % | 2,4 | 1 % | 2,4 |
| 88 | 1 % | 2,3 | 1 % | 2,3 |
| 89 | 1 % | 2,4 | 2 % | 2,5 |
| 90 | 1 % | 2,3 | 0 % | 2,4 |

Ignis derrota a Nimbu en ~2,3–2,5 turnos. **Pendiente de ajuste**: el diseño pide que Nimbu
80–90 pueda ganarle con equipo y estrategia (objetivo orientativo: ~5–15 % a 80, 20–30 % a 85,
40–50 % a 90). El retoque de Ignis y de las especies de prueba se pospone hasta tener las
especies definitivas.

## 4. Puntos de referencia de atributos (sin equipo)

| Nimbu | Salud | Defensa | Fuerza | Agilidad | Velocidad |
|---|---|---|---|---|---|
| N 1 | 24 | 10 | 8 | 12 | 12,96 |
| N 10 | 145 | 25 | 21 | 28 | 31,74 |
| N 25 | 346 | 48 | 41 | 54 | 61,32 |
| N 45 | 614 | 80 | 69 | 89 | 102,12 |
| N 70 | 949 | 121 | 105 | 133 | 154,14 |
| N 90 | 1217 | 153 | 133 | 168 | 194,94 |
| N 100 | 1351 | 169 | 147 | 185 | 214,80 |

Ignis N85: salud 1208, defensa 132, fuerza 203, agilidad 165, velocidad 14 (arquetipo
agresivo ×1,48 al daño; fases ×1,0 / ×1,15 / ×1,3).

Las velocidades son las del motor actual (incluyen el modificador de tipo de la especie).

## 5. Observaciones de diseño detectadas (para decidir con las especies definitivas)

1. **Obediencia inicial (efectiva 44)**: la probabilidad de obedecer una orden es ~0,44; dos
   órdenes iguales seguidas se cumplen ambas con probabilidad ~0,18. En los primeros combates
   esto hace que Nimbu dude (pierde el turno) o actúe por su cuenta con mucha frecuencia.
   No es un fallo: es el modelo de 5 dimensiones funcionando. Conviene revisar si el arranque
   debe ser más indulgente o si se enseña al jugador a entrenar obediencia.
2. **Arquetipo agresivo**: con el multiplicador ×1,48 al daño, las tasas de victoria con equipo
   caen al 2–20 % a partir del nivel 10. Es el arquetipo más duro; revisar cuando estén las
   especies definitivas.
3. **Daño de arquetipo y fases**: Ignis aplica ×1,48 (arquetipo) y luego ×1,15 / ×1,3 por fase
   antes de restar la mitigación (defensa ×0,55 + resistencia ×0,25).
4. **Evolución y habilidades fuera de la simulación**: las formas evolucionadas de Nimbu
   (`nimbu_evo`, `nimbu_evo2` y `nimbu_evo_final`) y las habilidades aprendidas todavía no se
   incluyen en la matriz; conviene ampliar la simulación cuando se ajuste el balance definitivo.

## 6. Cambios de balance ya aplicados en el motor

- Multiplicador de arquetipo (`danio`) aplicado en `calcularDanio` (antes no se usaba).
- `bonosPctEquipo` en `js/motor/atributos.js` y `bonosPct` en los 6 objetos de equipo.
- Renombrado Brumel → Nimbu en la simulación y en las etiquetas; la salida actual muestra
  `Nimbu N...` y las especies definidas (incluidas las cuatro formas de Nimbu).
- La simulación se ejecuta sin errores y las 159 pruebas del motor están en verde (0.17.0).
- La 0.16.0 no cambia cifras de combate, especies ni entrenamiento: solo añade efectos
  estructurados en el registro, pronóstico puro para las cartas, su efecto visible y los números
  flotantes de combate, por lo que la matriz de balance es idéntica a la de 0.15.0.
- La 0.17.0 tampoco cambia cifras de combate, especies ni entrenamiento: solo ajusta el ritmo de
  reproducción del turno en la vista (pasos, bloqueo de entrada, flotantes de 2,4 s), por lo que
  la matriz de balance sigue siendo idéntica a la de 0.15.0.
