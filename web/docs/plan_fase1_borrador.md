# Fase 1 — plan de ejecución (BORRADOR, sin implementar)

> Estado: **no se ha modificado ningún archivo de código**. La línea base sigue en 0.17.0,
> esquema v3 y 159 pruebas en verde. Este documento resume la lectura del código actual y las
> decisiones concretas para ejecutar la Fase 1 en la siguiente sesión sin releer todo.

## 1. Mapa exacto del código actual (0.17.0)

- `js/nucleo/constantes.js`: `VERSION = '0.17.0'`, `NIVEL_MAXIMO = 100`, `PUNTOS_HABILIDAD_POR_NIVEL = 1`,
  `CURACION_SUBIR_NIVEL = 10`, `formatearNumero`, `xpParaSiguienteNivel`, `xpAcumuladaHasta`.
- `js/nucleo/estado.js`: `ESQUEMA_PARTIDA = 3`; `crearNimbuInicial` guarda `puntosHabilidad`,
  `entrenamiento`, `equipo: equipoVacio()`; `atributosNimbu` pasa `entrenamiento` y `equipo`;
  `sanearPartida` los sanea con `ENTRENAMIENTO_MAXIMO` y `sanearEquipo`.
- `js/nucleo/guardado.js`: `MIGRACIONES = {0, 1, 2}`; `migrar()`, `cargar()`, `importarPartida()`.
- `js/datos/especies.js`: 11 especies (nimbu, nimbu_evo, nimbu_evo2, nimbu_evo_final, vorak,
  mopi, nerumi, pedregol, rocadrilo, ascuin, ignis) con `base`/`crecimiento` (5 stats) y `arquetipo`.
- `js/datos/arquetipos.js`: `ARQUETIPOS` (7), `ORDEN_ARQUETIPOS`, `obtenerArquetipo`.
  Solo lo importan `combate.js` y `vista_mapa.js` (subtítulo del encuentro).
- `js/datos/objetos.js`: `ESPACIOS_EQUIPO`, `EQUIPO` (6), `CONSUMIBLES`, `MATERIALES`, `POCIONES`,
  `RECETAS` (2 de equipo: `casco_cuero`, `amuleto_bruma`, + 6 de pociones), `DROPS`,
  `RECOMPENSAS_JEFE.ignis = { primera: { oro: 500, objetos: ['amuleto_bruma'] }, posterior: { oro: 80 } }`,
  `obtenerObjeto` busca en EQUIPO|CONSUMIBLES|POCIONES|MATERIALES.
- `js/datos/habilidades.js`: `ELEMENTOS` (9), `ESTADOS`, `HABILIDADES`; `categoria` solo existe en
  algunas (las de daño nuevas); las antiguas son físicas salvo `elemento !== 'normal'`.
  `golpe_basico` es la habilidad 0; no hay ninguna con `recuperaEnergia`.
- `js/motor/atributos.js`: `calcularAtributosEfectivos({ especie, nivel, entrenamiento, equipo, multiplicadorRitmo })`
  → `{ vitalidad, fuerza, agilidad, resistencia, inteligencia, defensa, velocidad, saludMax, ... }`;
  `poderBaseAtaque`, `ENTRENAMIENTO_MAXIMO = 10`.
- `js/motor/velocidad.js`: `calcularVelocidad({ especie, nivel, entrenamiento, equipo, estados })`,
  `calcularIniciativa`, `ordenarPorIniciativa`. Tope de iniciativa ±30 %.
- `js/motor/combate.js`: `REGEN_ENERGIA_POR_TURNO = 3`; `crearCombatiente` usa
  `energiaMax = 20 + floor(inteligencia/2)` y `saludMax` de atributos; `calcularDanioDetalle`:
  base + `fuerza*0.8` (o `inteligencia*0.8` si especial), mitigación `defensa*0.55 + resistencia*0.25`,
  factor de arquetipo (`FACTORES_ARQUETIPO`); `crearCombate` pasa `entrenamiento` y `equipo`;
  `pronosticoHabilidad`; `ejecutarTurno` (energía, guardia, objetos, huida, obediencia).
- `js/motor/progresion.js`: `otorgarXp(nimbu, cantidad)` muta `nivel/xp/puntosHabilidad` y devuelve
  `{ nivel, xp, puntosHabilidad, nivelesGanados, saludGanada }` con `SALUD_POR_NIVEL = 10`.
- `js/motor/inventario.js`: `esEquipo`, `equipoVacio`, `sanearEquipo`, `equipar`, `desequipar`,
  `tipoObjeto` ('equipo'), `listarInventario` (expone `espacio`/`bonos`), `recetaPosible`/`craftear`
  con `equipo_unico`, `comprarObjeto` con `equipo_unico`.
- `js/motor/admin.js`: `CATALOGOS_ADMIN = { consumibles, equipo, materiales, pociones }`,
  `entrenarAlMaximo`, `subirNivel`, `ponerNivel`, `resetearNimbu`, etc.
- `js/principal.js`: imports de `equipar`/`desequipar`; `fijarUbicacionGps` (otorgarXp, `puntosHabilidad`,
  `saludGanada`); `entrenar()`; `equiparDesdeMochila`; `desequiparEspacio`; `iniciarCombate` pasa
  `entrenamiento` y `equipo`; `finalizarCombate` (otorgarXp, `puntosHabilidad`, `saludGanada`);
  `ctx` expone `entrenar`, `equiparDesdeMochila`, `desequipar`; `admin.entrenarAlMaximo`.
- Interfaz: `vista_ficha.js` (importa `renderEquipo` de `vista_equipo.js`; 5 stats + Defensa +
  chips de Entrenamiento y puntos de habilidad; botón Entrenar; tarjeta Equipo; 5 dimensiones de
  obediencia), `vista_equipo.js` (se borra), `vista_admin.js` (puntos de habilidad, entrenar,
  botón/catálogo de equipo), `vista_inventario.js` (botón Equipar, etiqueta Equipo),
  `vista_mapa.js` (importa `obtenerArquetipo` y `EQUIPO`; subtítulo con arquetipo; bloque Equipo en
  la tienda), `vista_combate.js` (usa `c.energia/energiaMax` y daño de `calcularDanioDetalle`;
  no usa `defensa` directamente), `index.html` (sin modal de subida de nivel todavía).
- `css/estilo.css`: estilos `.rejilla-equipo`, `.slot-equipo` (se pueden retirar o dejar sin uso).

## 2. Decisiones concretas propuestas para ejecutar

### Datos
- `js/datos/clases.js`: `CLASES`, `ORDEN_CLASES = ['tanque','guerrero','mago','agil','equilibrado']`,
  `obtenerClase(id)` con repliegue a `equilibrado`. Cada clase: `id, nombre, descripcion,
  crecimiento` (referencia numérica por nivel para los 6 stats: vida, fuerza, inteligencia,
  resistencia, agilidad, energia) y `etiquetas` cualitativas (+++/++/+/−) para la pantalla de mejora.
- Asignación de clase y energía propuesta (base / crecimiento):
  - nimbu, nimbu_evo, nimbu_evo2, nimbu_evo_final: **equilibrado**; energía 20 / 1.6 (subir acorde
    en cada evolución: p. ej. 22/1.8, 24/2.0, 26/2.2).
  - vorak: **agil**, energía 16 / 1.4 · mopi: **mago**, 22 / 1.8 · nerumi: **agil**, 18 / 1.5 ·
    pedregol: **tanque**, 16 / 1.4 · rocadrilo: **tanque**, 16 / 1.4 · ascuin: **mago**, 20 / 1.6 ·
    ignis: **guerrero** (o mago; decidir con la simulación), energía 24 / 2.0.
- `especies.js`: quitar `arquetipo`, añadir `clase` y `energia` en `base` y `crecimiento`.
- Borrar `js/datos/arquetipos.js`.
- `objetos.js`: borrar `ESPACIOS_EQUIPO`, `EQUIPO` y las 2 recetas de equipo; `RECOMPENSAS_JEFE.ignis`
  pasa a `{ primera: { oro: 500, objetos: [] }, posterior: { oro: 80, objetos: [] } }` (o cambio
  equivalente acordado en la fase de almas; en Fase 1 sin amuleto).

### Constantes
- `VERSION = '0.18.0'`, `NOMBRE_VERSION` si existe.
- `PUNTOS_LIBRES_POR_NIVEL = 2`, `VALOR_PUNTO = { vida: 8, fuerza: 2, inteligencia: 2, resistencia: 2, agilidad: 2, energia: 4 }`,
  `COEF_MITIGACION = 0.55`, `REGEN_ENERGIA_PCT = 0.05`, `ENERGIA_GOLPE_BASICO = 10`,
  `ENERGIA_ESQUIVA = 5`, `ENERGIA_VICTORIA = 20`, tope de esquiva `PROB_ESQUIVA_MAX = 0.3`.
- Eliminar `PUNTOS_HABILIDAD_POR_NIVEL` y `CURACION_SUBIR_NIVEL` (actualizar pruebas y UI).

### Motor
- `atributos.js`: 6 stats (`saludMax = vida * 10`, `energiaMax = energia`), sin entrenamiento,
  equipo ni arquetipo; `poderBaseAtaque` coherente.
- `velocidad.js`: iniciativa/orden por diferencia de Agilidad; esquiva por diferencia de Agilidad
  con tope según §4.
- `combate.js`: `esDanioEspecial(habilidad)` = `categoria === 'especial'` o, si no hay categoría,
  `elemento !== 'normal'`; daño físico con Fuerza, especial con Inteligencia; Resistencia única
  (`COEF_MITIGACION`); `energiaMax = atributos.energiaMax`; regeneración `5 %` del máximo por turno;
  bonos +10 básico, +5 esquivar, +20 victoria; apoyo a `recuperaEnergia` en habilidades.
- Añadir `recuperaEnergia` a alguna habilidad de apoyo de agua (p. ej. `charco_de_consuelo`) y sus
  pruebas; `golpe_basico` da +10 de energía al usarse.
- `progresion.js`: `otorgarXp` devuelve también `{ puntosLibres, mejoras: { stat: { antes, despues } } }`
  (o helper `resumenSubidaNivel`), sin `puntosHabilidad` ni `saludGanada` fija.
- `estado.js`: `ESQUEMA_PARTIDA = 4`; `crearNimbuInicial` con
  `puntosLibres: 0, puntosAsignados: { vida:0, fuerza:0, inteligencia:0, resistencia:0, agilidad:0, energia:0 }`
  y sin `puntosHabilidad`, `entrenamiento`, `equipo`. `sanearPartida` sanea ambos y calcula atributos
  sin entrenamiento/equipo.
- `guardado.js`: migración `3: (datos) => ...` según `overhaul.md` §5 (esquema 4, borra
  `puntosHabilidad`, `entrenamiento`, `equipo`, añade `puntosLibres: 0` y `puntosAsignados` a 0,
  limpia del inventario los ids que eran de `EQUIPO` — lista literal embebida en la migración).
- `inventario.js`: fuera `esEquipo`, `equipoVacio`, `sanearEquipo`, `equipar`, `desequipar`, ramas
  `equipo_unico` y `tipo 'equipo'`; el saneo descarta ids desconocidos (los viejos de equipo ya no
  están en catálogo).
- `admin.js`: fuera `CATALOGOS_ADMIN.equipo` y `entrenarAlMaximo`; `subirNivel`/`ponerNivel`
  otorgan puntos libres por nivel; añadir `darPuntosLibres` si se quiere atajo de pruebas.

### Interfaz y principal
- `vista_subida_nivel.js` nuevo (o helper en `vista_ficha.js`) + `<div id="subida-nivel-modal">`
  en `index.html` y estilos: nivel, stats antes/después, puntos automáticos por clase y puntos
  libres con botones `+` por stat (`ctx.asignarPuntoLibre(stat)`), botón Confirmar.
- `principal.js`: al subir de nivel por GPS o combate, si `puntosLibres > 0` abrir la pantalla;
  `otorgarXp` ya no toca `puntosHabilidad`; quitar `entrenar`, `equiparDesdeMochila`,
  `desequiparEspacio` y sus entradas de `ctx`; `admin` sin `entrenarAlMaximo`.
- `vista_ficha.js`: 6 stats + energía; fuera tarjeta Equipo, import de `renderEquipo` y botón
  Entrenar; añadir tarjeta de puntos libres (botón para abrir la pantalla de mejora).
- `vista_mapa.js`: sustituir `obtenerArquetipo` por `obtenerClase(especie.clase)` y quitar el bloque
  de Equipo de la tienda.
- `vista_admin.js`: quitar filas/botones/optgroup de equipo y entrenamiento; añadir "puntos libres"
  si procede.
- `vista_inventario.js`: quitar botón Equipar y bonos de equipo.
- Borrar `js/interfaz/vista_equipo.js`.

### Pruebas y documentación
- Actualizar las pruebas afectadas de `pruebas/pruebas_motor.mjs` (entrenamiento, equipo,
  arquetipos, defensa, energía, puntos de habilidad, salud al subir nivel, migraciones v3).
- Añadir pruebas nuevas: esquiva, energía (5 %, +10/+5/+20, habilidad que devuelve), físico vs
  especial, Resistencia única, puntos libres y resumen de subida, migración v3→v4 con partida vieja
  completa (equipo en nimbu y en inventario), saneo de `puntosAsignados`.
- `pruebas/simulacion_balance.mjs`: adaptar a 6 stats/clases y escribir `docs/balance.md`.
- Actualizar `README.md`, `CHANGELOG.md`, `docs/modelo_datos.md`, `docs/` y `overhaul.md` §10.

## 3. Orden de ejecución (sin romper importaciones)
datos/constantes → atributos/velocidad → combate → progresión → estado/guardado+migración →
inventario/admin → interfaz/principal → pruebas → simulación/balance → documentación/versión.
