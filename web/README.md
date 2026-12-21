# PETXANTE 0.17.0 — Ritmo de combate legible

RPG de criaturas basado en el mundo real y en el GPS, ambientado en **Vilamarxant**.
Proyecto nuevo (antes llamado LUMEN; sin relación con la versión antigua de LUMEN).
Carpeta local: `C:\Users\Usuario\Desktop\PETXANTE\web` (monorepo `PETXANTE`, ver README raíz).
Última actualización de este documento: 2026-12-20.

> **Overhaul en diseño cerrado (2026-12-20):** el rediseño de progresión, estadísticas, obediencia
> y almas está especificado en [`overhaul.md`](./overhaul.md), con las decisiones D1–D9 tomadas
> (§8.1) y la Fase 1 pendiente de arrancar. Ninguna fase está implementada todavía.

> **Estado: versión 0.17.0 jugable en local (navegador de escritorio).** Motor 2.0, datos de
> prueba, persistencia en `localStorage` (**esquema v3**) con **cuentas y partida en la nube
> local** (Supabase local), mundo determinista por hábitats de Vilamarxant, **Nimbu** como
> compañero con retrato y pin propio, **ritmo y entrenamiento físico**, **interacción a menos de
> 20 m**, **cadena de evolución completa Nimbu → Nimbu radiante → Nimbu abisal → Nimbu glacial**
> y **aprendizaje de habilidades** (máximo 5) integrados en la ficha, el combate y el guardado,
> con **159 pruebas en verde**. La **0.17.0** añade el **ritmo de combate legible**: las líneas
> del turno se reproducen paso a paso (aviso, ataque, daño, curación, defensa o fallo) con poses
> por lado, mensaje en curso, números flotantes de 2,4 s, bloqueo de la entrada mientras dura el
> turno y pausa final para ver la pose de victoria o derrota. La **0.16.0** añadió **efectos de
> combate visibles**: números flotantes de daño, crítico, daño mitigado, curación, energía y
> defensa sobre cada sprite, el
> efecto estimado en las tarjetas de poder (daño, mitigación, curación, estado…) y en los
> consumibles, y `efectos` estructurados en el registro de combate. La **0.15.0** añadió el
> **nido dinámico** (lo establece y muda el jugador una vez al día), las **tarjetas de poder** en
> el submenú Luchar (poder, precisión, coste de energía y tipo), el **combate con imagen de
> fondo** y los sprites encajados en sus círculos (con **Mopi** reducido un poco y su pin del
> mapa ajustado) y el modelo de **sesión de entrenamiento** (1 XP/50 m = 20 XP/km, ×30 a los
> 10 km, correr +50 %, reinicio tras 30 min o cambio de día).
> Las tres formas de Nimbu tienen **animaciones propias** (26 animaciones y
> 287 PNG cada una) integradas en la ficha, el pin del mapa y el combate, con los retratos fijos
> como respaldo, y cada salto reproduce **su vídeo a pantalla completa** (1280×720, H.264, con
> sonido); el **mapa de Vilamarxant** usa teselas en vivo de Esri World Street Map con un filtro
> **anime pastel** (grises claritos y beige muy claro) que conserva los nombres de calles y
> urbanizaciones; en la **derrota** se ve la animación de debilitamiento (una sola vez, y Nimbu se
> queda en el suelo) y el resumen espera al botón **Salir**. Las especies actuales son de prueba y se sustituirán por las definitivas; el
> balance fino queda pendiente. Incluye una pestaña **Admin** de pruebas (niveles, evolución,
> objetos y oro). Ver `CHANGELOG.md`, `docs/modelo_datos.md` y `docs/balance.md`.

---

## 1. Qué es PETXANTE

La idea central no es llenar un mapa de criaturas para capturarlas sin parar, sino convertir la
exploración real en una experiencia de descubrimiento: encontrar criaturas escasas, especiales y
coherentes con su entorno, desarrollar a un compañero y combatir con progresión a largo plazo.

Pilares del proyecto:

- Exploración geográfica real (mapa Leaflet + GPS, teselas en vivo de Esri World Street Map con
  filtro anime pastel).
- Criaturas con identidad, atributos y comportamiento; hábitats coherentes (agua, roca, montaña…).
- **Nimbu** (antes Brumel) como compañero que crece, evoluciona, aprende habilidades y desarrolla
  personalidad.
- **Ritmo vital** (horas de despertar, entrenar y dormir) y **entrenamiento físico** con el GPS:
  caminar o correr da XP y modifica los atributos según la hora.
- **Evolución** por nivel + poción fabricada con materiales del entorno, con sprites propios.
- **Habilidades** relacionadas con el elemento de la criatura, con oferta cada 10 niveles y
  máximo de 5 habilidades conocidas.
- Combate estratégico por turnos con iniciativa real basada en velocidad y morfología.
- Equipamiento (6 espacios: cabeza, parte superior, parte inferior, amuleto, arma, accesorio) e inventario.
- Jefes y encuentros especiales (primero **Ignis**, nivel 85, con mecánicas por fases).
- Progresión hasta nivel 100.
- Persistencia de la partida (primero `localStorage`; después backend local con Supabase en Docker).
- Arquitectura modular preparada para añadir contenido sin rehacer el juego.

Objetivo final (1.0): RPG GPS de criaturas con mundo persistente donde el jugador explora, encuentra
criaturas por hábitat, adopta y desarrolla compañeros, entrena y equipa, combate, derrota jefes,
fabrica equipo, descubre eventos y conserva toda su progresión, con interfaz móvil y escritorio.

### Progresión (fórmula del documento maestro)

- XP para pasar del nivel `n` al `n+1`: `XP(n) = 120 + 35n + 5n^1.30` (nivel máximo 100).
- Al subir de nivel: +1 nivel, +1 punto de habilidad y +10 de salud.
- Daño básico de Nimbu: `floor(14 + random()*8 + nivel*2 + rangoEntrenamiento*2)`.
- La suma acumulada hasta nivel 100 la calcula `xpAcumuladaHasta(100)`: verificado, **270.681 XP**.

### Arquetipos enemigos (7) y multiplicadores

| Arquetipo | Vida | Daño | Defensa | Función |
|---|---|---|---|---|
| Tank | 1,55 | 0,72 | 1,25 | Resistente |
| Aggressive | 0,88 | 1,48 | 0,72 | Daño elevado |
| Poison | 1,08 | 0,94 | 0,92 | Veneno |
| Burn | 1,02 | 1,16 | 0,88 | Quemaduras |
| Control | 1,12 | 0,82 | 1,05 | Ralentización/control |
| Freeze | 1,10 | 0,90 | 1,08 | Congelación |
| Balanced | 1,00 | 1,00 | 1,00 | Equilibrado |

Regla de diseño ya fijada: **el arquetipo no sustituye la biología**. Un golem agresivo sigue
siendo pesado; el arquetipo modula estadísticas, pero no convierte una criatura en veloz.

Tramos de escalado de enemigos previstos: 1–10, 11–25, 26–45, 46–70, 71–90 y 91–100.

### Iniciativa y velocidad (decisión tomada)

La velocidad determina quién actúa primero. Se combina agilidad × modificación morfológica × tipo de
criatura + entrenamiento + equipo + estados temporales. Modificadores morfológicos iniciales
(a balancear, no definitivos):

| Morfología | Modificador |
|---|---|
| Muy ligera | ×1,35 |
| Ligera | ×1,20 |
| Mediana | ×1,00 |
| Pesada | ×0,80 |
| Colosal | ×0,60 |

### Obediencia (5 dimensiones, decisión tomada)

| Dimensión | Qué representa |
|---|---|
| Confianza | Cuánto confía Nimbu en el jugador |
| Disciplina | Capacidad de seguir órdenes |
| Vínculo | Relación afectiva |
| Independencia | Tendencia a actuar por cuenta propia |
| Estrés | Estado emocional y estabilidad |

La obediencia no equivale a confianza. En combate influye en ejecución de órdenes, selección de
habilidades, reacciones a peligro, actuar por iniciativa propia, respuesta ante órdenes repetidas y
eficacia de acciones. Evoluciona con el comportamiento del jugador (no solo por combatir o subir nivel).

### Atributos propuestos del motor

Vitalidad, Fuerza, Agilidad, Resistencia, Inteligencia y Obediencia. Cada especie tiene curva de
crecimiento propia (roca → resistencia/fuerza; montaña → agilidad/iniciativa) para que no todas las
criaturas crezcan igual.

### Combate 2.0 (orden de resolución)

1. Calcular atributos efectivos (nivel, especie, morfología, entrenamiento, equipo, estados).
2. Calcular iniciativa y orden de turno.
3. Evaluar obediencia y autonomía de Nimbu.
4. Ejecutar acciones (ataques, habilidades, guardia, control, estados).
5. Calcular daño (fuerza, defensa, resistencia, bonificaciones y reducciones).
6. Actualizar estados y turnos (veneno, quemadura, congelación, ralentización…).
7. Resolver combate (victoria/derrota, XP, recompensas, aprendizaje).

### Ritmo vital y entrenamiento físico (implementado en 0.7.0)

- Cada muestra de GPS se procesa en `fijarUbicacionGps`: calcula la distancia, descarta ruido por
  precisión/salto, suma metros y otorga **1 XP cada 20 m caminados** (corriendo, **×1,5**).
- La hora de cada paso alimenta el **ritmo vital** de Nimbu: con 3 muestras a una hora estable
  aprende cuándo se despierta, entrena y duerme. En sus horas fuertes gana un bono de atributos
  (×1,16 en la prueba: 1,05 por despertar × 1,10 por entrenar); en su hora de sueño tiene
  penalización (×0,85).
- El bono de ritmo se pasa también al combate.
- El hábito de entrenar se registra **una vez por sesión** (primer movimiento del día o tras 6 h),
  no en cada lectura GPS.
- La ficha muestra una tarjeta de ritmo con estado (fuerte/normal/débil), horas aprendidas,
  metros y XP de hoy y totales, y botones «Me he despertado» / «Me voy a dormir» que persisten.
- El entrenamiento (`js/motor/entrenamiento.js`) filtra ruido, saltos (velocidad > 12 m/s),
  imprecisión (> 80 m) y pausas largas (> 90 s).

### Proximidad e interacción a menos de 20 m (implementado en 0.7.0)

- `DISTANCIA_INTERACCION_M = 20` en `js/nucleo/constantes.js`.
- Tienda, centro médico, nido, jefe y criaturas están bloqueados por distancia en `principal.js`:
  sin estar a menos de 20 m no se puede interactuar.
- En el mapa las criaturas lejanas muestran su distancia y el botón queda desactivado; la lista
  sale ordenada por cercanía.
- Probado en el juego: sin estar a menos de 20 m no se puede interactuar (confirmado por el usuario).

### Nido dinámico, tarjetas de poder y sesión de entrenamiento (implementado en 0.15.0)

- **Nido dinámico**: el nido ya no está fijo en el centro de Vilamarxant. Se establece en la
  ubicación actual del jugador desde el mapa o la ficha (`crearNido` / `normalizarNido` en
  `js/nucleo/estado.js`, campo `nido` de la partida) y solo puede **mudarse una vez al día**
  (`establecerNido()` en `js/principal.js`, que compara `nido.fechaIso` con la fecha local).
  `puntoNido()` y `obtenerPuntosEspeciales(nido)` en `js/mundo/encuentros.js` devuelven el nido
  del jugador (si existe) junto a **Ignis**, que sigue fijo a ~228 m del centro; descansar exige
  estar a menos de 20 m del nido.
- **Tarjetas de poder en Luchar**: cada carta del submenú Luchar de `js/interfaz/vista_combate.js`
  muestra **poder** (potencia), **precisión**, **coste de energía** y **tipo** (Normal, Agua,
  Defensa, Apoyo, Control…), con estilos propios en `css/estilo.css` (`.mov-poderes`,
  `.mov-poder`, `.mov-aviso`) y el aviso «Sin energía suficiente» cuando el coste supera la
  energía actual.
- **Sesión de entrenamiento**: 1 XP cada 50 m (20 XP/km), multiplicador creciente hasta ×30 a
  los 10 km (≈ 3.100 XP), correr +50 % y reinicio tras 30 min sin movimiento o al cambiar de
  día. La ficha lo resume en el chip «🔥 Sesión: km · ×mult · XP/km».
- **Combate**: fondo `assets/fondos/fondo_combate_parches_ajustados.png`, sprites encajados en
  los círculos de la imagen (`.sprite-enemigo` y `.sprite-aliado` en `css/estilo.css`) y **Mopi**
  reducido un poco (~12 %) solo para su especie (`data-especie="mopi"`).

### Efectos de combate visibles y números flotantes (implementado en 0.16.0)

- **Motor** (`js/motor/combate.js`): `registrar(..., efectos)` guarda los efectos estructurados
  en la línea del registro sin cambiar su texto; `calcularDanioDetalle()` devuelve
  `{ danio, sinMitigacion, mitigado, critico }` y `calcularDanio()` lo envuelve;
  `pronosticoHabilidad()` calcula el valor medio sin consumir `rng` ni mutar al combatiente.
  Los efectos se registran en daño periódico, objetos, guardia, escudo, curación, ataque,
  reflejo y drenaje.
- **Números flotantes** (`js/motor/animacion.js`, `js/interfaz/vista_combate.js`,
  `css/estilo.css`): `numerosFlotantesCombate(nuevas, { nombreAliado, nombreEnemigo })` agrupa
  por lado y tipo (daño, crítico, mitigado, curación, energía y defensa) usando `linea.efectos`;
  si la línea no los trae, deduce el número del texto. La vista los pinta en `.flotantes`
  (`.flotantes-grupo-aliado` / `.flotantes-grupo-enemigo`, `.flotante` con variantes de color y
  `@keyframes flotanteSube`, 1,7 s) y los poda por antigüedad; con `prefers-reduced-motion` se
  muestran fijos y visibles.
- **Tarjetas y objetos**: `datosCartaPoder(a, h, actor)` añade `efecto`, `efectoIcono` y
  `efectoTipo` (`.mov-efecto` ocupa las dos columnas de la carta); `datosEfectoConsumible(id)`
  describe salud, energía o estado curado y se muestra en `.mov-efecto-item`.

### Ritmo de combate legible (implementado en 0.17.0)

- **Ritmo y pasos** (`js/motor/animacion.js`): `RITMO_COMBATE` congela los tiempos (inicio 700 ms,
  mínimo de ataque 700 ms, pausas de daño/curación 450 ms, defensa/estado 400 ms, fallo 350 ms,
  aviso 400 ms, fin de turno 300 ms, lectura 900 ms y fin de combate 1200 ms).
  `planificarPasosCombate()` divide las líneas nuevas en pasos (`aviso`, `danio`, `fallo`,
  `defensa`, `curacion` y `final`), antepone «¡Golpe crítico!» al daño siguiente, agrupa avisos
  consecutivos y acumula los cierres en un paso final con la pose de victoria/derrota.
  `duracionPasoCombate()` y `duracionSecuencia()` calculan la espera de un paso y de una
  secuencia de poses.
- **Vista** (`js/interfaz/vista_combate.js`, `js/interfaz/animador.js`, `css/estilo.css`): el
  render es asíncrono y reproduce los pasos uno a uno con el mensaje de la línea en curso, HUD
  aproximado por paso, flotantes de 2,4 s (`DURACION_FLOTANTE_MS = 2400`, `@keyframes
  flotanteSube` con meseta al 78 %), sacudida en `hurt` y bloqueo de la entrada
  (`.combate-panel.panel-bloqueado` + aviso «⏳ Turno en curso…») hasta terminar el turno. En
  victoria/derrota se espera la pose final antes de mostrar el resultado; en derrota se conserva
  el botón Salir.
- **Principal** (`js/principal.js`): `turnoJugador()` es asíncrono, espera `control.render()` y
  solo llama a `finalizarCombate()` si el combate y el control siguen siendo los mismos.
- **Repintado parcial** (`js/interfaz/vista_combate.js`): `render()` sin líneas nuevas (pestañas,
  Objetos, Mochila, Registro, Salir y `mostrarResultado()`) y el final de `reproducirPasos()`
  repintan solo la zona inferior con `pintarInferior()`/`pintarZonaInferior()` (mensaje, panel,
  derrota pendiente o resultado y registro) sin tocar `.combate-escena`; `reproducirPasos()`
  reutiliza la escena y los controladores ya montados (`montajeEscena`, `actualizarHudEscena()`).
  La pose `hurt → faint` de la derrota se reproduce una sola vez y se queda en el suelo hasta
  salir del combate; en victoria `victory` tampoco se reinicia.
- **Respaldo oculto durante la carga** (`js/interfaz/animador.js`, `css/estilo.css`): el slot
  `.combate-animacion` lleva `.animacion-cargando` mientras llegan el manifiesto y los fotogramas
  de `battle/back/*` o `battle/front/*`, de modo que el respaldo frontal no aparece y Nimbu no
  parece girarse; el respaldo vuelve si falla la carga o con `prefers-reduced-motion: reduce`.

### Evolución y aprendizaje de habilidades (implementado en 0.9.0)

**Evolución**

- Cadena completa definida en `js/datos/evolucion.js`:
  - **Nimbu → Nimbu radiante** (`nimbu_evo`) al nivel **10** con la **Poción de evolución baja
    acuática** (10 escamas ondrinas + 4 helechos de río).
  - **Nimbu radiante → Nimbu abisal** (`nimbu_evo2`) al nivel **30** con la **Poción de evolución
    alta acuática** (20 escamas ondrinas + 8 helechos de río).
  - **Nimbu abisal → Nimbu glacial** (`nimbu_evo_final`, `esEvolucionFinal`) al nivel **60** con
    la **Poción de evolución final acuática** (30 escamas ondrinas + 12 helechos de río +
    4 musgos luminosos).
- Las pociones se fabrican en la ficha o en la mochila con esos materiales y sin oro. Existen
  recetas equivalentes de etapa baja para criaturas terrestres, volátiles y etéreas:
  - Terrestre: 10 piedras pulidas + 4 raíces de monte.
  - Volátil: 10 fibras vegetales + 4 plumas de brisa.
  - Etérea: 10 brumas cristalizadas + 4 musgos luminosos.
- Los materiales nuevos caen de criaturas de su hábitat: helecho de río (Mopi), raíz de monte
  (Nerumi y Pedregol) y pluma de brisa (Vorak); en 0.14.0 se añaden diente de Vorak, piel pútrida,
  gotas evolutivas (Mopi) y cristal profundo (Nerumi).
- Al evolucionar: cambia la especie, se conserva nivel, XP, equipo, memoria y habilidades; los
  atributos pasan a regirse por la especie nueva (cada forma tiene más salud y atributos que la
  anterior); se consume una poción; la salud se restaura al máximo; el nombre por defecto pasa al
  de la nueva forma (un mote personalizado se conserva) y se registra el id del salto
  (`evolucion_nimbu_baja`, `evolucion_nimbu_alta` o `evolucion_nimbu_final`) en
  `nimbu.evoluciones`. La forma final ya no vuelve a evolucionar y la ficha lo indica («ya está en
  su forma final»).
- La ficha muestra una tarjeta **Evolución** con el nivel actual/requerido, los materiales, el
  estado de la poción y los botones «Fabricar poción» y «Evolucionar». Al subir de nivel,
  `principal.js` avisa cuando la oferta de habilidad o la evolución están disponibles.
- **Vídeo por evolución**: cada salto de `js/datos/evolucion.js` define su `video`
  (`evolucion_nimbu.mp4`, `evolucion_nimbu_evo2.mp4`, `evolucion_nimbu_final.mp4`), todos
  1280×720 y con audio. `js/interfaz/evolucion_video.js` cambia la fuente del `<video>`, muestra
  el overlay a pantalla completa (con intento de Fullscreen API nativa), pausa la música de
  fondo y cierra al terminar, con «Saltar», Escape o si el vídeo falla. La ficha y el panel Admin
  pasan el vídeo del salto concreto y el título «Evolución a …». El CSS `.evolucion-video` usa
  `position: absolute; inset: 0; object-fit: contain` para que el encuadre se vea entero en
  cualquier ventana. El vídeo de la segunda evolución se adaptó de vertical (720×1280) a
  horizontal (1280×720) con el clip original centrado a altura nativa (406×720, sin recortar
  contenido) sobre un fondo desenfocado del mismo vídeo; el audio se copió sin recomprimir.

**Habilidades**

- `js/datos/habilidades.js` contiene 19 habilidades base, 4 estados y **27 habilidades aprendibles**
  repartidas por elemento (agua, planta, roca, fuego, bruma, sombra y normal).
- `js/datos/aprendizaje.js` define una oferta **cada 10 niveles**; Nimbu (agua) tiene 6:
  nivel 10 Burbuja, 20 Torrente, 30 Marea protectora, 40 Canto de lluvia, 50 Tsunami y 60 Ola de marea.
- Máximo **5 habilidades** conocidas. Cuando sube el nivel y hay oferta pendiente, la ficha muestra
  una tarjeta **Habilidades** con la explicación de la habilidad (tipo, elemento, coste, potencia,
  precisión y efecto) y las opciones de aprender, rechazar («Ahora no») o elegir cuál olvidar para
  aprender la nueva.
- Las habilidades aprendidas y rechazadas se guardan en la partida; el combate usa la lista propia
  de Nimbu (`crearCombatiente({ habilidades: [...] })`) en lugar de las habilidades de la especie.
- La oferta de una habilidad rechazada no vuelve a aparecer; se pasa a la siguiente pendiente.

**Sprites de Nimbu radiante**

- `assets/criaturas/nimbu_evo/` contiene un manifiesto v2 con **26 animaciones** (compañero, mapa y
  combate frontal/trasero) y **287 PNG** (36 MB), más `retrato.webp`, `retrato_feliz.webp` y
  `avatar.webp` generados desde las poses de referencia.
- La interfaz reproduce las animaciones del manifiesto (`companion/happy` en la cabecera de la
  ficha, `map/idle` en el pin del mapa, `battle/back/*` en el combatiente aliado y `battle/front/*`
  en el enemigo si su manifiesto existe) mediante `js/interfaz/animador.js` y
  `js/motor/animacion.js`. Los retratos fijos (`retrato_feliz.webp`, `retrato.webp` y
  `avatar.webp`) quedan como respaldo mientras carga la animación o si falta algún recurso.

**Sprites de Nimbu abisal y Nimbu glacial**

- `assets/criaturas/nimbu_evo2/` contiene un manifiesto v2 con **26 animaciones** y **287 PNG**,
  más `retrato.webp`, `retrato_feliz.webp` y `avatar.webp`.
- `assets/criaturas/nimbu_evo_final/` repite la estructura con manifiesto **v3** (incluye un atlas
  de revisión que el juego no usa), 26 animaciones, 287 PNG y los tres WebP.
- Ambas formas usan sus propios sprites en ficha, mapa y combate, con los retratos de la forma
  anterior como respaldo.

### Jefe Ignis

Diseño: nivel 85, no se debilita para facilitar el inicio. Nimbu de nivel 80–90 debe poder
enfrentarlo con equipo y estrategia; mecánicas propias y fases; recompensa única la primera victoria y
reducida después; registrar jefes derrotados en la partida.

---

## 2. Qué hay en la carpeta (hecho y verificado)

| Elemento | Detalle |
|---|---|
| `package.json` / `VERSION` | `0.17.0`, `"type": "module"`; scripts `start`, `test`, `test:nube`, `balance`; `NOMBRE_VERSION = "Ritmo de combate legible"` |
| `js/nucleo/constantes.js` | Nombre, versión, claves de guardado, nivel máx. 100, XP, Vilamarxant, `DISTANCIA_INTERACCION_M = 20`, radio 70 m, 28 encuentros, memoria 320, `formatearNumero()` |
| `js/nucleo/util.js` | `clamp`, `redondear`, RNG mulberry32, hash FNV-1a, elección ponderada, barajado, fechas locales, `escaparHtml`, haversine, `desplazarCoordenadas`, `esperar` |
| `js/nucleo/estado.js` | Partida inicial (jugador, Nimbu, inventario, mundo, jefes, ajustes), `atributosNimbu`, `especieCompaneroValida`, `sanearPartida`; **esquema v3** con `especie`, `habilidades`, `habilidadesAprendidas`, `habilidadesRechazadas`, `evoluciones`, `ritmo`, `actividad` y `nido` dinámico (`crearNido`, `normalizarNido`); acepta `brumel` legado |
| `js/nucleo/guardado.js` | `localStorage` inyectable, migraciones 0→1→2→**3**, respaldo, recuperación, exportar/importar JSON, borrar y resumen |
| `js/datos/vilamarxant.js` | 28 criaturas repartidas por los hábitats de Vilamarxant (zonas reales: río Túria, La Rodana, La Ferradura, huertas, secano…); pruebas de reparto |
| `js/datos/especies.js` | Nimbu, **Nimbu radiante** (`nimbu_evo`), **Nimbu abisal** (`nimbu_evo2`), **Nimbu glacial** (`nimbu_evo_final`, `esEvolucionFinal`), Vorak, Rocadrilo, Mopi, Nerumi (encuentros de prueba), Pedregol, Ascuín e Ignis (jefe 85 con 3 fases); morfologías, tipos, hábitats, base, crecimiento y habilidades. **Cifras de prueba** |
| `js/datos/arquetipos.js` | 7 arquetipos con multiplicadores de vida, daño y defensa |
| `js/datos/habilidades.js` | 19 habilidades base + 4 estados + **27 habilidades aprendibles por elemento** (agua, planta, roca, fuego, bruma, sombra, normal) |
| `js/datos/objetos.js` | 6 espacios, 6 equipos, 4 consumibles, 3 materiales nuevos (`helecho_de_rio`, `raiz_de_monte`, `pluma_de_brisa`), **4 pociones de evolución baja** (acuática, terrestre, volátil, etérea) + **2 de agua de etapa alta y final**, 8 recetas (2 base + 4 de evolución baja + 2 de agua alta/final), drops y recompensa de jefe |
| `js/datos/evolucion.js` | Cadena **Nimbu → Nimbu radiante (10) → Nimbu abisal (30) → Nimbu glacial (60)**, con `pocion_evolucion_baja_agua`, `pocion_evolucion_alta_agua` y `pocion_evolucion_final_agua`, un vídeo por salto; `obtenerEvolucion()` y `obtenerEvolucionPorId()` |
| `js/datos/aprendizaje.js` | Catálogo de ofertas cada 10 niveles por elemento; Nimbu (agua) 6 habilidades (nivel 10 Burbuja, 20 Torrente, 30 Marea protectora, 40 Canto de lluvia, 50 Tsunami, 60 Ola de marea) |
| `js/motor/atributos.js` | Atributos efectivos (nivel, especie, entrenamiento, arquetipo, estados, equipo fijo + porcentual, ritmo), `poderBaseAtaque` |
| `js/motor/velocidad.js` | Iniciativa con agilidad, morfología, tipo, entrenamiento, equipo y estados |
| `js/motor/obediencia.js` | 5 dimensiones, obediencia efectiva, probabilidad de obedecer, orden repetida, resultado obedecer / autónomo / dudar |
| `js/motor/progresion.js` | XP, niveles, puntos de habilidad, +10 salud, tramos de escalado |
| `js/motor/combate.js` | Combate por turnos con los 7 pasos, daño con arquetipo, fases de jefe, guardia, escudo, estados, objetos, huida y registro con `efectos` estructurados; usa la lista de habilidades propia del combatiente si se pasa; `calcularDanioDetalle()` (desglose con daño mitigado) y `pronosticoHabilidad()` (pronóstico puro para las cartas) |
| `js/motor/inventario.js` | Oro, objetos, equipo de 6 espacios sin duplicados, crafteo, drops, recompensas, compra/venta; las pociones son un tipo propio (`pocion`), no se venden en la tienda ni se usan en combate |
| `js/motor/ia_brumel.js` | Memoria (320 eventos), patrones, tendencias, personalidad consolidada (≥ 3), afinidad, cambios de obediencia y decisiones autónomas (el nombre del archivo se conserva) |
| `js/motor/ritmo.js` | Muestras horarias, consolidación con 3 muestras, bono/penalización por hora (1,05 × 1,10 = 1,16; 0,85 de sueño), resumen de ritmo |
| `js/motor/entrenamiento.js` | Filtros de ruido/salto/imprecisión, metros, XP de sesión (1 XP/50 m = 20 XP/km, multiplicador hasta ×30 a los 10 km, correr +50 %, reinicio tras 30 min o cambio de día) y hábito |
| `js/motor/evolucion.js` | `requisitosEvolucion`, `puedeEvolucionar` (nivel y poción) y `evolucionar` (consume la poción, cambia especie, conserva progreso y registra la evolución) |
| `js/motor/habilidades.js` | `MAX_HABILIDADES = 5`, oferta pendiente, aprender, rechazar y sustituir una habilidad cuando la lista está llena |
| `js/motor/animacion.js` | Fotograma según tiempo, transiciones, `accionesCombateAnimacion()` (traduce el registro de combate a secuencias attack/guard/hurt/victory/faint) y `numerosFlotantesCombate()` (daño, crítico, mitigado, curación, energía y defensa agrupados por lado) |
| `js/interfaz/animador.js` | Reproductor por fotogramas sobre `<canvas>`: `htmlSlotAnimacion`, `montarAnimaciones` y `destruirAnimaciones`, con respaldo estático |
| `js/mundo/encuentros.js` | Encuentros deterministas por fecha y nivel del jugador (28 en Vilamarxant), caché diaria, nido dinámico del jugador (`puntoNido`, `obtenerPuntosEspeciales(nido)`), Ignis fijo (~228 m), tienda y centro médico, proximidad de 20 m |
| `js/mundo/mapa.js` | Leaflet local, marcadores, pin de Nimbu en burbuja de 42 px (medida real 39×36 px), avatar según especie (las cuatro formas de Nimbu), geolocalización con errores y precisión |
| `index.html`, `css/estilo.css`, `js/principal.js`, `js/interfaz/*` | Mapa, ficha (retrato, tarjeta de ritmo y entrenamiento con chip de sesión, nido dinámico, tarjetas de **Evolución** y **Habilidades**), mochila (pociones etiquetadas), equipo, combate (imagen de fondo, slots animados de la especie, habilidades propias, Luchar con **tarjetas de poder** con efecto estimado / Objetos con efecto / Huir, **números flotantes** sobre los sprites, Mopi reducido), resultado, vídeo de evolución a pantalla completa y ajustes; tema oscuro responsive |
| `js/interfaz/iconos.js` | Iconografía de atributos, especies, elementos y objetos (incluye iconos de objetos nuevos y pociones) |
| `assets/criaturas/nimbu/` | `retrato.webp`, `avatar.webp`, `manifest` (usados en ficha, combate y mapa) |
| `assets/criaturas/nimbu_evo/` | Manifiesto v2 con 26 animaciones y 287 PNG (36 MB), `retrato.webp`, `retrato_feliz.webp`, `avatar.webp`; usado en ficha, combate y mapa (animaciones reproducidas; retratos como respaldo) |
| `assets/criaturas/nimbu_evo2/` | **Nuevo en 0.13.0**: manifiesto v2 con 26 animaciones y 287 PNG, `retrato.webp`, `retrato_feliz.webp`, `avatar.webp` |
| `assets/criaturas/nimbu_evo_final/` | **Nuevo en 0.13.0**: manifiesto v3 con 26 animaciones y 287 PNG, `retrato.webp`, `retrato_feliz.webp`, `avatar.webp` |
| `assets/animaciones/` | **Nuevo en 0.13.0**: `evolucion_nimbu.mp4`, `evolucion_nimbu_evo2.mp4` y `evolucion_nimbu_final.mp4` (1280×720, ~10 s, H.264 + AAC) |
| `js/interfaz/evolucion_video.js` | Overlay de vídeo por evolución a pantalla completa (`rutaVideoEvolucion`, cambio de `src`, Fullscreen API, cierre con «Saltar»/Escape/error) |
| `servidor.py`, `iniciar.bat` | Servidor estático en `http://localhost:8787` sin caché y arranque con doble clic |
| `vendor/leaflet/` | Leaflet 1.9.4 local (los tiles de OSM requieren Internet) |
| `pruebas/pruebas_motor.mjs` | **159 comprobaciones** del motor, guardado, obediencia, Ignis, IA, encuentros, ritmo, entrenamiento, proximidad de 20 m, villamarxant, migraciones v1→v2 y v2→v3, cadena completa de evolución (niveles 10/30/60), pociones y recetas nuevas, aprendizaje de habilidades (aprender, rechazar, sustituir), combate con habilidades propias, guardado v3, assets de las tres formas de Nimbu, vídeos y `rutaVideoEvolucion`, admin de la cadena, motor de animación, mapeo de acciones de combate, criaturas 0.14.0 (9 elementos, 10 estados, 58 habilidades), ciclo día/noche, caché de encuentros, mecánicas nuevas de combate e interfaz 0.14.0, y 0.15.0 (nido dinámico, `crearNido`/`normalizarNido`, `puntoNido`, `obtenerPuntosEspeciales(nido)`, textos de sesión en ficha, tarjetas de poder con `datosCartaPoder`, CSS de sprites, reducción de Mopi y pin de Mopi en el mapa, y 0.16.0: `calcularDanioDetalle`, `pronosticoHabilidad`, efecto de `datosCartaPoder`, `datosEfectoConsumible` y `numerosFlotantesCombate` con efectos y respaldo, y 0.17.0: `RITMO_COMBATE`, `planificarPasosCombate`, `duracionPasoCombate`, `duracionSecuencia`, la conexión animador/vista/principal/CSS, el repintado parcial sin rehacer la escena y la ocultación del respaldo mientras cargan los fotogramas de combate) |
| `pruebas/simulacion_balance.mjs` | Matriz de niveles 1/10/25/45/70/90/100 contra los 7 arquetipos e Ignis 80–90 con/sin equipo; ejecuta con Nimbu |
| `docs/modelo_datos.md`, `docs/balance.md`, `CHANGELOG.md` | Modelo de datos v3, línea base de balance y registro de cambios, actualizados a 0.17.0 |

### Verificado (2026-12-19)

- **Node v24.15.0 y Python 3.12.10**: `npm test` → **89/89 en verde**; `npm run balance` termina sin
  errores con Nimbu. Servidor local: 200, `text/javascript`, sin caché.
- **Navegador (tandas anteriores)**: carga sin errores de consola; mapa Leaflet con encuentros,
  nido e Ignis; combate completo con orden obedecida, duda, acción autónoma, derrota y victoria;
  recompensas (+50 XP, +8 oro, fibra vegetal); descanso en el nido; mochila; guardado en
  `localStorage` y persistencia tras recargar; exportar/importar JSON; reinicio de partida.
- **Tanda Nimbu (0.7.0)**:
  - Pin de Nimbu en el mapa dentro de una burbuja de 42 px (39×36 px reales, antes 160×149 px).
  - Retrato de Nimbu en la ficha a 112×112 px (`assets/criaturas/nimbu/retrato.webp`) y en combate.
  - Tarjeta de ritmo y entrenamiento: estado, horas, metros y XP; botón «Me he despertado» guardó
    la muestra y persistió en `localStorage`.
  - Interacción bloqueada a más de 20 m en la interfaz y en la lógica central (confirmado por el
    usuario en el juego).
  - Lista de criaturas ordenada por cercanía y botón desactivado si están lejos.
- **Tanda de evolución y habilidades (0.9.0)**:
  - Con Nimbu a nivel 10 y 10 escamas + 4 helechos: fabricar poción los consumió y habilitó
    «Evolucionar»; al evolucionar, Nimbu pasó a «Nimbu radiante», salud 155, guardado con
    `nimbu_evo` y `evolucion_nimbu_baja`; la ficha cargó `retrato_feliz.webp`, el pin del mapa
    `avatar.webp` y la tarjeta mostró la forma evolucionada.
  - Aprender Burbuja dejó 5/5 habilidades y la pista de Torrente al nivel 20.
  - En combate apareció el retrato `nimbu_evo/retrato.webp` y Burbuja entre los movimientos.
  - **Sustitución con clic real** (verificada en esta tanda): con Nimbu nivel 20 y 5/5 habilidades
    (Golpe básico, Pulso acuático, Velo de bruma, Chorro, Burbuja), la oferta de Torrente mostró
    los cinco botones «Olvidar»; al pulsar «Olvidar Pulso acuático», el guardado pasó a
    `["golpe_basico","torrente","velo_bruma","chorro","burbuja"]`, `habilidadesAprendidas` a
    `["burbuja","torrente"]` y el aviso «Nimbu olvida Pulso acuático y aprende Torrente» apareció;
    tras recargar, la lista y el registro persistieron en `localStorage` (esquema v3, versión 0.9.0).
- **Tanda de animaciones (0.9.0)**:
  - En combate real, el aliado mostró el idle (`battle_back_idle`, 12 frames), la transición a
    `battle_back_hurt` al recibir daño y la vuelta a idle (52 ms → 952 ms), sin errores de consola.
  - Ficha (`companion/happy`) y pin del mapa (`map/idle`) comprobados activos.
  - El ataque no llegó a verse en esa prueba porque Nimbu dudó la orden y quedó a 1 HP.
- **Tanda 0.11.0 (mapa pastel y salida de derrota)**:
  - Filtro del mapa activo en Chrome (`grayscale(0.86) sepia(0.27) saturate(0.9) hue-rotate(350deg)
    brightness(0.98)`); colores dominantes del casco a zoom 17: tierra `#f5f4e5` (beige pastel muy
    claro) y calles `#f5f9f3`; el OCR de las capturas a zoom 17/18 lee «Vilamarxant»,
    «Carrer Torís», «Carrer Buñol», «Carrer Godelleta» y «Calle de…».
  - Derrota contra Ignis Nv 85: se ve la animación de debilitamiento (`hurt` → `faint`, sin
    pantalla que la tape) y el panel con el botón Salir latiendo (`salirPulso 2.8s infinite`);
    al pulsar Salir aparece el resumen «Derrota…» con Continuar y al pulsarlo se vuelve al mapa.
  - Cuenta local de prueba (Supabase local): registro, sincronización de la partida y descarga de
    la copia de la nube al recargar.
- **Tanda 0.13.0 (2026-12-20)**:
  - `npm test`: **111/111 en verde** (2 aserciones antiguas actualizadas y 5 comprobaciones nuevas:
    cadena completa 10/30/60, recetas y pociones nuevas, assets de Nimbu abisal y Nimbu glacial,
    vídeos/rutas/CSS y admin de la cadena).
  - `evolucion_nimbu_evo2.mp4` regenerado en 1280×720 (24 fps, 10,03 s): clip original completo
    (406×720, sin recorte) centrado sobre fondo desenfocado del mismo vídeo; audio original
    copiado bit a bit; comparación del tramo central frente al original escalado: SSIM 0,9934 y
    PSNR medio 44,6 dB.
- **Tanda 0.14.0 (2026-12-20)**:
  - `npm test`: **134/134 en verde** (23 comprobaciones nuevas sobre criaturas 0.14.0, ciclo
    día/noche, caché de encuentros, mecánicas nuevas de combate e interfaz).
  - `npm run balance`: exit 0 y salida determinista idéntica a la anterior (semilla 20261219,
    300 combates por celda); especies definidas: nimbu, nimbu_evo, nimbu_evo2, nimbu_evo_final,
    vorak, rocadrilo, mopi, nerumi, pedregol, ascuin, ignis.
  - Corrección de caché: los encuentros guardados con brizal/ondrino/cervalto o sin `periodo` se
    descartan y regeneran con las especies actuales; `sanearEncuentros` fija el nombre canónico.
- **Tanda 0.15.0 (2026-12-20)**:
  - `npm test`: **143/143 en verde** (8 comprobaciones nuevas y la de puntos especiales
    reescrita para el nido dinámico: `crearNido`/`normalizarNido`, `puntoNido`,
    `obtenerPuntosEspeciales(nido)`, textos de sesión y nido en la ficha, CSS de
    `.sprite-enemigo`/`.sprite-aliado` con Mopi reducido, tarjetas de poder con
    `datosCartaPoder` y su CSS, y pin de Mopi en el mapa con `avatarPin` = `retrato.webp`).
  - Pin de Mopi en el mapa: `avatar.webp` es un primer plano de la cara que toca los bordes del
    archivo; el pin usa `avatarPin` (`retrato.webp`, criatura completa) y `data-especie` en los
    pines. Medido sobre la imagen real escalada a 36 px: el 100 % de los píxeles opacos queda
    dentro del círculo de 18 px de radio (radio máximo 16,09 px), sin transform ni recorte.
  - `npm run balance`: exit 0 y salida determinista idéntica a la de 0.14.0 (el balance no cambia:
    solo hay cambios de interfaz y de nido/sesión).
  - Verificado en navegador (por el usuario): el combate con la imagen de fondo encaja las
    criaturas en los círculos de la imagen sin tocar fondo, interfaz ni tamaño del resto de
    criaturas; **Mopi** quedaba un poco grande y se le reduce ~12 % solo a su especie (pendiente
    de re-comprobar visualmente el ajuste).
- **Tanda 0.16.0 (2026-12-20)**:
  - `npm test`: **150/150 en verde** (7 comprobaciones nuevas: `calcularDanioDetalle` frente a
    `calcularDanio`, pureza y valores de `pronosticoHabilidad`, efecto de `datosCartaPoder`,
    `datosEfectoConsumible`, agrupación de `numerosFlotantesCombate` con efectos estructurados y
    con respaldo de texto, y vista/CSS de `.mov-efecto*`, `.mov-efecto-item` y `.flotante*`).
  - `npm run balance`: exit 0 y salida idéntica a 0.15.0 (`diff` vacío frente a la línea base;
    solo cambia la cabecera de npm por el número de versión).
  - Pendiente de verificar en navegador: números flotantes sobre los sprites, tarjetas de poder
    con efecto y consumibles con su efecto (cubiertos por pruebas y revisión de código).
- **Tanda 0.17.0 (2026-12-20)**:
  - `node --check` sin errores en `animacion.js`, `animador.js`, `vista_combate.js`,
    `principal.js`, `constantes.js` y `pruebas_motor.mjs`.
  - `npm test`: **159/159 en verde** (9 comprobaciones nuevas: `RITMO_COMBATE`,
    `planificarPasosCombate` —clasificación, crítico, cierres/final y vacío—, `duracionPasoCombate`,
    `duracionSecuencia`, conexión animador/vista/principal/CSS, repintado parcial sin rehacer la
    escena y ocultación del respaldo mientras cargan los fotogramas de combate).
  - `npm run balance`: exit 0 y cuerpo idéntico a la línea base de 0.15.0 (70 líneas; solo cambia
    la cabecera de npm por la versión).
  - Verificado en navegador (victoria, Nimbu Nv 100 contra Vorak con «Golpe básico»): panel
    bloqueado con aviso «⏳ Turno en curso…» y mensaje «Nimbu sigue la orden.»; paso de daño de
    293 con flotantes −293 y −5 mitigado a 2,4 s, pose `battle/back/attack` (~0,9 s) y vuelta a
    idle; «¡Victoria! Vorak ha sido derrotado.» con `battle/back/victory` mantenida hasta
    `#combate-continuar` (turno total ≈ 4,7 s); «Continuar» cierra el modal sin errores de consola.
  - Verificado en navegador (derrota, Nimbu Nv 1 con 1 de salud contra Vorak Nv 1 con «Golpe
    básico»): panel bloqueado con «⏳ Turno en curso…»; «Nimbu duda y no ejecuta la orden.»,
    «Vorak usa Cargar a Ciegas inflige 30 de daño a Nimbu (0/24).» con flotantes −30 y −8
    mitigado a 2,4 s, «Derrota... Nimbu no puede seguir.»; `#combate-salir`
    (`data-accion-salida="1"`) con la pose `battle/back/faint` mantenida; al pulsar Salir se
    pinta el resumen con `#combate-continuar` y la pose `faint` se mantiene; «Continuar» cierra
    el modal sin errores de consola.
  - Verificación positiva en navegador (confirmada por el usuario) de las dos correcciones: en
    derrota `faint` se reproduce una sola vez y Nimbu permanece en el suelo hasta salir del
    combate; pulsar cualquier parte del panel (Luchar, Objetos, Mochila, Registro) ya no hace
    girarse a Nimbu ni muestra el retrato frontal.
- **Pendiente de verificar en navegador**: pose de guardia en combate real, escenario con
  `nimbu_evo` sembrado en `localStorage`, flujo completo de compra/curación estando físicamente a
  menos de 20 m del punto (la lógica y la prueba unitaria sí están), GPS real y paseo físico
  completo, el flujo de los tres vídeos de evolución, el aspecto final de las tarjetas de poder
  del submenú Luchar, el efecto de los consumibles, el nuevo tamaño de Mopi en la arena y el nido
  dinámico en mapa y ficha (comprobados por pruebas y revisión de código, no visualmente en esta
  tanda).
- **No verificado**: móvil en red local por HTTPS, balance con especies definitivas y todo lo
  posterior a la fase 5.

---

## 3. Qué falta (pendiente)

### 3.1 Animaciones de las formas de Nimbu (integradas; faltan comprobaciones)

Los assets están en `assets/criaturas/nimbu_evo/` (v2), `assets/criaturas/nimbu_evo2/` (v2) y
`assets/criaturas/nimbu_evo_final/` (v3); la prueba automática comprueba que cada manifiesto tiene
26 animaciones y 287 frames, además de los tres WebP. El reproductor (`js/interfaz/animador.js`) y
el motor (`js/motor/animacion.js`) leen los frames (`duration_ms`, `offset`, `size`, `pivot`,
`loop`) y los pintan sobre un lienzo de 512×512 en la ficha (`companion/happy`), el pin del mapa
(`map/idle`) y el combate (`battle/back/*` para el aliado y `battle/front/*` para el enemigo si su
manifiesto existe), con los retratos fijos como respaldo. Queda comprobar en navegador la pose de
guardia en combate real (ataque, victoria y derrota/`faint` se verificaron en la 0.17.0), el
escenario con `nimbu_evo` sembrado en `localStorage` y la reproducción a pantalla completa de los
tres vídeos de evolución.

### 3.2 Resto de pendientes

- **Contenido definitivo**: sustituir las especies de prueba (Nimbu, Nimbu radiante, Nimbu abisal,
  Nimbu glacial, Vorak, Rocadrilo, Mopi, Nerumi, Pedregol, Ascuín e Ignis) por las criaturas
  originales y sus cifras y sprites definitivos. Las pociones de evolución terrestre, volátil y
  etérea ya existen, pero solo Nimbu tiene cadena de evolución definida; faltan las cadenas de las
  demás clases.
- **Balance** (ver `docs/balance.md`): Ignis n85 es prácticamente invencible para Nimbu 80–90 con
  equipo (0–2 %); el arquetipo agresivo cae al 2–20 % con equipo desde el nivel 10; la obediencia
  inicial (44) hace dudar demasiado a Nimbu en los primeros combates. La simulación actual usa
  Nimbu base, sin Nimbu radiante ni habilidades aprendidas; habrá que ampliarla. Posponer el ajuste
  fino hasta tener las especies definitivas.
- **Necesidades de Nimbu** (hambre, energía, ánimo…): el diseño las menciona; hoy la ficha
  muestra nivel, XP, salud, tramo, velocidad, atributos, entrenamiento, ritmo, obediencia,
  personalidad, afinidad, memoria y equipo.
- **Prueba en móvil/GPS real** y servicio por HTTPS en red local; pulido de accesibilidad y
  capturas de navegador.
- **Verificación en navegador pendiente** de la tanda de ritmo/entrenamiento: no se probó el flujo
  completo de compra/curación estando físicamente a menos de 20 m del punto (la lógica y la prueba
  unitaria sí están), ni el GPS real ni el paseo físico completo (el motor de entrenamiento está
  cubierto por pruebas).
- **Fases posteriores**: Docker + Supabase local (fase 5), mundo GPS con hábitats reales (fase 6),
  RPG avanzado (fase 7) y pulido 1.0 (fase 8).

---

## 4. Propuesta de organización

```
PETXANTE/
├── index.html                  # única página; carga módulos ES
├── css/estilo.css              # estilos (tema oscuro, responsive)
├── assets/criaturas/           # retratos, avatares y manifests (nimbu, nimbu_evo, nimbu_evo2, nimbu_evo_final)
├── assets/animaciones/         # vídeos de evolución (uno por salto de la cadena)
├── js/
│   ├── principal.js            # arranque: carga estado, mapa, interfaz, GPS, proximidad, evolución y animaciones
│   ├── datos/                  # SOLO datos y cifras (fuente única de verdad)
│   │   ├── especies.js
│   │   ├── arquetipos.js
│   │   ├── habilidades.js
│   │   ├── objetos.js
│   │   ├── vilamarxant.js      # 28 criaturas por hábitats (hecho)
│   │   ├── evolucion.js        # cadena completa de Nimbu, con vídeo por salto (hecho)
│   │   └── aprendizaje.js      # ofertas de habilidades por nivel y elemento (hecho)
│   ├── nucleo/                 # sin reglas de juego
│   │   ├── constantes.js       # (hecho; incluye DISTANCIA_INTERACCION_M = 20)
│   │   ├── util.js             # (hecho)
│   │   ├── estado.js           # (esquema v3; especie, habilidades y evoluciones)
│   │   └── guardado.js         # (migraciones 0→1→2→3)
│   ├── motor/                  # reglas puras, testeables en Node
│   │   ├── atributos.js
│   │   ├── velocidad.js
│   │   ├── obediencia.js
│   │   ├── progresion.js
│   │   ├── combate.js
│   │   ├── inventario.js
│   │   ├── ia_brumel.js
│   │   ├── ritmo.js            # (hecho)
│   │   ├── entrenamiento.js    # (hecho)
│   │   ├── evolucion.js        # (hecho)
│   │   ├── habilidades.js      # (hecho)
│   │   └── animacion.js        # fotogramas, transiciones y mapeo de acciones de combate
│   ├── mundo/                  # mapa y encounters (usa Leaflet del navegador)
│   │   ├── encuentros.js
│   │   └── mapa.js
│   └── interfaz/               # DOM: una vista por archivo
│       ├── iconos.js           # (hecho)
│       ├── animador.js         # reproductor de animaciones por fotogramas
│       ├── vista_mapa.js
│       ├── vista_ficha.js
│       ├── vista_inventario.js
│       ├── vista_equipo.js
│       ├── vista_combate.js
│       ├── vista_admin.js      # panel de administración de pruebas
│       ├── evolucion_video.js  # overlay del vídeo de evolución a pantalla completa
│       └── vista_ajustes.js
├── vendor/leaflet/             # (hecho) librería local
├── pruebas/
│   ├── pruebas_motor.mjs       # 159 comprobaciones
│   └── simulacion_balance.mjs
├── docs/                       # modelo de datos, decisiones, auditoría
├── servidor.py                 # servidor estático local (puerto 8787)
├── iniciar.bat                 # arranque con doble clic
├── package.json / VERSION / README.md / CHANGELOG.md
└── (fase Docker) docker/ , supabase/ ...
```

Reglas de la organización:
- `datos/` solo contiene cifras y textos; `motor/` solo reglas y no toca el DOM; `interfaz/` solo pinta
  y recoge eventos; `nucleo/` no depende de ninguno de los anteriores.
- Los módulos ES permiten importar `motor/` desde Node (`"type": "module"`) para pruebas y simulaciones.
- Un archivo = una responsabilidad; si una cifra cambia, se cambia en `datos/` y se refleja en docs.

## 5. Hoja de ruta por fases

1. **Fase 1 — Estabilidad y auditoría**: versiones y documentación normalizadas, inventario técnico. *(hecha)*
2. **Fase 2 — Combat Engine 2.0**: atributos, velocidad/iniciativa, morfología, obediencia, daño y
   defensa, estados, equipo, pruebas de combate. *(hecha, 159 pruebas en verde)*
3. **Fase 3 — Balance de progresión**: simulaciones 1/10/25/45/70/90/100, arquetipos, Ignis, recompensas.
   *(línea base actualizada; ajuste pendiente con las especies definitivas)*
4. **Fase 4 — Nimbu e IA adaptativa**: memoria, confianza/vínculo, obediencia, personalidad,
   aprendizaje, ritmo vital, entrenamiento físico, evolución y habilidades.
   *(hecha: memoria 320, patrones, personalidad, afinidad, cambios de obediencia, ritmo,
   entrenamiento, evolución y aprendizaje de habilidades integrados y probados)*
5. **Fase 5 — Arquitectura de datos y backend local** (ver sección 6). *(hecha en 0.10.0:
   Supabase local, cuentas, sincronización de partida y ranking)*
6. **Fase 6 — Mundo GPS**: hábitats, generación diaria, puntos especiales, jefes geográficos, móvil.
   *(avance: 28 criaturas por hábitats de Vilamarxant, proximidad de 20 m, GPS con ritmo y
   entrenamiento)*
7. **Fase 7 — RPG avanzado**: criaturas, habilidades, loot, crafteo, objetos raros, evolución.
   *(base hecha: catálogo de habilidades, aprendizaje, cadena completa de evolución de Nimbu
   (radiante, abisal y glacial), pociones, recetas, animaciones y vídeo por salto; faltan cadenas
   para el resto de clases)*
8. **Fase 8 — Pulido y 1.0**: interfaz completa, responsive, rendimiento, accesibilidad, ZIP verificado.

## 6. Docker + Supabase local (petición del usuario)

> **Nota (0.11.0):** la nube local ya está operativa (Supabase local en marcha, cuentas y
> sincronización en `js/nucleo/nube.js`); esta sección conserva el plan original de la fase 5.

**Objetivo**: montar PETXANTE en Docker con **Supabase local** (Postgres, Auth, API REST, Storage,
Realtime y Studio) para tener backend y base de datos en el propio PC antes de publicar en web/móvil.

**Estado de la máquina (comprobado 2026-12-19)**:
- Docker 29.9.3 y Docker Compose v5.7.1 instalados (Docker Desktop con WSL2, distribución `docker-desktop`).
- Supabase CLI **no instalado** todavía (`where supabase` no lo encuentra).

**Cuándo hacerlo**: el modelo de datos del motor ya está estable en el esquema v3 (especie,
habilidades, evoluciones, ritmo y actividad). Se puede diseñar la base de datos local cuando se
cierre el contenido definitivo y el balance; así se evita rediseñar tablas.

**Arquitectura propuesta**

```
Navegador (móvil/escritorio)
   │  Interfaz PETXANTE (HTML/CSS/JS estático servido en localhost:8787 o 80xx)
   ▼
Motor de juego (JS en el navegador)
   │  fetch (supabase-js o REST)
   ▼
Supabase local en Docker (supabase start)
   ├── kong (API gateway :54321)  ├── PostgREST (API REST)
   ├── PostgreSQL (:54322)        ├── GoTrue (Auth)
   ├── Storage (archivos)         ├── Realtime (suscripciones)
   └── Studio (:54323)            └── Inbucket (emails de prueba)
```

**Componentes en Docker**
- `supabase init` crea `supabase/config.toml` y `supabase/migrations/*.sql` (esquema versionado).
- `supabase start` levanta todo el stack local en contenedores (requiere Docker Desktop iniciado).
- El frontend estático puede seguir sirviéndose con `servidor.py` (o un contenedor nginx/`http.server`
  en un `docker-compose.yml` propio si se quiere todo dentro de Docker; con `http://localhost` el GPS
  del navegador funciona).
- Instalación prevista de la CLI: `npm install -g supabase` o `scoop install supabase` (no se ha hecho).
- Panel de estudio local: `http://localhost:54323`. API: `http://localhost:54321`.

**Modelo de datos propuesto (tablas, todas con RLS por `auth.uid()`)**

| Tabla | Contenido |
|---|---|
| `partidas` | una fila por jugador: oro, fecha de creación, versión de esquema, ajustes |
| `nimbu_estado` | especie, nivel, XP, salud, 5 dimensiones de obediencia, ritmo y actividad |
| `nimbu_memoria` | eventos episódicos (tope 320, recorte por fecha) para la IA conductual |
| `criaturas` | criaturas adoptadas/capturadas: especie, nivel, afinidad, rasgos, mejora, habilidades y evoluciones |
| `inventario` | objetos y materiales (objeto_id, cantidad), incluidas pociones de evolución |
| `equipamiento` | ítem equipado por criatura y espacio (6 espacios, único por criatura+espacio) |
| `jefes_derrotados` | jefe_id, fecha de primera victoria, victorias totales |
| `mundo_encuentros` | encuentros del ciclo diario: fecha, coordenadas, especie, estado |
| `historial_eventos` | registro de acciones y resultados (auditoría, recuperación) |

- `auth.users` lo gestiona Supabase Auth (registro con email/contraseña; después magic link o anónimo).
- Claves: solo la `anon key` local llega al navegador; la `service_role` nunca se expone en el cliente.
- Migraciones SQL en `supabase/migrations/`; `supabase db reset` reconstruye la base desde cero.
- Copias: `supabase db dump` (o `pg_dump` contra `localhost:54322`) antes de migrar; restauración con `psql`.
- Migración desde `localStorage`: la partida guardada (JSON versionado) se sube una vez al iniciar
  sesión y se convierte en filas; se mantiene el guardado local como caché/offline.

**Pasos concretos cuando toque (fase 5)**
1. Instalar Supabase CLI y ejecutar `supabase init`.
2. Definir `migrations/0001_esquema.sql` con las tablas anteriores, índices, restricciones únicas y RLS.
3. `supabase start` y comprobar Studio + login con Inbucket.
4. Cliente en `js/nucleo/supabase.js` (URL y anon key local desde un `config.js` no versionado).
5. Capa de repositorio en `js/nucleo/guardado.js`: `localStorage` primero, Supabase cuando haya sesión.
6. Pruebas: RLS con dos usuarios, restauración desde dump, partida corrupta/migración (incluida v3).
7. Más adelante: despliegue en Supabase Cloud / VPS + HTTPS cuando se comparta con otras personas.

**Riesgos a vigilar**: no migrar antes de estabilizar el modelo; actualizar la CLI para que las
imágenes coincidan; no perder partidas al cambiar de versión; límites de puertos (54321–54324);
Docker Desktop debe estar arrancado para `supabase start`.

## 7. Otros riesgos del proyecto

| Riesgo | Medida preventiva |
|---|---|
| Romper partidas antiguas | Migraciones versionadas (v1→v2→v3) y respaldo |
| Desequilibrio por nivel | Simulaciones automatizadas (ampliar a Nimbu radiante y habilidades) |
| Equipamiento duplicado | Validación de inventario e índices únicos |
| Velocidad incoherente | Fórmula basada en morfología |
| Obediencia superficial | Modelo conductual independiente |
| IA demasiado simple | Memoria y aprendizaje verificables |
| Criaturas mal distribuidas | Sistema de hábitats (28 criaturas por hábitats de Vilamarxant) |
| Funciones solo visuales | Pruebas reales de cada acción |
| Dependencia de cartografía | Leaflet local; teselas de Esri World Street Map requieren Internet |
| Animaciones pesadas (3 formas × 287 PNG) | Cargar por animación y solo cuando se necesite; mantener retratos fijos como respaldo |
| Vídeos de evolución (4–8 MB cada uno) | Se cargan solo al evolucionar; el overlay usa `object-fit: contain` para no recortar el encuadre |

## 8. Cómo se arranca

```bash
cd C:\Users\Usuario\Desktop\PETXANTE\web
python servidor.py        # http://localhost:8787  (abrir en Chrome/Edge)
# o doble clic en iniciar.bat
npm test                  # 159 pruebas del motor
npm run balance           # simulación de balance
```

El GPS necesita `http://localhost` o HTTPS y permiso del usuario. Para el móvil en la misma red,
más adelante se servirá por HTTPS (por ejemplo túnel o certificado local).

## 9. Qué está verificado y qué no

- Verificado (2026-12-20): Node v24.15.0 y Python 3.12.10; `npm test` **159/159**; `npm run balance`
  sin errores con Nimbu y con cuerpo idéntico a la línea base de 0.15.0 (70 líneas; solo cambia
  la cabecera de npm por la versión); Docker 29.9.3 + Compose v5.7.1 presentes; Supabase local en
  marcha. La documentación (`README.md`, `CHANGELOG.md`, `docs/modelo_datos.md`,
  `docs/balance.md`) está actualizada a 0.17.0 (Ritmo de combate legible).
- Verificado en la tanda 0.13.0: `evolucion_nimbu_evo2.mp4` regenerado en 1280×720 (24 fps,
  10,03 s) con el clip original completo (406×720) sobre fondo desenfocado y audio original
  bit a bit; SSIM 0,9934 / PSNR medio 44,6 dB en el tramo central frente al original escalado.
- Verificado en navegador: carga, mapa Leaflet con encuentros, nido e Ignis, combate, recompensas,
  descanso, mochila, guardado y recarga, exportar/importar JSON, reinicio; pin y retrato de Nimbu;
  tarjeta de ritmo y entrenamiento; bloqueo de interacción a más de 20 m (confirmado por el
  usuario); flujo de poción → evolución → Nimbu radiante; aprendizaje de Burbuja; combate con
  retrato y habilidades de Nimbu radiante; **sustitución de habilidad con 5/5 con clic real**
  (Torrente en lugar de Pulso acuático) y persistencia tras recargar; animaciones activas en
  ficha y pin del mapa, y en combate `battle_back_idle` → `battle_back_hurt` → idle sin errores
  de consola.
- Verificado en navegador (0.17.0, http://localhost:8787): victoria de Nimbu Nv 100 contra Vorak
  con «Golpe básico» (bloqueo del panel con «⏳ Turno en curso…», 293 de daño, flotantes −293 y −5
  mitigado a 2,4 s, pose `battle/back/attack` y `battle/back/victory` mantenida hasta
  `#combate-continuar`, turno total ≈ 4,7 s) y derrota de Nimbu Nv 1 con 1 de salud contra Vorak
  Nv 1 (bloqueo del panel, 30 de daño, flotantes −30 y −8 mitigado a 2,4 s, derrota con
  `#combate-salir` y pose `battle/back/faint` mantenida; Salir pinta el resumen con
  `#combate-continuar` y Continuar cierra el modal); sin errores de consola. Repintado parcial
  confirmado (verificación positiva del usuario): en derrota `faint` se reproduce una sola vez y
  se queda en el suelo hasta salir del combate, y pulsar cualquier parte del panel (Luchar,
  Objetos, Mochila, Registro) no hace girarse a Nimbu ni muestra el retrato frontal.
- No verificado: pose de guardia en combate real (ataque, victoria y derrota/`faint` verificadas
  en la 0.17.0), escenario `nimbu_evo` sembrado en `localStorage`, flujo real de los tres vídeos
  de evolución en ficha y admin, cadena completa en navegador, compra/curación a menos de 20 m en
  navegador, GPS real y paseo físico completo, móvil en red local por HTTPS, balance con especies
  definitivas, sincronización Android y todo lo posterior a la fase 5.

Estado de implementación: **0.17.0 jugable en local** con especies de prueba. Nimbu, ritmo,
entrenamiento por sesión, proximidad de 20 m, cadena de evolución completa (radiante, abisal y
glacial) con vídeo por salto, aprendizaje de habilidades, animaciones de las tres formas, cuentas
y partida en la nube local (Supabase), mapa con filtro anime pastel, salida de derrota con botón
Salir, nido dinámico, tarjetas de poder con efecto, números flotantes de combate, ritmo de combate
legible por pasos y combate con imagen de fondo están integrados, probados y documentados. El
siguiente trabajo recomendado es comprobar en navegador las tarjetas con efecto, el tamaño de
Mopi, los vídeos de evolución y la pose de guardia, sincronizar Android y después ajustar el
balance y el contenido definitivo.
