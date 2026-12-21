# PETXANTE — Overhaul de Nimbu (progresión, almas y vínculo)

> **Documento maestro del overhaul.** Fuente de verdad del rediseño para cualquier persona o IA
> que retome el proyecto desde cero. Se actualiza a medida que se toman decisiones y se implementan
> fases; el `README.md` se actualiza al cerrar cada parte implementada (indicación expresa del
> encargo).
>
> - **Proyecto:** PETXANTE — `C:\Users\Usuario\Desktop\PETXANTE`
> - **Base de partida:** versión **0.17.0** («Ritmo de combate legible»), esquema de partida **v3**,
>   **159 pruebas** en verde, sin repositorio git.
> - **Estado del documento:** **DISEÑO CERRADO** (2026-12-20). Decisiones D1–D9 respondidas (§8.1).
>   Ninguna fase implementada: la **Fase 1** arranca en la próxima sesión. Puntos menores en §8.2.
> - **Origen:** encargo del usuario «Rediseño del sistema de progresión de Nimbu» + revisión
>   crítica aportada por el propio usuario en el mismo encargo.

---

## 0. Cómo usar este documento (para una IA que empieza de cero)

1. Lee, en este orden: `README.md`, este `overhaul.md` completo y `docs/modelo_datos.md`.
   `docs/balance.md` es la línea base numérica de 0.17.0 (se quedará obsoleta al cambiar el modelo
   de estadísticas; habrá que regenerarla).
2. Mira la sección **§10 Registro de progreso** y **§9 Registro de decisiones**: indican qué está
   hecho, qué está decidido y qué sigue pendiente.
3. Comprueba la línea base antes de tocar nada:
   ```bash
   cd C:\Users\Usuario\Desktop\PETXANTE
   npm test          # 159 pruebas del motor (Node, sin navegador)
   npm run balance   # simulación de balance (semilla fija)
   ```
4. Las decisiones de diseño están cerradas en **§8.1** y los pocos puntos menores abiertos en
   **§8.2** (confirmar con el usuario al llegar a ellos). Si una instrucción nueva del usuario
   contradice este documento, manda el usuario: actualiza este archivo y anota el cambio en §9.
5. Convenciones del proyecto que hay que respetar:
   - Módulos ES (`import`/`export`). El **motor no toca el DOM** (`js/motor/`, `js/datos/`,
     `js/nucleo/`, `js/mundo/` son importables desde Node). Las vistas viven en `js/interfaz/`.
   - `js/datos/` es la **fuente única de verdad** de cifras y textos; `js/motor/` tiene las
     reglas; `js/nucleo/estado.js` define la forma de la partida y su saneado;
     `js/nucleo/guardado.js` tiene la persistencia y las migraciones.
   - Nombres, comentarios, textos de interfaz y documentación **en español**.
   - Cada cambio de comportamiento se cubre con pruebas en `pruebas/pruebas_motor.mjs`
     (`node:assert/strict`) y se refleja en `README.md`, `CHANGELOG.md`, `docs/` y este archivo.
     La versión se sube en `package.json`, `VERSION`, `js/nucleo/constantes.js`, `README.md`,
     `docs/` y la aserción de la prueba.
   - Las partidas guardadas **no se rompen**: todo cambio de forma de la partida sube
     `ESQUEMA_PARTIDA` y añade una migración en `guardado.js` más pruebas de migración.
6. Al terminar una tarea: marca las casillas de §6, añade una fila a §10 con fecha, archivos
   tocados y resultado de las pruebas, y actualiza el `README.md` (y `CHANGELOG.md` / `docs/`).
7. Prioridad de fuentes si hay conflicto: instrucción más reciente del usuario → este documento
   (secciones de diseño cerrado) → `README.md` / `docs/` vigentes.

---

## 1. Resumen ejecutivo

El overhaul transforma a Nimbu de «criatura con niveles, entrenamiento diario y equipo» en un
**RPG de criatura-personaje**: el jugador no equipa objetos; construye a su criatura con
crecimiento, puntos libres, decisiones permanentes, relación diaria y almas de jefe.

**Sale del juego**

- El sistema de **puntos de entrenamiento** (`puntosHabilidad` + `entrenamiento` 0–10 y el botón
  «Entrenar»).
- Las estadísticas **Espíritu**, **Independencia**, **Estrés** y **Confianza**.
- La obediencia de 5 dimensiones y la obediencia ligada a estados negativos.
- Los **objetos equipables**: cascos, amuletos, armaduras, accesorios, arma… los 6 espacios de
  equipo. La criatura no lleva equipo externo.
- La regeneración plana de energía (+3/turno) y la escala única de daño por Fuerza.
- (A confirmar, D2) los 7 arquetipos con multiplicadores de vida/daño/defensa tal como existen hoy.

**Entra en el juego**

- **Subida de nivel automática** al ganar XP (caminando y combatiendo) con **pantalla de mejora**:
  nivel actual, estadísticas antes/después, puntos automáticos por clase y puntos libres.
- **Crecimiento automático por clase/naturaleza** + **puntos libres** del jugador: dos Nimbu
  iguales pueden acabar siendo completamente distintos.
- Seis estadísticas principales: **Vida, Fuerza, Inteligencia, Resistencia, Velocidad/Agilidad y
  Energía**.
- Combate revisado: daño **físico** (Fuerza) y **mágico/especial** (Inteligencia), **Resistencia**
  única que mitiga ambos (sin defensa mágica separada), **esquiva** por Agilidad y una economía de
  **Energía** con recuperación por turno y por acciones.
- **Obediencia de relación**: solo **Disciplina** (constancia del jugador: caminar y combatir) y
  **Vínculo** (ritual diario: acariciar + cumplir la petición de Nimbu).
- **Sistema de Almas**: recompensa exclusiva de jefes, 5 rarezas (Normal → Ancestral), 3 ranuras
  integradas y permanentes, extracción limitada con poción, afinidad elemental parcial, **forja de
  almas**, **fusión elemental** y efectos únicos (estadísticas + pasivas + rasgos ancestrales +
  cambios visuales).
- (A confirmar, D1) mejoras de la revisión: tabla de crecimiento por especie, especializaciones
  irreversibles a niveles 20/40/60, almas que crecen, builds híbridas y progresión escalonada.

**Resultado buscado:** que el jugador sienta «esta criatura es única porque yo la he creado». La
identidad final de Nimbu viene de: (1) especie/clase inicial, (2) reparto de estadísticas,
(3) decisiones de combate, (4) relación con el jugador, (5) almas absorbidas y (6) evoluciones
especiales desbloqueadas.

---

## 2. Filosofía de diseño

- **La criatura ES el personaje.** No hay equipo externo; la personalización nace de la clase, las
  estadísticas, los puntos asignados, las almas y las evoluciones.
- **Identidad de especie + libertad del jugador.** El crecimiento automático mantiene la
  naturaleza de la criatura; los puntos libres permiten desviarla (un tanque puede invertir en
  daño y volverse luchador pesado; un mago puede invertir en vida; una criatura rápida puede
  invertir en fuerza).
- **Decisiones con peso.** Las almas integradas son permanentes; sustituir una alma pierde la
  anterior salvo que se gaste una Poción de extracción de almas. Las especializaciones (si se
  aprueban) son irreversibles.
- **Recompensas memorables, no farmeo.** Solo los jefes sueltan almas, con probabilidades bajas;
  una Ancestral debe sentirse como un jackpot.
- **Cuidar, no cumplir tareas.** La obediencia es relación (Disciplina y Vínculo); debe sentirse
  como cuidar una mascota y **nunca ser obligatoria para ganar**.
- **Sin acumulación abrumadora.** Los sistemas se presentan de forma escalonada (ver §4.9.6).
- **Coherencia elemental con solución.** Las almas de otros elementos puntúan por afinidad parcial
  y la forja de almas convierte excedentes en almas del elemento de tu criatura, para que ningún
  jefe deje de interesar.

---

## 3. Punto de partida: PETXANTE 0.17.0

Resumen de lo que hay que desmontar o adaptar. Los archivos citados son la referencia real del
código en el momento de escribir este documento.

### 3.1 Progresión y atributos

- `js/motor/atributos.js`: cinco atributos (`vitalidad`, `fuerza`, `agilidad`, `resistencia`,
  `inteligencia`). `atributosBase = base + crecimiento × (nivel − 1)` con la curva propia de cada
  especie.
  - `saludMax = round(vitalidad × arquetipo.vida) + 10 × (nivel − 1)` (`SALUD_POR_NIVEL = 10`).
  - `defensa = round((resistencia + bonos.defensa) × (1 + bonosPct.defensa) × arquetipo.defensa)`.
  - `entrenamiento` 0–10 aporta `{ fuerza: +1, agilidad: +0.5, resistencia: +1 }` por rango
    (`ENTRENAMIENTO_POR_RANGO`).
  - El equipo aporta `bonos` planos y `bonosPct` porcentuales (`bonosEquipo`, `bonosPctEquipo`).
  - `multiplicadorRitmo` (0,5–1,5) multiplica Fuerza y Agilidad en la hora fuerte/débil.
  - `poderBaseAtaque(nivel, entrenamiento, rng) = floor(14 + rng()·8 + nivel·2 + entrenamiento·2)`.
- `js/motor/progresion.js`: `otorgarXp` sube niveles con la curva `120 + 35n + 5n^1,3`, suma
  `+1 punto de habilidad` por nivel (`PUNTOS_HABILIDAD_POR_NIVEL`) y `+10 salud` por nivel
  (`CURACION_SUBIR_NIVEL`). `xpPorEnemigo`, `oroPorEnemigo`, tramos de nivel.
- La XP llega de dos fuentes: **caminar/correr** (`js/motor/entrenamiento.js` → `procesarPaso`,
  llamado desde `fijarUbicacionGps` en `js/principal.js`) y **ganar combates**
  (`finalizarCombate` en `js/principal.js`).

### 3.2 Entrenamiento y puntos de habilidad

- `nimbu.puntosHabilidad` se gasta con el botón «Entrenar» (`entrenar()` en `js/principal.js`):
  −1 punto, +1 `nimbu.entrenamiento` (máximo 10). Es el «sistema de puntos de entrenamiento» que
  el encargo elimina.
- No existe todavía una pantalla de subida de nivel ni puntos libres por estadística.

### 3.3 Equipo

- `js/datos/objetos.js`: `ESPACIOS_EQUIPO = ['cabeza','parte_superior','parte_inferior','amuleto','arma','accesorio']`
  y `EQUIPO` con 6 objetos (casco de cuero, coraza de peregrino, botas ligeras, amuleto de bruma,
  vara de peregrino, anillo de musgo), con `bonos` y `bonosPct`. `RECETAS` incluye recetas de casco
  y amuleto; `RECOMPENSAS_JEFE.ignis.primera` entrega 500 oro + amuleto de bruma.
- `js/motor/inventario.js`: `equipoVacio`, `sanearEquipo`, `equipar`, `desequipar`, `esEquipo`,
  `tipoObjeto` (categoría `equipo`), `listarInventario`.
- `js/interfaz/vista_equipo.js` (tarjeta «Equipo» dentro de la ficha), `js/interfaz/vista_inventario.js`
  y `js/interfaz/vista_admin.js` (catálogo de equipo).
- El equipo viaja en `nimbu.equipo` y en las specs de combate (`crearCombatiente`).

### 3.4 Obediencia y memoria

- `js/motor/obediencia.js`: 5 dimensiones `confianza, disciplina, vinculo, independencia, estres`
  (iniciales 50/50/45/35/20; efectiva inicial 44). Efectiva = `(confianza·0,35 + disciplina·0,35 +
  vinculo·0,30) × (1 − estres/200)`. `evaluarOrden` devuelve `obedece`, `autonomo` (actúa con IA)
  o `duda` (pierde el turno). Se evalúa en `resolverDecisionAliado` (`js/motor/combate.js`) salvo
  que el aliado no lleve `obediencia` (enemigos).
- `js/motor/ia_brumel.js`: memoria episódica (320 eventos), patrones y personalidad; su
  `aplicarAprendizaje` modula las 5 dimensiones de obediencia (`cambiosObedienciaSugeridos`), que
  se aplica al final de cada combate en `finalizarCombate`.

### 3.5 Combate y energía

- `js/motor/combate.js` (863 líneas, 7 pasos del README):
  - `crearCombatiente`: `energiaMax = 20 + floor(inteligencia / 2)`; `energia` llena al empezar.
  - `REGEN_ENERGIA_POR_TURNO = 3` planos al inicio de cada turno para ambos lados.
  - Daño (`calcularDanioDetalle`): `ataque = poderBaseAtaque + round(fuerza × 0,8)` **siempre con
    Fuerza**, sea físico o especial; `bruto = ataque × factorDanio(arquetipo) × potencia ×
    variación(0,9–1,1) × faseJefe`; mitigación = `(defensa × 0,55 + resistencia × 0,25) ×
    modDefensa × (1 − ignoraDefensa)`; después guardia, escudo y crítico. `esDanioEspecial` usa
    `categoria` o, si no existe, `elemento !== 'normal'`.
  - No existe tirada de esquiva: la precisión de la habilidad decide si acierta (`rng() >=
    precisionEfectiva`), con bonus por estados del objetivo (`evasion_reducida`, `sonda`…).
  - `golpe_basico` cuesta 0 de energía; `guardia` cuesta 0 y reduce 50 % el daño del turno.
  - `decisionIA` elige la mejor `potencia × precisión` disponible; cura por debajo del 60 % de
    salud; con `cuidador` usa velo/escudo por debajo del 35 %.
  - `simularCombate` se usa para `npm run balance`.
- `js/motor/velocidad.js`: `velocidad = (agilidad × modMorfologia × modTipo + entrenamiento × 1,5
  + bonoEquipo) × multEstados`; iniciativa = velocidad + `rng() × 3`.
- `js/datos/arquetipos.js`: 7 arquetipos (`tanque`, `agresivo`, `veneno`, `quemadura`, `control`,
  `congelacion`, `equilibrado`) con multiplicadores `vida`, `danio`, `defensa`.

### 3.6 Jefes y mundo

- Único jefe: **Ignis** (fuego, nivel 85 fijo, con fases) como punto fijo en
  `js/mundo/encuentros.js` (`PUNTOS_ESPECIALES`). `RECOMPENSAS_JEFE.ignis`: primera victoria 500
  oro + amuleto de bruma; posteriores 80 oro. `jefesDerrotados` guarda `{ primera, victorias }`.
- No hay más jefes ni ninguna noción de «alma» en el código.

### 3.7 Partida, interfaz y pruebas

- `js/nucleo/estado.js`: `ESQUEMA_PARTIDA = 3`. `nimbu` guarda `{ especie, nombre, nivel, xp,
  puntosHabilidad, entrenamiento, equipo, habilidades, habilidadesAprendidas,
  habilidadesRechazadas, evoluciones, obediencia (5 dims), memoria, ritmo, actividad, salud }`.
- `js/nucleo/guardado.js`: migraciones `0→1`, `1→2`, `2→3`; `sanearPartida` nunca lanza.
- Vistas implicadas: `js/interfaz/vista_ficha.js` (atributos, entrenamiento, pts. de habilidad,
  ritmo, evolución, habilidades, obediencia de 5 dimensiones, personalidad, **equipo**, acciones con
  «Entrenar»), `js/interfaz/vista_combate.js` (HUD salud/energía, acciones, pronósticos),
  `js/interfaz/vista_inventario.js`, `js/interfaz/vista_equipo.js`, `js/interfaz/vista_admin.js`,
  `js/interfaz/iconos.js`.
- `pruebas/pruebas_motor.mjs`: 159 pruebas (incluye progresión, atributos, equipo, obediencia,
  Ignis, guardado/migraciones, saneado, etc.). `pruebas/simulacion_balance.mjs` genera la matriz de
  `docs/balance.md`.
- `docs/modelo_datos.md` (estructura y migraciones) y `docs/balance.md` (línea base 0.17.0, ya
  desfasada en cuanto cambien atributos/equipo/energía).

### 3.8 Mapa rápido de archivos y su impacto

| Archivo / carpeta | Papel hoy | Impacto en el overhaul |
|---|---|---|
| `js/datos/especies.js` | Especies, morfologías, tipos, base y crecimiento (5 stats) | Añadir `energia` a base/crecimiento; `clase` (D2); revisar valores y habilidades |
| `js/datos/arquetipos.js` | 7 arquetipos con multiplicadores | Sustituir o conservar según D2 |
| `js/datos/habilidades.js` | Habilidades y estados | Nuevas pasivas/habilidades de alma y fusión; estados de resistencia; costes de energía; `golpe_basico` generador |
| `js/datos/objetos.js` | Equipo, consumibles, materiales, pociones, recetas, drops, recompensas | Eliminar `EQUIPO`/`ESPACIOS_EQUIPO`/recetas de equipo; añadir Poción de extracción; recompensas de jefe con almas |
| `js/datos/evolucion.js` | Cadena Nimbu (10/30/60) con pociones | Se conserva; valorar evoluciones especiales por Vínculo (Fase 5) |
| `js/datos/aprendizaje.js` | Habilidades aprendidas por nivel | Se conserva; encaja con el cupo de 5 habilidades |
| `js/datos/almas.js` | — | **Nuevo**: catálogo de almas, rarezas, afinidad, fusión, forja |
| `js/datos/clases.js` | — | **Nuevo** (si D2): clases/naturalezas y tablas de crecimiento |
| `js/motor/atributos.js` | Atributos efectivos con entrenamiento/equipo/arquetipo | Reescribir: stats, puntos libres, clase, almas, ritmo; sin entrenamiento/equipo |
| `js/motor/velocidad.js` | Velocidad con entrenamiento/equipo | Reescribir sin entrenamiento/equipo; esquiva |
| `js/motor/combate.js` | Combate completo | Física/mágica, resistencia única, esquiva, energía nueva, pasivas de alma, ranuras |
| `js/motor/progresion.js` | XP, niveles, puntos de habilidad, salud | Puntos libres, resumen de subida, sin pts. de habilidad |
| `js/motor/obediencia.js` | 5 dimensiones, `evaluarOrden` | Reescribir: Disciplina + Vínculo (D3) |
| `js/motor/ia_brumel.js` | Memoria/personalidad + cambios de obediencia | Desacoplar de las dimensiones eliminadas; conservar personalidad |
| `js/motor/relacion.js` | — | **Nuevo**: ritual diario, disciplina, vínculo, peticiones |
| `js/motor/almas.js` | — | **Nuevo**: colección, integración, afinidad, forja, fusión, extracción |
| `js/motor/inventario.js` | Inventario con categoría equipo | Sin equipo ni `equipar/desequipar`; textos |
| `js/motor/evolucion.js` | Evolución por poción y nivel | Se conserva (revisar comentarios y dependencias) |
| `js/motor/entrenamiento.js` | XP por caminar/correr | Se conserva (alimenta XP y Disciplina) |
| `js/motor/ritmo.js` | Memoria horaria y bono por hora | Se conserva |
| `js/motor/admin.js` | Utilidades de pruebas | Actualizar a nuevos campos; añadir almas |
| `js/nucleo/estado.js` | Forma de la partida y saneado (v3) | **v4**: nuevos campos, sin equipo/entrenamiento/5 dims |
| `js/nucleo/guardado.js` | Persistencia y migraciones | Migración **v3 → v4** |
| `js/nucleo/constantes.js` | Versión, fórmulas, límites | Nuevas constantes; subir versión |
| `js/principal.js` | Orquestación de la app | Flujo de subida de nivel, ritual, almas, sin entrenar/equipar |
| `js/interfaz/vista_ficha.js` | Ficha de Nimbu | Stats nuevas, puntos libres, relación, almas; fuera entrenamiento/equipo/5 dims |
| `js/interfaz/vista_equipo.js` | Tarjeta de equipo | Eliminar o sustituir por tarjeta de Almas |
| `js/interfaz/vista_combate.js` | Combate | HUD de energía, esquiva, pasivas, mensajes de alma |
| `js/interfaz/vista_inventario.js` | Mochila | Sin categoría equipo; sección de almas |
| `js/interfaz/vista_admin.js` | Panel admin | Nuevos atajos y almas |
| `js/interfaz/vista_mapa.js` | Mapa y encuentros | Drops/recompensas de jefe; nuevos jefes (D6) |
| `css/estilo.css` | Estilos | Pantalla de subida, tarjetas de almas, auras ancestrales |
| `pruebas/pruebas_motor.mjs` | 159 pruebas | Actualizar las afectadas; añadir pruebas nuevas |
| `pruebas/simulacion_balance.mjs` | Simulación | Adaptar a stats sin equipo/entrenamiento |
| `README.md`, `CHANGELOG.md`, `docs/*` | Documentación | Actualizar por fase; regenerar `docs/balance.md` |

---

## 4. Diseño objetivo (especificación)

> Lo marcado como **[NORMATIVO]** viene directamente del encargo del usuario y se implementa tal
> cual. Lo marcado como **[PROPUESTA]** es una concreción técnica o de balance propuesta desde una
> revisión; ya confirmadas por el usuario en §8.1.

### 4.1 Subida de nivel **[NORMATIVO]**

1. Nimbu **camina y combate**.
2. Gana **experiencia** (se mantienen las dos fuentes actuales: XP por distancia caminada/corrida
   con GPS y XP por victoria en combate).
3. Al llenar la experiencia **sube automáticamente de nivel**.
4. Al subir de nivel se abre una **pantalla de mejora** que muestra:
   - **Nivel actual**.
   - **Estadísticas antes y después** (las seis estadísticas principales y los derivados: salud
     máxima, velocidad, esquiva, energía máxima…).
   - **Puntos asignados automáticamente por la clase de criatura** (qué stats suben solas y
     cuánto).
   - **Puntos libres** para que el jugador decida dónde invertir.
5. El sistema actual de **puntos de entrenamiento se elimina**: desaparecen `entrenamiento`
   (0–10), `puntosHabilidad` y la acción «Entrenar». La XP ya no se convierte en puntos de
   habilidad.

**[PROPUESTA] Detalles de la pantalla**

- Los puntos libres ganados se aplican en la propia pantalla con botones `+` por estadística; los
  que no se gasten quedan en `nimbu.puntosLibres` y pueden asignarse más tarde desde la ficha
  (botón «Repartir puntos»).
- Si se ganan varios niveles de golpe (p. ej. una caminata larga), se encolan las pantallas: una
  por nivel, con un resumen final si el jugador quiere cerrar la cola. Alternativa: una sola
  pantalla con el total de niveles ganados. Decidir en D5.
- Desde el panel Admin, «subir nivel» usa el mismo flujo para poder probar la pantalla.

### 4.2 Crecimiento automático y puntos libres

**[NORMATIVO]**

- Cada criatura tiene una **naturaleza base (clase)**. Ejemplos del encargo:
  - **Tanque**: recibe más crecimiento automático en **Vida** y **Resistencia**.
  - **Guerrero**: recibe más crecimiento automático en **Fuerza** y **Vida**.
  - **Mago**: recibe más crecimiento automático en **Inteligencia**, **Energía** y **Daño mágico**.
  - **Criaturas rápidas**: reciben más crecimiento automático en **Velocidad/Agilidad**.
- Estos puntos automáticos representan la **naturaleza** de la criatura.
- Al subir de nivel el jugador recibe **puntos libres** para personalizar y modificar la evolución
  natural:
  - Un tanque puede invertir en daño y convertirse en **luchador pesado**.
  - Un mago puede invertir en vida y convertirse en **mago resistente**.
  - Una criatura rápida puede invertir en fuerza para crear una **variante ofensiva**.

**[PROPUESTA] Identidad de crecimiento por especie (mejora de la revisión, a confirmar en D1)**

Cada especie tendría una **tabla de crecimiento** por niveles con sus seis estadísticas. Las
etiquetas cualitativas (`+++`, `++`, `+`, `−`) sirven de guía de diseño; el motor usa números:

| Estadística | Guerrero | Tanque | Mago | Ágil |
|---|---|---|---|---|
| Vida | ++ | +++ | + | + |
| Fuerza | +++ | ++ | − | ++ |
| Inteligencia | − | − | +++ | + |
| Resistencia | ++ | +++ | + | + |
| Agilidad | + | − | + | +++ |
| Energía | + | + | +++ | ++ |

- `Nimbu` arranca como `equilibrado` (o `ágil`, a decidir con los datos): reparte crecimiento en
  todas las stats sin picos.
- «Daño mágico» **no es una estadística separada**: es la consecuencia de Inteligencia sobre las
  habilidades especiales (§4.4).
- Modelo de datos propuesto: cada especie conserva `base` y `crecimiento` numéricos por stat (ahora
  con `energia`), y añade `clase` (naturaleza). La clase define la tabla de referencia y los
  modificadores de especialización futuros (D2).

**[VALORES INICIALES — D5: los fija el balance y se ajustan después]**

- `PUNTOS_LIBRES_POR_NIVEL = 2`.
- Un punto libre invertido en:
  - **Vida**: `+8` de salud máxima.
  - **Fuerza / Inteligencia / Resistencia / Agilidad**: `+2` cada uno.
  - **Energía**: `+4` de energía máxima.
- Los puntos libres se guardan como `nimbu.puntosAsignados = { vida, fuerza, inteligencia,
  resistencia, agilidad, energia }` (contadores de puntos) y se convierten a stats con
  `valorPunto` dentro de `atributos.js`. Así se puede mostrar «puntos invertidos» y reequilibrar
  valores sin migrar partidas.
- La simulación de balance (`npm run balance`) valida que 2 puntos/nivel no rompen nada.

### 4.3 Estadísticas principales

**[NORMATIVO]**

| Estadística | Función |
|---|---|
| **Vida** | Determina los puntos de vida máximos. Debe revisarse el balance para evitar muertes de un golpe, combates demasiado cortos y falta de estrategia: el objetivo es que haya tiempo para tomar decisiones. |
| **Fuerza** | Aumenta el daño físico y la potencia de los ataques físicos. |
| **Inteligencia** | Aumenta el daño mágico y la potencia de las habilidades especiales mágicas. |
| **Resistencia** | Reduce el daño físico recibido **y** el daño mágico recibido. **No existe una defensa mágica separada.** |
| **Velocidad / Agilidad** | Afecta al orden de actuación, a la posibilidad de esquivar y a la sensación de criaturas rápidas o lentas. |
| **Energía** | Recurso de combate: los ataques especiales consumen energía; a 0 no se pueden usar ataques especiales. Debe haber recuperación durante el combate para evitar frustración. |

**Estadísticas eliminadas [NORMATIVO]**

- **Espíritu**: fuera del sistema. Sus posibles funciones no tendrán una estadística propia.
- **Independencia**: eliminada.
- **Estrés**: eliminado. La obediencia deja de depender de estados negativos.
- **Confianza**: eliminada también del sistema (indicación explícita del encargo).
- Se elimina además `entrenamiento` como estadística/puntuación (no es una stat del personaje).

**Notas de implementación [PROPUESTA]**

- Clave interna: se puede mantener `vitalidad` como nombre de campo (y mostrar «Vida» en la UI) o
  renombrar a `vida` en datos y motor. Recomendación: **renombrar a `vida`** en la capa de
  atributos para que el código hable el idioma del diseño; el cambio es mecánico y se hace en la
  Fase 1.
- La antigua `defensa` derivada desaparece como stat visible: la mitigación sale de `resistencia`
  (§4.4). Si se quiere conservar el número «Defensa» en la UI, será un derivado de Resistencia.
- `saludMax` deja de tener el `+10 por nivel` fijo: Vida ya crece por nivel con el crecimiento
  automático (evita doble conteo). El valor exacto de la curva lo fija la simulación de balance.

### 4.4 Combate

**[NORMATIVO]**

- Los ataques **físicos** escalan con **Fuerza**; las habilidades **especiales/mágicas** escalan
  con **Inteligencia**.
- **Resistencia** mitiga tanto daño físico como mágico; no hay defensa mágica aparte.
- **Velocidad/Agilidad** decide el **orden de actuación** y la **posibilidad de esquivar**.
- **Energía**:
  - Los ataques especiales consumen energía.
  - Con energía 0 no se pueden usar ataques especiales (el ataque básico y la guardia siguen
    disponibles).
  - Debe existir recuperación durante el combate; no se obliga a ninguna criatura a tener una
    habilidad de «concentrarse». Soluciones admitidas: recuperación pasiva por turnos,
    recuperación mediante acciones y mecánicas propias de algunas habilidades.
- La revisión del balance debe evitar muertes de un golpe y combates demasiado cortos: **tiempo
  para decidir**.

**[PROPUESTA] Fórmulas y reglas (a validar con `npm run balance`)**

- **Poder base** (sin entrenamiento): `poderBaseAtaque(nivel) = floor(14 + rng()·8 + nivel·2)`
  (el `+ entrenamiento·2` desaparece).
- **Ataque físico**: `base + round(fuerza × 0,8)`.
- **Ataque especial**: `base + round(inteligencia × 0,8)`.
  - `esDanioEspecial(habilidad)` se mantiene: `categoria === 'especial'` o, si no hay categoría,
    `elemento !== 'normal'`.
- **Mitigación única por Resistencia**:
  `mitigacion = resistenciaEfectiva × COEF_MITIGACION` (propuesta: `0,55` para físico y `0,55`
  para especial; mismo coeficiente para ambas porque no hay defensa mágica separada).
  `danio = max(1, bruto − mitigacion)`. Los estados que reducían defensa (`corrosion`) pasan a
  reducir la Resistencia efectiva (`modResistencia = 0,7`).
- **Variación, crítico, guardia y escudo**: se mantienen como hoy (guardia −50 % del daño del
  turno; escudo con su reducción y duración; `ignoraDefensa` pasa a «ignora parte de la
  mitigación por Resistencia»).
- **Fase de jefe**: se mantiene el multiplicador de daño por fase de Ignis.
- **Clase vs arquetipo**: si se aprueba D2 (sustituir los 7 arquetipos por 5 clases), los
  multiplicadores `vida`/`danio`/`defensa` de los arquetipos se retiran; la clase solo define
  crecimiento (y, si acaso, un multiplicador pequeño y documentado). Si se decide conservar
  arquetipos, el multiplicador `danio` se aplica igual que hoy.
- **Esquiva** (nueva):
  - Solo frente a habilidades de ataque dirigidas (no frente a soporte ni estados).
  - `probEsquiva = clamp(0,25 × (agilidadDefensor − agilidadAtacante) / max(1, agilidadAtacante), 0, 0,30)`
    con un mínimo de 0: igual agilidad no esquiva; el doble de agilidad da +25 % (tope 30 %).
  - Se comprueba una vez por acción ofensiva (no por golpe de habilidades multigolpe), antes de
    la tirada de precisión; si se esquiva, daño 0 y el defensor gana `+5` de energía.
  - Los estados (`evasion_reducida`, `sonda`) siguen sumando precisión al rival según sus datos;
    `modAgilidad` de estados (si existe) entra en el cálculo.
- **Energía**:
  - `energiaMax = atributos.energia` (nueva stat; crece con la especie/clase y con puntos libres).
  - Recuperación al inicio de cada turno: **+5 % de la energía máxima** (redondeo al alza, mínimo
    1 si `energiaMax > 0`). Sustituye al `+3` plano (`REGEN_ENERGIA_POR_TURNO` desaparece).
  - **Ataque básico** (`golpe_basico`, coste 0): **+10 de energía** al usarlo.
  - **Esquivar** un ataque: **+5** de energía al defensor.
  - **Derrotar a un enemigo**: **+20** de energía al vencedor.
  - Habilidades con `recuperaEnergia` en sus datos (nuevo campo opcional) devuelven energía.
  - Los consumibles (`elixir_energia`) siguen funcionando.
  - Nunca hay un turno muerto: básico y guardia siempre están disponibles y el básico genera
    energía.
- **IA**: `decisionIA` debe valorar coste/beneficio con la nueva energía, no repetir estados
  activos y usar básico cuando no haya energía para especiales (como hoy).
- **Consumibles y estados**: se mantienen; revisar `modDefensa` → `modResistencia`.

### 4.5 Obediencia (sistema de relación) **[NORMATIVO]**

La obediencia queda como **sistema independiente**. Es una característica de **relación entre
jugador y criatura** con dos valores principales:

- **Disciplina** — constancia del jugador.
  - **Sube** cuando el jugador camina regularmente con Nimbu y cuando combate habitualmente.
  - **Baja lentamente** cuando se abandona la rutina durante mucho tiempo.
- **Vínculo** — relación emocional.
  - **Una vez al día**:
    - El jugador puede **acariciar** a Nimbu.
    - Nimbu puede **pedir un producto/acción concreta**.
  - **Si se cumplen ambas**: aumenta el Vínculo.
  - **Si no**: disminuye el Vínculo.
- Se eliminan **Confianza**, **Independencia** y **Estrés**.

**[CONCRECIÓN — D3 y D4 decididas]**

- Estado guardado:
  `nimbu.obediencia = { disciplina: 50, vinculo: 45 }` y
  `nimbu.relacion = { fecha: 'YYYY-MM-DD', acariciado: false, peticion: null,
  peticionCumplida: false, ultimaEvaluacion: null }`.
- **Disciplina** (0–100, inicial 50):
  - `+1` por el primer movimiento del día (caminar/correr con GPS) y `+1` extra si se completan
    ≥ 500 m en el día (o una sesión de entrenamiento activa).
  - `+1` por el primer combate del día (victoria o derrota; no huida).
  - `−1` por día sin caminar ni combatir, con 2 días de gracia; tope de −3 por ausencia larga.
- **Vínculo** (0–100, inicial 45):
  - Al cambiar el día se evalúa el día anterior: si el jugador **acarició** y **cumplió la
    petición**, `+2`; en cualquier otro caso, `−1` (con suelo en 0 y tope de −3 por ausencia).
  - **Acariciar**: botón en la ficha, 1 vez al día; animación/interacción sencilla.
  - **Petición diaria** (D4: mixta y modesta; determinista por fecha + datos de Nimbu, se sortea
    al cambiar el día): acciones pequeñas (pasear ~100 m, ganar un combate, descansar en el nido,
    acercarse a la tienda o al Centro Médico) o productos básicos y comunes (baya vital, fibra
    vegetal, piedra pulida, un consumible barato…). **Nunca** distancias largas (nada de 5 km),
    materiales raros, drops de jefes ni objetos caros; el surtido puede acotarse por nivel. La
    interfaz muestra la petición y el botón «Cumplir/Entregar» cuando proceda; las acciones de
    caminar/combatir/descansar/acudir se detectan solas.
- **Efectos de los niveles** (nunca obligatorios para ganar):
  - Disciplina alta: en combate Nimbu responde antes (pequeño bono de iniciativa) y su IA
    autónoma elige mejor; menos probabilidad de distracción si se mantiene la desobediencia suave.
  - Vínculo alto: pequeños bonos estadísticos (p. ej. `+2 %` por tramo, tope `+6 %`), más
    interacciones en la ficha y, en Fase 5, animaciones únicas y alguna evolución especial.
  - Etiquetas cualitativas por tramos (p. ej. 0–24 Baja, 25–49 Media, 50–74 Alta, 75–100
    Excelente) como hoy.
- **Obediencia en combate (D3: desobediencia suave)**: Nimbu **no pierde el turno por dudar**.
  Probabilidad alta de obedecer según Disciplina/Vínculo; si falla, Nimbu **actúa con IA** ese
  turno. Nunca bloquea el progreso.
- **Memoria/personalidad**: se conserva `ia_brumel` (patrones, personalidad, afinidad de estilo);
  se elimina su función de mover las 5 dimensiones de obediencia. El `afinidad` de la memoria
  puede mostrarse como «estilo de juego» o integrarse en el ritual; no debe confundirse con el
  nuevo Vínculo (decidir en Fase 2).

### 4.6 Eliminación de objetos equipables **[NORMATIVO]**

- Se eliminan: **cascos, amuletos, armaduras, accesorios** (y el arma: los 6 espacios de equipo).
- La criatura **no lleva equipo externo**.
- La personalización viene de: **clase, estadísticas, puntos asignados, almas y evoluciones**.
- No hay objetos equipables tradicionales: **la criatura ES el personaje**.

**[ALCANCE TÉCNICO — D8 decidida]**

- Se elimina `EQUIPO`, `ESPACIOS_EQUIPO`, `equipoVacio`, `sanearEquipo`, `equipar`, `desequipar`,
  el catálogo de equipo del admin y la vista `vista_equipo.js`.
- Se eliminan las recetas de casco y amuleto; las tiradas de equipo de la tienda; el amuleto de
  bruma como recompensa de Ignis (se sustituye por oro/alma).
- **Se conservan**: consumibles de combate (bayas, elixires, antídotos, pomadas), materiales,
  pociones de evolución, oro, crafteo de pociones, tienda (sin equipo) y centro médico.
- Migración v3→v4 (D8): se borra `nimbu.equipo`; los objetos de equipo del inventario se borran
  **sin compensación** (solo hay un jugador de pruebas). Se conservan consumibles, materiales,
  pociones, oro y tienda sin equipo. La salud se recalcula con los nuevos atributos.

### 4.7 Sistema de Almas **[NORMATIVO]**

**Concepto**

- Las Almas son la **recompensa exclusiva de jefes**. **No existen almas de enemigos normales.**
- Representan absorber parte de la esencia de una criatura poderosa derrotada.
- Son **coleccionables** y **pueden guardarse**. En el futuro podrán venderse o intercambiarse
  entre jugadores (no se implementa ahora; el modelo de datos debe dejarlo fácil).

**Rarezas (orden creciente)**

1. Normal
2. Rara
3. Épica
4. Legendaria
5. Ancestral

No existe categoría superior a Ancestral. Las Ancestrales son **extremadamente raras**.

**Obtención**

- **Solo los jefes** pueden soltar almas.
- La probabilidad debe ser **baja**, especialmente para Legendarias y Ancestrales.
- Conseguir un Alma Ancestral debe sentirse como un **jackpot**.

**Uso: integración, no equipamiento**

- Las almas **NO se equipan**: se **integran** en la criatura.
- Nimbu tiene **3 ranuras de alma**. Ejemplo: Alma del Fénix + Alma del Titán + Alma del Dragón:
  las tres forman parte permanente de su evolución.
- **Consumo/sustitución**: si las 3 ranuras están ocupadas y el jugador quiere consumir otra alma,
  debe elegir: **mantener las actuales**, **sustituir una** o **perder la antigua**. Las almas
  consumidas **no pueden recuperarse**.

**Extracción**

- Normalmente las almas **no pueden extraerse**.
- Excepción: **Poción de extracción de almas**, objeto **extremadamente difícil de crear** cuyos
  requisitos son **materiales exclusivos de jefes Ancestrales**.
- Permite extraer un alma de Nimbu, guardarla en el inventario/colección y usarla posteriormente.
- Debe ser una mecánica **muy limitada**.

**Efectos**

- **Estadísticas** (p. ej. Alma del Titán: +Vida, +Resistencia).
- **Habilidades pasivas** (p. ej. Alma del Fénix: «Renacimiento» — una vez por combate, si Nimbu
  cae derrotado, revive con un porcentaje de vida).

**Afinidad elemental**

- Las almas deben respetar la identidad de la criatura: una criatura de agua no debería obtener
  sin más una llamarada de fuego.
- **Problema detectado**: si las almas de otros elementos no sirven, los jugadores con criaturas
  de agua no tendrían interés en los jefes de fuego (y viceversa). **Solución**: afinidad parcial
  + **forja de almas** (§4.8).

**Fusión de almas del mismo elemento**

- Si una criatura consigue **3 almas relacionadas con el mismo elemento** (p. ej. Alma de agua,
  Alma marina, Alma del océano ancestral), puede desbloquear una **habilidad especial de ese
  elemento** (fuego, agua…). Crea **builds temáticas**.

**Cambios visuales**

- Almas Normales, Raras, Épicas y Legendarias: **no cambian la apariencia**.
- Almas **Ancestrales**: pueden desbloquear **cambios visuales, auras, animaciones especiales y
  rasgos únicos**. La apariencia debe indicar que la criatura tiene algo excepcional.

### 4.8 Afinidad elemental, forja y fusión

**[PROPUESTA] Afinidad parcial (mejora de la revisión, a confirmar en D1)**

Cada alma tiene un `elemento` (los 9 actuales de `ELEMENTOS`: normal, planta, agua, roca, fuego,
bruma, sombra, cristal, veneno; «hielo» no existe como elemento: Nimbu glacial es agua/cristal).
Cada criatura tiene su(s) elemento(s) de `especie.elementos`. La afinidad entre el elemento del
alma y el de la criatura multiplica el efecto del alma:

- Mismo elemento: **100 %**.
- Elementos afines: **90 %**.
- Neutrales: **70 %**.
- Opuestos: **40 %**.
- Otros intermedios según la matriz de abajo (valores admitidos: 100, 90, 70, 60, 50, 40).

Matriz simétrica propuesta (fila = elemento de la criatura, columna = elemento del alma; ajustable
sin tocar código si vive en `js/datos/almas.js`):

| Criatura \ Alma | normal | planta | agua | roca | fuego | bruma | sombra | cristal | veneno |
|---|---|---|---|---|---|---|---|---|---|
| **normal** | 100 | 70 | 70 | 70 | 70 | 70 | 70 | 70 | 70 |
| **planta** | 70 | 100 | 70 | 90 | 40 | 70 | 60 | 70 | 90 |
| **agua** | 70 | 70 | 100 | 60 | 40 | 90 | 50 | 90 | 60 |
| **roca** | 70 | 90 | 60 | 100 | 70 | 60 | 70 | 90 | 70 |
| **fuego** | 70 | 40 | 40 | 70 | 100 | 50 | 70 | 70 | 70 |
| **bruma** | 70 | 70 | 90 | 60 | 50 | 100 | 90 | 70 | 70 |
| **sombra** | 70 | 60 | 50 | 70 | 70 | 90 | 100 | 60 | 90 |
| **cristal** | 70 | 70 | 90 | 90 | 70 | 70 | 60 | 100 | 60 |
| **veneno** | 70 | 90 | 60 | 70 | 70 | 70 | 90 | 60 | 100 |

- La afinidad escala los bonos numéricos del alma y la potencia de sus pasivas cuantitativas
  (p. ej. un «Renacimiento» al 30 % con afinidad 40 % revive con 12 %). Para efectos binarios,
  decidir caso por caso en el catálogo.
- Con la criatura en su elemento (100 %), el alma rinde al máximo.

**[NORMATIVO] Forja de almas (solución del encargo)**

- Se pueden entregar **3 almas Legendarias** o **3 almas Ancestrales** de **cualquier elemento**
  (nunca por debajo de esas rarezas).
- La forja crea **una nueva alma del elemento principal de la criatura**, de la **misma rareza**
  que las almas fusionadas, **aleatoria** dentro de ese elemento.
- **Nunca sale de rareza menor ni mayor** que las entregadas.
- Así ningún jefe deja de ser interesante para ninguna criatura.

**[REGLAS OPERATIVAS — D6 y D7 decididas]**

- **Forja (D7)**: aprobada como se propuso: se entregan 3 almas Legendarias o 3 Ancestrales de
  cualquier elemento (de la colección, no de las ranuras) y sale 1 alma aleatoria del catálogo del
  elemento principal de Nimbu, de la misma rareza exacta que las entregadas.
- **Fusión elemental (D7)**: **no es una acción ni consume almas**. Las 3 almas siguen ocupando
  las 3 ranuras; si las 3 comparten el mismo `elemento` **y las 3 son Legendarias o Ancestrales
  (≥ Legendaria)**, se activa una **habilidad especial elemental** extra, usable **1 vez por
  combate**, que no ocupa plaza de las 5 habilidades normales. Con almas por debajo de Legendaria
  (o de elementos mezclados) no pasa nada. Si se sustituye una de las 3, la fusión se pierde.
  Nombres orientativos: agua «Marea Viva», fuego «Ira Ígnea», planta «Raíces Devoradoras», roca
  «Corazón de Piedra», bruma «Manto de Niebla», sombra «Eclipse», cristal «Prisma Arcano», veneno
  «Plaga», normal «Esencia Pura». Detalle menor a confirmar: si se admite mezclar Legendaria y
  Ancestral (por defecto sí, si las 3 son ≥ Legendaria).
- Catálogo mínimo de la Fase 4: al menos 2 almas por elemento (una Normal/Rara y una
  Épica/Legendaria) + 1 Ancestral por elemento; se amplía en Fase 5. Ejemplos canónicos del
  encargo: **Alma del Titán** (+Vida, +Resistencia; Épica), **Alma del Fénix** («Renacimiento»),
  **Alma del Dragón**, **Alma del Océano** (Ancestral, agua).
- **Rareza en jefes (D6: solo Ignis por ahora)**: no se añaden jefes nuevos hasta que el usuario
  produzca su arte. **Ignis** (fuego, nivel 85) es el único que suelta almas. Primera victoria:
  alma **Normal** de fuego garantizada (desbloquea el sistema). Victorias posteriores: tirada de
  alma (p. ej. 35 %) y, si cae, rareza por pesos: Normal 70 %, Rara 22 %, Épica 6,5 %, Legendaria
  1,3 %, Ancestral 0,2 % (sin pity en la primera versión). El catálogo de `js/datos/almas.js`
  cubre todos los elementos como datos y el **Admin** puede dar almas para probar; cuando existan
  jefes nuevos solo habrá que añadir su tabla de drop.
- **Extracción**: `pocion_extraccion_alma` en `objetos.js` (tipo poción, no se vende en tienda),
  receta con materiales exclusivos de jefes Ancestrales (p. ej. «esencia ancestral»,
  «fragmento de yunque»…). Al usarla desde la ficha: se elige una de las 3 ranuras, el alma vuelve
  a la colección y la ranura queda libre. No se puede extraer de una criatura que no sea Nimbu
  (en el futuro habrá más criaturas; el motor será genérico).

### 4.9 Mejoras propuestas por la revisión (estado: a confirmar en D1)

Estas propuestas venían en la revisión que acompañó al encargo. Se documentan íntegras y se
marcan como **pendientes de confirmación**; la propuesta por defecto es incluirlas por fases.

#### 4.9.1 Identidad de crecimiento por especie

Cada especie tendría su tabla de crecimiento (ver §4.2). **Fase 1**.

#### 4.9.2 Especialización

- Al llegar a niveles clave (**20, 40 y 60**) aparece una **decisión irreversible**.
- Ejemplo Tanque → **Guardián**, **Coloso** o **Protector**.
- Cada especialización cambia ligeramente el crecimiento futuro.
- Objetivo: que incluso dos tanques construidos igual acaben diferenciándose.
- **[PROPUESTA]** Datos en `js/datos/especializaciones.js`: por clase, 3 opciones por hito con
  `crecimiento` extra (modificadores a la ganancia por nivel) y un rasgo menor. Se guarda
  `nimbu.especializacion = { nivel20: id, nivel40: id, nivel60: id }` (o lista). Aviso: el nivel
  60 coincide con la evolución final de Nimbu (nivel 60); conviene revisar si se mantiene 20/40/60
  o se desplaza a 20/40/70. **Fase 5**.

#### 4.9.3 Almas que crecen

- Un alma deja de ser fija: gana historia. Ejemplo: **Alma del Titán (Épica)** tras derrotar 200
  enemigos y absorber 50.000 de daño desbloquea **Titán Despierto** (misma alma, nuevo efecto).
- **[PROPUESTA]** `alma.progreso = { enemigos: 0, danioAbsorbido: 0 }` por alma integrada; al
  alcanzar umbrales definidos en datos cambia a su forma despierta (nombre, efecto y, si aplica,
  visual). Los contadores se alimentan en `combate.js`/`principal.js`. **Fase 5**.

#### 4.9.4 Builds híbridas

- Ninguna build debe ser inviable. Ejemplos: un tanque con inteligencia con pasivas que escalan
  con vida; un mago con fuerza con habilidades mágicas que potencian ataques físicos.
- **[PROPUESTA]** Se cubre con (a) ataques físicos/especiales escalando por stats distintas,
  (b) pasivas de alma con escalado cruzado (`escalaCon: 'vida' | 'resistencia' | ...`), y
  (c) revisión de habilidades para que ninguna castigue una inversión mixta. **Fase 4–5**.

#### 4.9.5 Energía: nunca un turno muerto

- 5 % de energía máxima por turno; ataque básico +10; esquivar +5; derrotar enemigo +20; algunas
  habilidades recuperan energía. **Fase 1** (ver §4.4).

#### 4.9.6 Niveles de obediencia

- Disciplina alta: responde más rápido, menos tiempo para ejecutar órdenes, IA más eficiente
  cuando actúa sola.
- Vínculo alto: pequeñas bonificaciones estadísticas, animaciones únicas, más interacciones,
  algunas evoluciones especiales.
- Nunca obligatorio para ganar; debe sentirse como cuidar de una mascota, no como una tarea
  diaria. **Fase 2** (base) y **Fase 5** (animaciones/evoluciones).

#### 4.9.7 Progresión escalonada

- Niveles 1–10: experiencia, estadísticas y vínculo.
- Primer jefe: desbloqueo del sistema de Almas.
- Nivel 20: primera especialización.
- Mitad del juego: forja de almas y afinidades avanzadas.
- Final del juego: Almas Ancestrales, fusiones y rasgos únicos.
- **[PROPUESTA]** Implementar desbloqueos derivados (sin booleans manuales salvo que haga falta):
  almas visibles desde la primera victoria contra un jefe; forja desde nivel ~40 y con al menos
  3 almas Legendarias/Ancestrales; fusión elemental desde que haya 3 almas del mismo elemento;
  especializaciones por nivel. La UI oculta lo que aún no aplica. **Fase 4–5**.

#### 4.9.8 Rasgos Ancestrales

- Además del aura, un Alma Ancestral otorga un **Rasgo Ancestral**: una característica única que
  no existe en almas inferiores. Ejemplos de la revisión:
  - Ignora la primera muerte del combate.
  - Los ataques críticos dejan una quemadura permanente.
  - Los ataques de agua crean charcos que modifican el terreno.
  - Cada 30 segundos invocas un espíritu aliado (adaptar a turnos: p. ej. cada 3 turnos).
  - La primera habilidad utilizada no consume energía.
  - Ganas inmunidad a un estado alterado concreto.
- Una Ancestral no es «más números»: cambia la forma de jugar.
- **[PROPUESTA]** Motor de rasgos por hooks en `combate.js` (`alMorir`, `alCriticar`,
  `alUsarHabilidad`, `alIniciarTurno`, `inmunidadEstado`). Empezar con 3–4 rasgos implementados y
  el resto como datos hasta Fase 5. El rasgo debe verse en la ficha y en el registro de combate.
  **Fase 5**.

### 4.10 Identidad final de Nimbu **[NORMATIVO]**

1. Su especie/clase inicial.
2. Cómo se reparten sus estadísticas.
3. Sus decisiones de combate.
4. Su relación con el jugador.
5. Las almas que ha absorbido.
6. Las evoluciones especiales que ha desbloqueado.

No hay objetos equipables tradicionales. **La criatura ES el personaje.**

---

## 5. Modelo de datos objetivo y migración (esquema v4)

> **[PROPUESTA]** Estructura concreta; se valida al implementar la Fase 1 y se actualiza
> `docs/modelo_datos.md`.

### 5.1 Forma propuesta de `nimbu`

```json
{
  "especie": "nimbu",
  "nombre": "Nimbu",
  "nivel": 1,
  "xp": 0,
  "puntosLibres": 0,
  "puntosAsignados": { "vida": 0, "fuerza": 0, "inteligencia": 0, "resistencia": 0, "agilidad": 0, "energia": 0 },
  "especializacion": null,
  "habilidades": ["golpe_basico", "pulso_bruma", "velo_bruma", "chorro"],
  "habilidadesAprendidas": [],
  "habilidadesRechazadas": [],
  "evoluciones": [],
  "almas": [null, null, null],
  "obediencia": { "disciplina": 50, "vinculo": 45 },
  "relacion": { "fecha": "YYYY-MM-DD", "acariciado": false, "peticion": null, "peticionCumplida": false, "ultimaEvaluacion": null },
  "memoria": { "version": 1, "eventos": [], "contadores": {}, "tendencias": {}, "personalidad": "En formación", "afinidad": 50 },
  "ritmo": { "version": 1, "horasActivas": [], "horasEntrenamiento": [], "horasDespertar": [], "horasSueno": [], "ultimoDespertar": null, "ultimoEntrenamiento": null, "ultimoSueno": null },
  "actividad": { "version": 1, "fecha": "YYYY-MM-DD", "hoy": {}, "total": {}, "puntos": 0, "ultimo": null },
  "salud": 24
}
```

- **Se eliminan de `nimbu`**: `entrenamiento`, `puntosHabilidad`, `equipo` y las dimensiones
  `confianza`, `independencia`, `estres` de `obediencia`.
- `almas`: array de longitud fija 3 con `almaId` o `null` (ranuras integradas, en orden).
- `puntosAsignados`: contadores de puntos libres invertidos por estadística.
- `especializacion`: `null` o `{ "nivel20": "id", "nivel40": "id", "nivel60": "id" }` (si D1 la
  aprueba).

### 5.2 Raíz de la partida

```json
{
  "esquema": 4,
  "version": "0.x.0",
  "almas": { "objetos": { "alma_titan": 1 } },
  "desbloqueos": { "almas": false, "forja": false, "fusion": false },
  "nimbu": {},
  "inventario": { "oro": 50, "objetos": {} },
  "mundo": {},
  "jefesDerrotados": {},
  "ajustes": {}
}
```

- `almas.objetos`: colección de almas guardadas (no integradas) por `almaId` → cantidad (tope
  razonable, p. ej. 999). Alternativa: lista de instancias si en el futuro cada alma guarda
  progreso propio; decidir al implementar §4.9.3 (se puede migrar de contador a lista entonces).
- `desbloqueos`: opcional si se derivan de nivel/jefes; sirve para no recalcular y para la UI.
- El resto de la raíz (`jugador`, `nido`, `ajustes`, `mundo`, `jefesDerrotados`) no cambia.

### 5.3 Migración v3 → v4

1. `esquema = 4`.
2. `nimbu.entrenamiento` y `nimbu.puntosHabilidad` se convierten en puntos libres:
   `puntosLibres = puntosHabilidad + entrenamiento` (cada punto ganado se conserva; 1:1). Si D5
   cambia el valor del punto, aplicar el factor correspondiente.
3. `nimbu.equipo` se elimina. Los objetos de equipo que hubiera en `inventario.objetos` se
   borran **sin compensación** (D8: solo hay un jugador de pruebas).
4. `obediencia`: `disciplina = disciplina` antigua; `vinculo = round((vinculo + confianza) / 2)`
   (se conserva parte de la relación emocional de la Confianza; alternativa: solo `vinculo`).
   Se descartan `independencia` y `estres`.
5. `puntosAsignados` a ceros; `almas: [null, null, null]`; `almas.objetos: {}`; `relacion`
   inicial; `especializacion: null`.
6. `salud` se acota al nuevo `saludMax`; si el jugador tenía equipo que subía salud, se recalcula.
7. Cualquier campo desconocido se ignora (como hoy). `sanearPartida` debe aceptar datos v3 sin
   pasar por migrar (por si se importa una partida vieja por JSON).

### 5.4 Saneado y compatibilidad

- `sanearPartida` sigue sin lanzar nunca; `normalizarAlmas`, `normalizarPuntosAsignados`,
  `normalizarRelacion`, `normalizarObediencia` (nueva) validan rangos e ids.
- `especieCompaneroValida` se mantiene (`nimbu`, `nimbu_evo`, `nimbu_evo2`, `nimbu_evo_final`).
- `docs/modelo_datos.md` se actualiza en la misma fase que el código; Supabase (fase 5 antigua)
  sigue sin implementar: anotar que las tablas `equipamiento` desaparecen y que habrá
  `almas`/`nimbu_almas`.

---

## 6. Plan de implementación por fases

> Cada fase termina con: pruebas en verde, `README.md` actualizado, `CHANGELOG.md` y `docs/`
> tocados, y fila en §10. Las fases 1 y 2 son la base; 3–5 dependen de D1–D8.

### Fase 1 — Núcleo de progresión, estadísticas y combate sin entrenamiento

**Objetivo:** sustituir el sistema de entrenamiento y el modelo de 5 atributos por el nuevo modelo
de 6 estadísticas con crecimiento automático + puntos libres, y adaptar el combate (físico/mágico,
Resistencia única, esquiva, energía). Sin equipo todavía (Fase 3) salvo que se decida fusionar.

- [ ] 1.1 Datos: añadir `energia` a `base` y `crecimiento` de todas las especies de
      `js/datos/especies.js`; fijar la clase/naturaleza de cada especie (D2) y crear
      `js/datos/clases.js` con las tablas de crecimiento si se aprueba.
- [ ] 1.2 Constantes: `PUNTOS_LIBRES_POR_NIVEL`, `VALOR_PUNTO`, `COEF_MITIGACION`,
      `REGEN_ENERGIA_PCT`, `ENERGIA_GOLPE_BASICO`, `ENERGIA_ESQUIVA`, `ENERGIA_VICTORIA`,
      `PROB_ESQUIVA_MAX`…; eliminar `PUNTOS_HABILIDAD_POR_NIVEL`/`CURACION_SUBIR_NIVEL` o dejarlas
      sin uso.
- [ ] 1.3 `js/motor/atributos.js`: `NOMBRES_ATRIBUTOS` = `['vida' (o vitalidad), 'fuerza',
      'inteligencia', 'resistencia', 'agilidad', 'energia']`; `atributosBase` con crecimiento por
      especie; `aplicarPuntosLibres`; sin entrenamiento/equipo/arquetipos (según D2); `saludMax`
      y mitigación derivadas de Resistencia; `poderBaseAtaque` sin entrenamiento.
- [ ] 1.4 `js/motor/velocidad.js`: sin entrenamiento/equipo; `probabilidadEsquiva`.
- [ ] 1.5 `js/motor/combate.js`: daño físico con Fuerza y especial con Inteligencia; mitigación
      única por Resistencia; esquiva; energía nueva (5 %/turno, básico +10, esquiva +5, victoria
      +20, habilidades que recuperan); `golpe_basico` generador; actualizar `decisionIA`,
      `accionesDisponibles`, `pronosticoHabilidad`, `simularCombate`; estados `modDefensa` →
      `modResistencia`.
- [ ] 1.6 `js/motor/progresion.js`: `otorgarXp` devuelve niveles y `puntosLibresGanados`;
      `resumenSubidaNivel(antes, despues)` para la pantalla; sin puntos de habilidad.
- [ ] 1.7 `js/nucleo/estado.js` + `js/nucleo/guardado.js`: esquema **v4**, `crearNimbuInicial`,
      `sanearPartida`, migración v3→v4, pruebas de migración.
- [ ] 1.8 `js/principal.js`: quitar `entrenar()` y el gasto de puntos; `otorgarXp` → abrir
      pantalla de subida; aplicar puntos libres; pasar `puntosAsignados` a la spec de combate.
- [ ] 1.9 UI: pantalla/modal de subida de nivel (nivel, stats antes/después, puntos automáticos,
      puntos libres con botones); ficha con nuevas stats y reparto de puntos pendientes; fuera
      «Entrenar»; admin actualizado (subir nivel usa la pantalla; quitar entrenamiento).
- [ ] 1.10 Pruebas: actualizar las afectadas; añadir pruebas de crecimiento, puntos libres, daño
      físico vs mágico, Resistencia única, esquiva, energía, migración v3→v4.
- [ ] 1.11 Balance: adaptar `pruebas/simulacion_balance.mjs` (sin equipo/entrenamiento) y
      regenerar `docs/balance.md` con los nuevos números.

**Criterio de aceptación:** `npm test` en verde; una partida v3 se carga y migra sin perder nivel,
XP ni puntos; subir de nivel muestra la pantalla con antes/después y permite repartir puntos;
ningún combate de prueba dura 1–2 turnos por muerte súbita en niveles medios.

### Fase 2 — Obediencia de relación (Disciplina y Vínculo)

- [ ] 2.1 `js/motor/obediencia.js`: dos dimensiones; `normalizarObediencia`, `obedienciaInicial`,
      etiquetas; `evaluarOrden` según D3.
- [ ] 2.2 `js/motor/relacion.js`: ritual diario (acariciar + petición), sorteo de petición,
      evaluación al cambiar de día, subida/bajada de Disciplina por caminar/combatir, decadencia
      con gracia y topes.
- [ ] 2.3 `js/motor/ia_brumel.js`: desacoplar de las dimensiones eliminadas; conservar
      personalidad/afinidad de estilo (decidir si se muestra o se integra en el ritual).
- [ ] 2.4 `js/principal.js`: enganchar movimiento del día y combates a Disciplina; evaluación
      diaria al cargar/arrancar; acciones de acariciar y cumplir petición.
- [ ] 2.5 UI: tarjeta de relación en la ficha (Disciplina, Vínculo, petición del día, botón
      acariciar, estado del ritual); fuera las 5 dimensiones.
- [ ] 2.6 Efectos suaves (D3): iniciativa/IA/bonos de Vínculo; nunca obligatorios.
- [ ] 2.7 Pruebas de relación y obediencia; migración revisada.

**Criterio de aceptación:** el jugador entiende en una línea qué hacer hoy (acariciar + cumplir
petición); perderse un día baja el vínculo lentamente y nunca bloquea el progreso.

### Fase 3 — Eliminación de objetos equipables

- [ ] 3.1 `js/datos/objetos.js`: fuera `EQUIPO`, `ESPACIOS_EQUIPO`, recetas de equipo; recompensa
      de Ignis sin amuleto (oro/alma).
- [ ] 3.2 `js/motor/inventario.js`: fuera `equipar`, `desequipar`, `equipoVacio`, `sanearEquipo`,
      `esEquipo`; tipos `consumible | pocion | material`.
- [ ] 3.3 Fuera `js/interfaz/vista_equipo.js` y tarjeta «Equipo» de la ficha; mochila sin categoría
      equipo; admin sin catálogo de equipo.
- [ ] 3.4 Limpiar `equipo` de `combate.js`, `velocidad.js`, `atributos.js`, `evolucion.js`,
      `estado.js`, `principal.js` (lo que no haya caído ya en Fase 1).
- [ ] 3.5 Migración v3→v4: borrar equipo del inventario sin compensación (D8).
- [ ] 3.6 Pruebas y documentación.

### Fase 4 — Almas: núcleo del sistema

- [ ] 4.1 `js/datos/almas.js`: `RAREZAS_ALMA`, `ELEMENTOS`, matriz de afinidad, catálogo `ALMAS`,
      `FUSION_ELEMENTAL`, tablas de drop por jefe, constantes de forja/extracción.
- [ ] 4.2 `js/motor/almas.js`: colección (añadir/quitar/contar), `bonosAlma(alma, elemento)`
      escalados por afinidad, `integrarAlma` (ranuras, mantener/sustituir/perder),
      `extraerAlma` (poción), `forjarAlmas` (3 leg. o 3 anc. → 1 del elemento de Nimbu, misma
      rareza), `fusionElementalActiva`, `pasivasDeAlmas`, `rasgosDeAlmas`.
- [ ] 4.3 `js/motor/combate.js`: aplicar bonos de almas a atributos; hooks de pasivas
      (`alMorir` → Renacimiento, `alIniciarTurno`, `alGanarEnergia`, inmunidades…); mensajes en el
      registro; `crearCombatiente` recibe `almas` y elemento.
- [ ] 4.4 Jefes (D6): **no se añaden jefes nuevos** (el usuario debe producir su arte). Solo
      Ignis suelta almas; el catálogo cubre todos los elementos como datos y el Admin permite dar
      almas para probar.
- [ ] 4.5 Extracción: objeto `pocion_extraccion_alma`, receta con materiales de jefes
      ancestrales (placeholder hasta D6), uso desde la ficha.
- [ ] 4.6 UI: tarjeta «Almas» en la ficha (3 ranuras, bonos, afinidad, fusión activa, pasivas);
      flujo de integración con confirmación de pérdida; colección de almas en la mochila o
      pestaña propia; mensajes de botín de jefe; admin para dar almas y probar drops.
- [ ] 4.7 Pruebas: afinidad, bonos, ranuras, sustitución, extracción, forja, fusión, pasivas
      (Renacimiento), drop de jefe, migración/saneado de almas.
- [ ] 4.8 `docs/` y README: documentar el sistema de almas y la economía de jefes.

### Fase 5 — Contenido y profundización (según D1)

- [ ] 5.1 Especializaciones (20/40/60): datos, motor, UI, efecto en crecimiento, pruebas.
- [ ] 5.2 Almas que crecen (contadores y forma despierta).
- [ ] 5.3 Rasgos Ancestrales (3–4 implementados + resto en datos) y auras/animaciones.
- [ ] 5.4 Habilidades de fusión elemental para los 9 elementos.
- [ ] 5.5 Nuevos jefes y materiales exclusivos; progresión escalonada (desbloqueos de UI).
- [ ] 5.6 Evoluciones especiales por Vínculo alto y animaciones únicas.
- [ ] 5.7 Pasada final de balance, `docs/balance.md`, `CHANGELOG.md`, subida de versión.

---

## 7. Balance: propuestas iniciales y criterios

- **Objetivos de combate** (revisión del encargo): evitar muertes de un golpe, combates demasiado
  cortos y falta de estrategia; que haya tiempo para decidir. Referencia propuesta: combates
  normales de **5–12 turnos**; jefes de **10–20 turnos**; ninguna muerte en 1 turno salvo
  diferencia enorme de nivel.
- **Puntos de partida para la simulación:** curvas de crecimiento por especie (6 stats), 2 puntos
  libres/nivel, mitigación por Resistencia 0,55, esquiva tope 30 %, energía 5 %/turno + básico +10.
  Todos los números viven en constantes/datos para ajustarlos sin tocar reglas.
- **Cómo medir:** `npm run balance` (semilla fija 20261219, 300 combates/celda) debe actualizarse
  a specs sin equipo/entrenamiento y con probabilidades de habilidades nuevas; registrar tasas de
  victoria y turnos medios por nivel en `docs/balance.md`.
- **Criterios de aceptación de balance (orientativos):** con build «natural» (solo puntos
  automáticos) el win rate contra enemigos de nivel similar ronda 50–70 %; builds especializadas
  (tanque puro, daño puro) cambian el perfil (más supervivencia vs más daño) sin volverse
  inviables; Ignis sigue siendo un reto de nivel alto pero derrotable con preparación.
- **Jefes y almas:** no hay cifras definitivas hasta D6; las probabilidades iniciales están en
  §4.8 y se ajustan con la tabla de jefes.

---

## 8. Decisiones de diseño (D1–D9): respuestas del usuario (2026-12-20)

> La tabla de abajo conserva las preguntas tal como se plantearon; las **respuestas y su
> consecuencia** están en §8.1. Puntos menores aún abiertos en §8.2.

| # | Pregunta | Opciones | Propuesta por defecto | Bloquea |
|---|---|---|---|---|
| **D1** | ¿Qué mejoras de la revisión entran en el overhaul? | a) Todas por fases; b) Base + afinidad/forja/energía/obediencia (sin especializaciones, almas que crecen ni rasgos por ahora); c) Solo el diseño original | **a) Todas por fases** (especialización, almas que crecen y rasgos en Fase 5) | Fases 4–5 |
| **D2** | ¿Cómo se modela la clase de criatura? | a) Sustituir los 7 arquetipos por 5 clases de crecimiento (Tanque, Guerrero, Mago, Ágil, Equilibrado) con tabla por especie; b) Conservar los 7 arquetipos como modificadores de combate y añadir una clase de crecimiento aparte; c) Otra | **a)** modelo único y limpio | Fase 1 |
| **D3** | ¿Cómo afecta la obediencia al combate? | a) Solo ventajas (Nimbu siempre ejecuta; disciplina/vínculo dan bonos suaves); b) Desobediencia suave (probabilidad alta de obedecer; si falla actúa con IA, no pierde el turno); c) Como ahora (puede dudar y perder el turno) | **b)** | Fase 2 |
| **D4** | ¿Qué petición diaria hace Nimbu en el ritual de Vínculo? | a) Mixta: acción (caminar X m, ganar un combate, descansar en el nido) o producto concreto; b) Solo productos de la mochila; c) Solo acciones | **a) Mixta**; si no se cumple acariciar + petición, −1 vínculo al cambiar el día con tope por ausencia | Fase 2 |
| **D5** | ¿Puntos libres por nivel y cuánto vale cada punto? | a) 2 pts/nivel; Vida +8, Fuerza/Inteligencia/Resistencia/Agilidad +2, Energía +4; pantalla por nivel en cola; b) 1 pt/nivel con más peso (Vida +12, resto +3, Energía +6); c) 3 pts/nivel más finos (Vida +6, resto +1,5, Energía +3); d) Otra | **a)** | Fase 1 |
| **D6** | ¿Cómo se prueban las almas si solo existe Ignis (nivel 85)? | a) Añadir 2 jefes nuevos de otros elementos y niveles (p. ej. ~12–15 y ~35–40) con sus almas; b) Solo Ignis por ahora (sistema data-driven; almas por Admin); c) Jefes de prueba solo en Admin | **a)** en Fase 4, con Ignis como jefe de fuego de alto nivel | Fase 4 |
| **D7** | ¿Reglas de fusión elemental y forja? | a) Fusión automática con las 3 ranuras del mismo elemento (no consume; habilidad extra 1/combate fuera del cupo de 5); forja: 3 legendarias o 3 ancestrales sobrantes → 1 aleatoria de esa rareza del elemento principal; b) Fusión como acción que consume las 3 almas; c) Solo forja por ahora | **a)** | Fase 4 |
| **D8** | ¿Qué pasa con consumibles, tienda y equipo de partidas viejas? | a) Se conservan consumibles/materiales/pociones/oro/tienda sin equipo; el equipo antiguo se borra y se compensa con oro (su precio); b) Se borra sin compensación; c) Otra | **a)** | Fases 1/3 |
| **D9** | ¿Cuándo empezamos a implementar? | a) Ya, Fase 1 con los valores propuestos y luego iteramos; b) Primero revisar este documento y decidir D1–D8; c) Solo documentar por ahora | **a)** tras responder D1–D8 | Todas |

---

## 9. Registro de decisiones tomadas

| Fecha | Decisión | Respuesta del usuario | Consecuencia |
|---|---|---|---|
| 2026-12-20 | D0 — Crear este documento | Sí (encargo) | `overhaul.md` creado; sin cambios de código |
| 2026-12-20 | D1–D9 | Respondidas (ver §8.1) | Diseño cerrado; Fase 1 pendiente para la próxima sesión |

### 8.1 Resoluciones (2026-12-20)

| # | Respuesta del usuario | Consecuencia |
|---|---|---|
| D1 | Entran todas las mejoras por fases | Especializaciones, almas que crecen, rasgos ancestrales, visuales y builds híbridas en Fases 4–5 |
| D2 | Las clases sustituyen a los 7 arquetipos; se mantienen los elementos (eléctrico, agua, roca, fuego y veneno) | `js/datos/clases.js` con 5 clases de crecimiento; fuera los multiplicadores de arquetipo. **Reconciliar con D2-bis (§8.2)** |
| D3 | Desobediencia suave | Nimbu nunca pierde el turno por dudar; si falla, actúa con IA |
| D4 | Petición mixta pero modesta | Paseos ~100 m, combate, nido, tienda/Centro Médico, materiales comunes básicos; nada exótico, lejano ni de jefes |
| D5 | Puntos libres a criterio del balance | Empezar por 2 pts/nivel con la tabla de §4.2 y ajustar con la simulación |
| D6 | Sin jefes nuevos por ahora | Solo Ignis suelta almas; catálogo de todos los elementos como datos y Admin para dar almas |
| D7 | Fusión pasiva (no consume) con 3 almas del mismo elemento, solo desde Legendaria; forja aprobada | 3 ranuras con almas del mismo elemento ≥ Legendaria → habilidad elemental extra 1/combate; forja 3 leg./3 anc. → 1 aleatoria del elemento principal |
| D8 | Equipo viejo borrado sin compensación | Migración v3→v4 sin oro de compensación; consumibles/materiales/pociones/oro/tienda se conservan |
| D9 | La Fase 1 empieza en la próxima sesión | Sin cambios de código en la sesión de diseño |

### 8.2 Puntos menores abiertos (confirmar al llegar a ellos)

- **D2-bis — Elementos**: el usuario nombró «eléctrico, agua, roca, fuego y veneno», pero el
  código actual (0.17.0) tiene `normal, planta, agua, roca, fuego, bruma, sombra, cristal, veneno`
  y **no existe eléctrico**. Antes de tocar datos/afinidad: decidir si se añade «eléctrico» y se
  conserva el resto, o si el conjunto queda en los cinco nombrados. Afecta a especies, habilidades,
  matriz de afinidad y forja.
- **Fusión con rareza mixta**: por defecto se admite que las 3 almas sean ≥ Legendaria aunque se
  mezclen Legendaria y Ancestral; confirmar.
- **Economía de puntos libres**: valores iniciales de §4.2 sujetos a la simulación de balance.

---

## 10. Registro de progreso

| Fecha | Fase | Cambios | Archivos | Pruebas |
|---|---|---|---|---|
| 2026-12-20 | 0 | Documento maestro creado (`overhaul.md`) y enlace añadido en `README.md`. Sin cambios de código de juego. | `overhaul.md`, `README.md` | Línea base verificada: `npm test` (159) |
| 2026-12-20 | Diseño | Decisiones D1–D9 cerradas (§8.1). Sin cambios de código. Resumen de traspaso para la próxima sesión; Fase 1 pendiente. | `overhaul.md`, `README.md` | Línea base verificada: `npm test` (159) |

> Al implementar una fase, añade una fila aquí con: fecha, fase, resumen de cambios, archivos
> tocados, resultado de `npm test` / `npm run balance` y cualquier decisión nueva (con su fila en
> §9).

---

## 11. Verificación y comandos

```bash
cd C:\Users\Usuario\Desktop\PETXANTE

# Pruebas del motor (Node)
npm test

# Simulación de balance (semilla fija)
npm run balance

# Comprobación rápida de sintaxis de un módulo
node --check js/motor/combate.js

# Servidor local
npm start
```

- Interfaz de pruebas: pestaña **Admin** del juego (niveles, evolución, objetos, oro…). Debe
  actualizarse en cada fase para seguir siendo útil (p. ej. dar almas, fijar puntos libres).
- Al cerrar cada fase: `npm test` en verde, `docs/balance.md` regenerado si cambian cifras,
  `docs/modelo_datos.md` actualizado si cambia el esquema, `README.md` y `CHANGELOG.md` al día.
