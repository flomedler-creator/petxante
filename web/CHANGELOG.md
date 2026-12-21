# Changelog — PETXANTE

Formato basado en Keep a Changelog. Versión actual: **0.17.0** (Ritmo de combate legible).

## [0.17.0] - 2026-12-20

### Añadido
- **Ritmo de combate legible** (`js/motor/animacion.js`): `RITMO_COMBATE` (congelado) con los
  tiempos del ritmo (inicio 700 ms, mínimo de ataque 700 ms, pausas de daño/curación 450 ms,
  defensa/estado 400 ms, fallo 350 ms, aviso 400 ms, fin de turno 300 ms, lectura 900 ms y fin
  de combate 1200 ms); `planificarPasosCombate()` divide las líneas nuevas en pasos `aviso`,
  `danio`, `fallo`, `defensa`, `curacion` y `final`, antepone «¡Golpe crítico!» al siguiente
  daño, agrupa avisos consecutivos, acumula los cierres en el paso final (con `mantener: true`)
  y añade lectura de fin de turno al último paso; `duracionPasoCombate()` (pose más larga,
  mínimo de ataque, pausa y velocidad) y `duracionSecuencia()` (suma poses válidas, ignora
  inválidas, divide por velocidad).
- **Vista por pasos** (`js/interfaz/vista_combate.js`, `js/interfaz/animador.js`,
  `css/estilo.css`): `render()` es asíncrono y `reproducirPasos()` reproduce las líneas una a
  una con mensaje en curso, HUD/barras aproximados por paso, flotantes de 2,4 s
  (`DURACION_FLOTANTE_MS = 2400`), poses por rol con `reproducirSecuencia()`/`duracionSecuencia()`,
  sacudida en `hurt`, guardas de token y bloqueo de entrada (`.combate-panel.panel-bloqueado`,
  `.combate-mensaje.ocupado`, `.panel-bloqueado-aviso`); en victoria/derrota espera la pose
  final antes de abrir el resultado y conserva la salida de derrota con botón Salir. El
  animador acepta `opciones.velocidad`, re-exporta `duracionSecuencia` y expone
  `controlador.duracionSecuencia(nombres)`.
- **Principal** (`js/principal.js`): `turnoJugador()` pasa a asíncrono, espera `control.render()`
  y solo llama a `finalizarCombate()` si el combate y el control siguen activos.
- **Pruebas**: 9 comprobaciones nuevas (159 en total) sobre `RITMO_COMBATE`,
  `planificarPasosCombate`, `duracionPasoCombate`, `duracionSecuencia`, la conexión
  animador/vista/principal/CSS, el repintado parcial sin rehacer la escena y la ocultación del
  respaldo mientras cargan los fotogramas de combate; la prueba de vista/CSS pasa a
  `DURACION_FLOTANTE_MS = 2400` y `flotanteSube 2.4s`.

### Cambiado
- Números flotantes de combate: duran 2,4 s (antes 1,7 s) y `@keyframes flotanteSube` mantiene
  la meseta visible hasta el 78 % y sube hasta −48 px.
- Versión **0.17.0** en `package.json`, `VERSION`, `js/nucleo/constantes.js`
  (`NOMBRE_VERSION = "Ritmo de combate legible"`), `README.md`, `docs/` y la aserción de la
  prueba. El esquema de guardado sigue siendo v3 y no cambia ninguna cifra de balance.

### Corregido
- **La pose final ya no se repite** (`js/interfaz/vista_combate.js`): `render()` sin líneas nuevas
  (pestañas, Objetos, Mochila, Registro, Salir y `mostrarResultado()`) y el final de
  `reproducirPasos()` repintan solo la zona inferior con `pintarInferior()` /
  `pintarZonaInferior()` (mensaje, panel, derrota pendiente o resultado y registro) sin tocar
  `.combate-escena`; `reproducirPasos()` reutiliza la escena y los controladores ya montados
  (espera `montajeEscena`, refresca ronda y HUD en su sitio con `actualizarHudEscena()`, sin
  `innerHTML`, `destruirAnimaciones()` ni `montarAnimaciones()`). En derrota `hurt → faint` se
  reproduce una sola vez en el paso final y se queda en el último fotograma hasta salir del
  combate; en victoria la pose `victory` tampoco se reinicia.
- **Nimbu ya no se da la vuelta al pulsar el panel** (`js/interfaz/animador.js`,
  `css/estilo.css`): mientras cargan el manifiesto y los fotogramas de `battle/back/*` o
  `battle/front/*`, el slot `.combate-animacion` lleva `.animacion-cargando` y oculta el respaldo
  frontal (`.animacion-respaldo`); la clase se retira al terminar la carga, si no hay animación,
  si falla o con `prefers-reduced-motion: reduce` (donde el respaldo vuelve a verse con
  `display: contents`). Así los clics en Luchar, Objetos, Mochila o Registro no reconstruyen la
  escena ni muestran el retrato frontal.

### Verificado
- `node --check` sin errores en los módulos modificados (`animacion.js`, `animador.js`,
  `vista_combate.js`, `principal.js`, `constantes.js`, `pruebas_motor.mjs`).
- `npm test`: 159/159 en verde (incluidas las 2 pruebas nuevas de repintado parcial y de
  ocultación del respaldo).
- `npm run balance`: exit 0 y cuerpo idéntico a la línea base de 0.15.0 (70 líneas; solo cambia
  la cabecera de npm por la versión).

### Verificado en navegador (http://localhost:8787, 2026-12-20)
- Victoria (Nimbu Nv 100 contra Vorak, «Golpe básico»): el panel queda bloqueado con el aviso
  «⏳ Turno en curso…» y el mensaje «Nimbu sigue la orden.»; el paso de daño muestra «Nimbu usa
  Golpe básico inflige 293 de daño a Vorak (0/20).» con flotantes −293 y −5 mitigado
  (`animation-duration` computada de 2,4 s), la pose `battle/back/attack` (~0,9 s) y vuelta a
  idle; el paso final muestra «¡Victoria! Vorak ha sido derrotado.» con la pose
  `battle/back/victory` mantenida hasta que aparece `#combate-continuar` (turno total ≈ 4,7 s).
  «Continuar» cierra el modal y no hay errores de consola.
- Derrota (Nimbu Nv 1 con 1 de salud contra Vorak Nv 1, «Golpe básico»): el panel queda bloqueado
  con «⏳ Turno en curso…»; el turno resuelve con «Nimbu duda y no ejecuta la orden.» (obediencia
  inicial), «Vorak usa Cargar a Ciegas inflige 30 de daño a Nimbu (0/24).» con flotantes −30 y
  −8 mitigado (`animation-duration` computada de 2,4 s), «Vorak queda afectado por
  evasion_reducida.» y «Derrota... Nimbu no puede seguir.». El panel de derrota (`panel-derrota`)
  ofrece `#combate-salir` (`data-accion-salida="1"`) con la pose final `battle/back/faint`
  mantenida (fotograma `battle_back_faint/008.webp`). Al pulsar Salir se pinta el resumen con
  `#combate-continuar` («Derrota… Nimbu no puede seguir…», «Nimbu se retira maltrecho: se queda
  con 1 de salud», «Sin recompensas. Descansa o usa una baya vital.», «Personalidad: En
  formación · Afinidad 53/100») y la pose `faint` se mantiene; «Continuar» cierra el modal
  (`modal oculto`, `display: none`) sin errores de consola.
- Repintado parcial y respaldo (verificación positiva confirmada por el usuario, 2026-12-20): en
  derrota la animación `faint` se reproduce una sola vez y Nimbu se queda en el suelo hasta salir
  del combate; pulsar cualquier parte del panel (Luchar, Objetos, Mochila, Registro) ya no hace
  girarse a Nimbu ni muestra el retrato frontal, y la escena con sus animaciones sigue intacta.

## [0.16.0] - 2026-12-20

### Añadido
- **Efectos de combate estructurados** (`js/motor/combate.js`): `registrar(..., efectos)` guarda
  los efectos en la línea del registro sin tocar el texto; `calcularDanioDetalle()` devuelve
  `{ danio, sinMitigacion, mitigado, critico }` y `calcularDanio()` lo envuelve;
  `pronosticoHabilidad()` calcula el pronóstico puro (sin consumir `rng` ni mutar al combatiente)
  para ataque, guardia, escudo, curación, mejora y estado. Los efectos se registran en daño
  periódico, objetos, guardia, escudo, curación, ataque, reflejo y drenaje.
- **Números flotantes de combate** (`js/motor/animacion.js`, `js/interfaz/vista_combate.js`,
  `css/estilo.css`): `numerosFlotantesCombate(nuevas, { nombreAliado, nombreEnemigo })` agrupa
  por lado y tipo (daño, crítico, daño mitigado, curación, energía y defensa) usando
  `linea.efectos`, con deducción desde el texto como respaldo. La vista los pinta en `.flotantes`
  (`.flotantes-grupo-aliado` / `.flotantes-grupo-enemigo`), los conserva 1,7 s y los poda por
  antigüedad; `@keyframes flotanteSube` y variantes `.flotante-*`; con
  `prefers-reduced-motion: reduce` quedan fijos y visibles.
- **Efecto visible en tarjetas y consumibles** (`js/interfaz/vista_combate.js`,
  `css/estilo.css`): `datosCartaPoder(a, h, actor)` devuelve `efecto`, `efectoIcono` y
  `efectoTipo` (`.mov-efecto`, `.mov-efecto-ataque/defensa/soporte/estado`) y
  `datosEfectoConsumible(id)` describe salud, energía o estado curado (`.mov-efecto-item`).
- **Pruebas**: 7 comprobaciones nuevas (150 en total) sobre `calcularDanioDetalle`,
  `pronosticoHabilidad`, efecto de `datosCartaPoder`, `datosEfectoConsumible`,
  `numerosFlotantesCombate` (efectos y respaldo) y vista/CSS.

### Cambiado
- Versión **0.16.0** en `package.json`, `VERSION`, `js/nucleo/constantes.js`
  (`NOMBRE_VERSION = "Efectos de combate visibles"`), `README.md`, `docs/` y la aserción de la
  prueba. El esquema de guardado sigue siendo v3.

### Verificado
- `npm test`: 150/150 en verde.
- `npm run balance`: exit 0 y salida idéntica a 0.15.0 (`diff` vacío frente a
  `C:\temp\petxante_balance_antes.txt`; solo cambia la cabecera de npm por la versión).

### Pendiente / no verificado
- Comprobar en navegador los números flotantes sobre los sprites, las tarjetas de poder con
  efecto y los consumibles con su efecto (cubiertos por pruebas y revisión de código; no se
  inició servidor ni se tomaron capturas en esta tanda).

## [0.15.0] - 2026-12-20

### Añadido
- **Nido dinámico** (`js/nucleo/estado.js`, `js/mundo/encuentros.js`, `js/principal.js`):
  `crearNido(ubicacion, fechaIso)` y `normalizarNido(valor)`; campo `nido` en la partida (`null`
  hasta establecerlo); `puntoNido(nido)` y `obtenerPuntosEspeciales(nido)` devuelven el nido del
  jugador (si existe) junto a Ignis, que sigue fijo (~228 m). `PUNTOS_ESPECIALES` queda solo con
  Ignis. `descansar()` usa el nido del jugador y `establecerNido()` limita la mudanza a una vez
  al día (`nido.fechaIso`). En la interfaz: tarjeta «Sin establecer» y botones «Establecer nido
  aquí» / «Mudar nido aquí» en el mapa, y botón + distancia al nido en la ficha.
- **Tarjetas de poder en el submenú Luchar** (`js/interfaz/vista_combate.js`, `css/estilo.css`):
  cada carta muestra **poder** (potencia), **precisión**, **coste de energía** y **tipo**
  (Normal, Agua, Defensa, Apoyo, Control…), con `datosCartaPoder()` exportada para pruebas,
  estilos `.mov-poderes` / `.mov-poder` / `.mov-aviso` y aviso «Sin energía suficiente».
- **Sesión de entrenamiento en la ficha**: chip «🔥 Sesión: km · ×mult · XP/km» y textos del
  modelo de sesión (1 XP/50 m = 20 XP/km, ×30 a los 10 km ≈ 3.100 XP, correr +50 %, reinicio tras
  30 min o cambio de día).
- **Combate**: fondo `assets/fondos/fondo_combate_parches_ajustados.png` (imagen, no vídeo) con
  `<img class="combate-fondo-imagen">`; sprites `.sprite-enemigo` (`top: calc(27% - 75px)`) y
  `.sprite-aliado` (`bottom: calc(8% + 25px)`) encajados en los círculos de la imagen;
  `data-especie` en los sprites y **Mopi** reducido un poco (~12 %: `clamp(88px, 18.5vw, 144px)`)
  solo para su especie.
- **Pruebas**: 8 comprobaciones nuevas y la de puntos especiales reescrita para el nido dinámico
  (`crearNido`/`normalizarNido`, `puntoNido`, `obtenerPuntosEspeciales(nido)`, sesión y nido en
  la ficha, CSS de sprites con Mopi reducido, `datosCartaPoder` y vista/CSS de las tarjetas, y
  pin de Mopi en el mapa); **143 comprobaciones** en total.

### Corregido
- **Pin de Mopi en el mapa** (`js/datos/especies.js`, `js/mundo/mapa.js`,
  `js/interfaz/iconos.js`, `css/estilo.css`): `assets/criaturas/mopi/avatar.webp` es un primer
  plano de la cara que toca los bordes del propio archivo (por eso en la burbuja redonda solo se
  veían frente, ojos y boca). Mopi declara `avatarPin: 'assets/criaturas/mopi/retrato.webp'` (la
  criatura completa, 512×512 con márgenes); el pin lo prefiere (`avatarPinHtml` y
  `avatarCriaturaHtml(..., { pin: true })`) con respaldo avatar → emoji. Los pines llevan
  `data-especie` y ya no se reduce ni desplaza la imagen: a 36 px el 100 % de los píxeles opacos
  del retrato queda dentro del círculo de 18 px de radio (radio máximo 16,09 px). El resto de
  criaturas conserva su pin sin cambios.

### Cambiado
- Versión **0.15.0** en `package.json`, `VERSION`, `js/nucleo/constantes.js`
  (`NOMBRE_VERSION = "Nido dinámico y cartas de poder"`), `README.md`, `docs/` y la aserción de
  la prueba.

### Verificado
- `npm test`: 143/143 en verde (incluida la prueba del pin de Mopi: usa `avatarPin` con el
  retrato completo; medido sobre `retrato.webp` escalado a 36 px, el 100 % de sus píxeles opacos
  queda dentro del círculo interior de 18 px de radio, con radio máximo 16,09 px).
- `npm run balance`: exit 0 y salida idéntica a 0.14.0 (sin cambios de cifras de combate).
- En navegador (por el usuario): el combate con la imagen de fondo encaja las criaturas en los
  círculos sin tocar fondo, interfaz ni tamaño del resto de criaturas; Mopi quedaba algo grande y
  se le reduce ~12 % solo a su especie (pendiente de re-comprobar visualmente).

### Pendiente / no verificado
- Revisar en navegador el nuevo tamaño de Mopi, las tarjetas de poder de Luchar y el nido dinámico
  en mapa y ficha (cubiertos por pruebas y revisión de código).
- Sincronización con PETXANTE-Android: pendiente.

## [0.14.0] - 2026-12-20

### Añadido
- **Criaturas nuevas**: Vorak, Mopi y Nerumi sustituyen a Brizal, Ondrino y Cervalto en encuentros,
  retratos, avatares y combate (`avatar.webp`, `retrato.webp`, `combate.webp`), con `zonasRespawn` y
  `frecuencia` día/noche. `CRIATURAS_PRUEBA` y `ENCUENTROS_PRUEBA` = vorak, rocadrilo, mopi, nerumi.
- **9 elementos** (+cristal, veneno), **10 estados** (+corrosión, evasión reducida, sonda, ansia del
  abismo, enfado, agotado) y **58 habilidades**.
- **Ciclo día/noche**: `periodoActual` (día 07–21, noche 22–06), semilla `_noche` que conserva
  visto/derrotado, `elegirEspecieDeHabitat` con pesos por frecuencia y `mundo.periodo` saneado.
- **Combate**: `escudoRefleja`, `modDefensa`/`modDanio`, `bonusVidaAlta`/`bonusEstado`,
  `ignoraDefensa`/`ignoraEscudo`, crítico con `bonusEstadoNegativo`, `precisionEfectiva`,
  multi-golpe, curación/mejora/escudo, robo de vida (Ansia del Abismo), reflejo especial y
  `decisionIA` (cura bajo el 60%, no repite escudo/mejora/estado).
- **Mapa y datos**: 6 zonas nuevas, `ESPECIES_POR_HABITAT` (agua mopi/rocadrilo; montaña
  nerumi/pedregol/rocadrilo; pradera vorak/nerumi; bruma vorak) con `PESOS_HABITAT` intacto;
  drops `diente_vorak` (18), `piel_putrida` (22), `gotas_evolutivas` (30) y `cristal_profundo` (28).
- **Interfaz**: avatares en pines y tarjetas, retrato en la ficha, frecuencia y zonas de residencia,
  `especie.combate` en la arena, estilos de cristal/veneno y chips de los 6 estados nuevos.

### Corregido
- Las cachés de encuentros antiguas (sin `periodo` o con brizal/ondrino/cervalto) se descartan y
  regeneran con las especies actuales; `sanearEncuentros` filtra especies inexistentes y fija el
  nombre canónico.

### Verificado
- `npm test`: 134/134 en verde (pruebas actualizadas a vorak/mopi/nerumi y 23 comprobaciones nuevas).
- `npm run balance`: exit 0 y salida determinista idéntica a la anterior (semilla 20261219,
  300 combates por celda).

## [0.13.0] - 2026-12-20

### Añadido
- **Cadena completa de evolución de Nimbu**: `nimbu → nimbu_evo → nimbu_evo2 → nimbu_evo_final`,
  con Nimbu abisal (nivel 30) y Nimbu glacial (nivel 60, `esEvolucionFinal`), estadísticas
  crecientes y `evolucionaDe` encadenado (`js/datos/especies.js`, `js/datos/evolucion.js` con
  `obtenerEvolucionPorId`).
- **Pociones y recetas nuevas**: `pocion_evolucion_alta_agua` (20 escamas ondrinas + 8 helechos
  de río) y `pocion_evolucion_final_agua` (30 escamas + 12 helechos + 4 musgos luminosos), con
  iconos en `js/interfaz/iconos.js`.
- **Assets de las nuevas formas**: `assets/criaturas/nimbu_evo2/` (manifiesto v2, 26 animaciones,
  287 PNG, `retrato.webp`, `retrato_feliz.webp`, `avatar.webp`) y
  `assets/criaturas/nimbu_evo_final/` (manifiesto v3, 287 PNG y los tres WebP).
- **Vídeo por salto a pantalla completa**: `assets/animaciones/evolucion_nimbu_evo2.mp4` y
  `evolucion_nimbu_final.mp4`; `js/interfaz/evolucion_video.js` elige la fuente según la evolución
  (`rutaVideoEvolucion`), cambia `src`, intenta Fullscreen API nativa y cierra al terminar, con
  «Saltar», Escape o error. `principal.js` pasa el vídeo del salto y el título; `admin.js`
  (`evolucionarYa`) devuelve `evolucion`/`especie` y avisa si ya es la forma final; `vista_ficha.js`
  muestra «ya está en su forma final».

### Cambiado
- `evolucion_nimbu_evo2.mp4` adaptado de vertical (720×1280) a horizontal **1280×720** sin recortar
  contenido: clip original centrado a altura nativa (406×720) sobre fondo desenfocado del mismo
  vídeo, audio AAC original copiado bit a bit y vídeo H.264 CRF 16 (SSIM 0,9934 / PSNR 44,6 dB
  frente al original escalado).
- CSS `.evolucion-video` con `position: absolute; inset: 0; object-fit: contain` para que el vídeo
  no se recorte en ventanas más bajas que su altura intrínseca.
- Pruebas: actualizadas las 2 aserciones que suponían que `nimbu_evo` era forma final y añadidas
  5 comprobaciones (cadena completa, recetas/pociones, assets, vídeos/ruta/CSS y admin de la
  cadena); **111 comprobaciones** en total.
- Versión **0.13.0** en `package.json`, `VERSION`, `js/nucleo/constantes.js`
  (`NOMBRE_VERSION = "Cadena de evolución completa"`), `README.md`, `docs/` y la aserción de la
  prueba.

### Verificado
- `npm test`: 111/111 en verde.
- `evolucion_nimbu_evo2.mp4`: 1280×720, 24 fps, 10,03 s, vídeo H.264 High y audio AAC idéntico al
  original (MD5 del flujo de audio); comparación del tramo central: SSIM 0,9934 y PSNR medio
  44,6 dB.

### Pendiente / no verificado
- Verificación en navegador del flujo real de los tres vídeos (ficha y admin) y de la cadena
  completa; no se probó en esta tanda.
- Sincronización con PETXANTE-Android (copia de JS/CSS/assets/vídeos, `npx cap sync android` y
  recompilación de la APK): pendiente.

## [0.12.0] - 2026-12-19

### Añadido
- **Panel de administración (pruebas)** en la nueva pestaña «Admin» de la navegación
  (`#panel-admin`): subir 1/5/10 niveles o al nivel 100, salud al máximo, entrenamiento al máximo,
  dejar a Nimbu a 1 de salud, **Evolucionar ya** (completa nivel y poción), volver a Nimbu nivel 1,
  +1.000 oro, +10 materiales, +5 consumibles, +1 de cada equipo, +1 de cada poción, dar cualquier
  objeto con cantidad y atajos de mundo (criaturas de prueba y nueva zona).
- `js/motor/admin.js` (lógica pura y testeable: `subirNivel`, `ponerNivel`, `evolucionarYa`,
  `resetearNimbu`, `curarNimbu`, `dejarAlBorde`, `entrenarAlMaximo`, `darOro`, `darCatalogo`,
  `darObjeto`) y `js/interfaz/vista_admin.js` (pintado y eventos).
- `ctx.admin` en `js/principal.js`: cada acción guarda la partida (local y nube) y refresca la UI.
- 1 prueba nueva del motor de administración; **106 comprobaciones** en total.
- Versión **0.12.0** en `package.json`, `VERSION`, `js/nucleo/constantes.js`
  (`NOMBRE_VERSION = "Panel de administración"`) y la aserción de la prueba.

### Verificado
- `npm test`: 106/106 en verde.
- (Pendiente de comprobar en navegador en esta tanda; la lógica está cubierta por la prueba.)

## [0.11.0] - 2026-12-19

### Añadido
- **Mapa anime pastel**: las teselas en vivo de Esri World Street Map (con sus nombres de calles,
  urbanizaciones y rótulos nativos hasta zoom 19) se filtran en `css/estilo.css` con
  `filter: grayscale(0.86) sepia(0.27) saturate(0.9) hue-rotate(350deg) brightness(0.98)` sobre
  `.leaflet-tile-pane`: grises claritos y beige pastel muy claro, con los rótulos en gris cálido
  legible. El fondo del marco del mapa pasa de azul claro a beige (`#f6f1e7`). Solo se filtran
  las teselas: pines, polígono del término, controles y botones no cambian.
- **Derrota sin tapar la animación** (`js/interfaz/vista_combate.js`): cuando el aliado cae se
  reproduce la animación de debilitamiento (`hurt` → `faint`, último fotograma mantenido) y se
  muestra un panel con el aviso «Nimbu no puede seguir…» y un botón **Salir** (`#combate-salir`)
  que late muy despacio (`@keyframes salirPulso`, 2,8 s, halo cálido y brillo suave) siguiendo la
  estética de la app. El resumen de derrota con «Continuar» solo aparece al pulsar Salir.
- 1 prueba nueva (derrota con botón Salir) y actualización de la prueba del mapa (filtro pastel y
  fondo del marco); **105 comprobaciones** en total.
- Versión **0.11.0** en `package.json`, `VERSION`, `js/nucleo/constantes.js`
  (`NOMBRE_VERSION = "Mapa pastel y salida de derrota"`), `README.md` y la aserción de la prueba.

### Verificado
- `npm test`: 105/105 en verde.
- En Chrome (cuenta local de prueba): filtro calculado `grayscale(0.86) sepia(0.27) saturate(0.9)
  hue-rotate(350deg) brightness(0.98)`; colores dominantes medidos en el casco a zoom 17: tierra
  `#f5f4e5` (beige pastel muy claro) y calles `#f5f9f3`; OCR de capturas a zoom 17/18 lee
  «Vilamarxant», «Carrer Torís», «Carrer Buñol», «Carrer Godelleta», «Calle de…».
- Flujo de derrota contra Ignis Nv 85: fase A con `.panel-derrota` visible, sin
  `.combate-resultado`, botón `#combate-salir` visible con `animation: salirPulso 2.8s infinite`;
  al pulsar Salir aparece `.combate-resultado` («Derrota…», Continuar) y al pulsar Continuar se
  cierra el combate y vuelve el mapa.

## [0.10.0] - 2026-12-19

### Añadido (documentación completada en 0.11.0)
- **Nube local y cuentas**: `js/nucleo/nube.js` (acceso con usuario y contraseña, sesión guardada
  en `petxante_sesion_v1`, partida sincronizada con Supabase local y consulta de
  `ranking_jugadores`), `js/nucleo/supabase_config.js`, `js/interfaz/vista_login.js` y carpeta
  `supabase/` (`config.toml`, migraciones `20261219160000_esquema_petxante.sql` y
  `20261219170000_nombre_jugador_usuario.sql`, `seed.sql`).
- **Música de fondo** (`js/interfaz/musica.js`): dos pistas en bucle (normal y combate) con
  fundidos, cambio de pista al abrir/cerrar combate y al cerrar sesión, y respaldo inerte si no
  hay audio.
- Versión **0.10.0** en `package.json`, `VERSION` y `js/nucleo/constantes.js`
  (`NOMBRE_VERSION = "Nube local y cuentas"`).

### Pendiente / conocido
- `npm run test:nube` apunta a `pruebas/pruebas_nube.mjs`, que no existe; la documentación de
  esta versión no se actualizó en su momento (se completa ahora).

## [0.9.0] - 2026-12-19

### Añadido
- Reproductor de animaciones por fotogramas (`js/interfaz/animador.js`: `htmlSlotAnimacion`, `montarAnimaciones`, `destruirAnimaciones`) y motor puro `js/motor/animacion.js` (fotograma según tiempo, transiciones y `accionesCombateAnimacion()`, que traduce el registro de combate —ataque, guardia, daño, victoria, derrota— a secuencias de animación).
- Slots animados en la ficha (`companion/happy`), el pin del mapa (`map/idle`) y el combate (`battle/back/*` para el aliado y `battle/front/*` para el enemigo si su manifiesto existe), con retrato/emoji como respaldo.
- 9 pruebas nuevas del motor de animación y del mapeo de acciones de combate (89 en total).
- Versión **0.9.0** en `package.json`, `VERSION`, `js/nucleo/constantes.js` (`NOMBRE_VERSION = "Animaciones y combate"`) y en la aserción de la prueba; `README.md`, `docs/modelo_datos.md` y `docs/balance.md` actualizados.

### Corregido
- El reproductor (`js/interfaz/animador.js`) ya no destruye la animación antes de insertarla (comprobaba `stage.isConnected` en lugar de `slot.isConnected`); ficha, pin del mapa y combate reproducen animaciones.

### Verificado
- `npm test`: 89/89 en verde; `npm run balance` termina sin errores.
- En navegador: `battle_back_idle` (12 frames) → `battle_back_hurt` → idle (52 ms → 952 ms) tras recibir daño, sin errores de consola; ficha y pin del mapa activos.

### Pendiente / conocido
- Poses de ataque, guardia, victoria y derrota no observadas en combate real (el mapeo está cubierto por pruebas unitarias); escenario `nimbu_evo` sin sembrar en `localStorage` en navegador.
- Balance sin ajustar: las criaturas actuales son especies de ejemplo.

## [0.8.0] — 2026-12-19

Nimbu como compañero con identidad propia (pin, retrato y ritmo), entrenamiento físico con GPS,
interacción a menos de 20 m, **evolución Nimbu → Nimbu radiante** y **aprendizaje de habilidades**
(máximo 5), todo integrado en la ficha, el combate y el guardado (esquema v3).

### Añadido

- **Nimbu**:
  - El compañero pasa de llamarse Brumel a **Nimbu** en datos, estado, interfaz y textos; se
    conservan los nombres internos históricos (`ia_brumel.js`, clave `brumel` legada).
  - Pin en el mapa dentro de una burbuja de 42 px (39×36 px reales, antes 160×149 px); avatar
    según la especie (Nimbu o Nimbu radiante).
  - Retrato de Nimbu en la ficha (112×112 px) y en la arena de combate en lugar del emoji.
- **Ritmo vital y entrenamiento** (`js/motor/ritmo.js`, `js/motor/entrenamiento.js`):
  - Tarjeta de ritmo y entrenamiento en la ficha: estado (fuerte/normal/débil), horas de despertar,
    entrenar y dormir, metros y XP de hoy y totales.
  - Botones «Me he despertado» y «Me voy a dormir»: registran la hora y persisten en `localStorage`.
  - `fijarUbicacionGps` procesa cada paso: XP caminando (1 XP cada 20 m) y corriendo (×1,5),
    bono horario (×1,16 fuerte; ×0,85 débil), filtros de ruido, saltos e imprecisión.
  - El bono de ritmo se pasa al combate. El hábito de entrenar se registra una vez por sesión
    (primer movimiento del día o tras 6 h).
- **Proximidad de 20 m**: tienda, centro médico, nido, jefe y criaturas exigen estar a menos de
  20 m (`DISTANCIA_INTERACCION_M`); en el mapa las criaturas lejanas muestran distancia y botón
  desactivado, y la lista se ordena por cercanía.
- **Mundo de Vilamarxant**: 28 criaturas diarias repartidas por hábitats reales
  (`js/datos/vilamarxant.js`), tienda y centro médico como puntos de juego, nido e Ignis fijos.
- **Evolución** (`js/datos/evolucion.js`, `js/motor/evolucion.js`):
  - Cadena **Nimbu → Nimbu radiante** (`nimbu_evo`) al nivel 10 consumiendo
    `pocion_evolucion_baja_agua`.
  - Poción acuática: 10 escamas ondrinas + 4 helechos de río. Recetas equivalentes terrestre,
    volátil y etérea; materiales nuevos `helecho_de_rio`, `raiz_de_monte` y `pluma_de_brisa` con
    drops en Ondrino, Cervalto, Pedregol y Brizal.
  - Al evolucionar se conservan nivel, XP, equipo, memoria y habilidades; los atributos pasan a la
    especie nueva, se consume la poción, la salud se restaura al máximo y se registra
    `evolucion_nimbu_baja`.
  - Tarjeta **Evolución** en la ficha con requisitos, materiales, «Fabricar poción» y «Evolucionar»;
    aviso al subir de nivel cuando la evolución está disponible.
- **Habilidades** (`js/datos/habilidades.js`, `js/datos/aprendizaje.js`, `js/motor/habilidades.js`):
  - 27 habilidades aprendibles por elemento (agua, planta, roca, fuego, bruma, sombra y normal).
  - Catálogo de ofertas cada 10 niveles; Nimbu (agua): nivel 10 Burbuja, 20 Torrente, 30 Marea
    protectora, 40 Canto de lluvia, 50 Tsunami y 60 Ola de marea.
  - Máximo 5 habilidades. Tarjeta **Habilidades** en la ficha con explicación de la oferta,
    aprender, rechazar («Ahora no») y sustituir una habilidad cuando la lista está llena.
  - Las habilidades propias se guardan y se usan en combate (`crearCombatiente({ habilidades })`);
    las pociones son un tipo propio que no se vende en la tienda ni se usa en combate.
- **Assets de Nimbu radiante** (`assets/criaturas/nimbu_evo/`): manifiesto v2 con 26 animaciones y
  287 PNG (36 MB), más `retrato.webp`, `retrato_feliz.webp` y `avatar.webp`. La ficha usa el
  retrato feliz, el combate el retrato normal y el mapa el avatar, con respaldo a los de Nimbu.
- **Pruebas**: `npm test` pasa a **80 comprobaciones** con ritmo, entrenamiento, proximidad de
  20 m, migración v1→v2, reparto de 28 criaturas, evolución, aprendizaje/rechazo/sustitución,
  combate con habilidades propias, guardado v3, migración v2→v3 y assets de Nimbu radiante.
- Versión **0.8.0** en `package.json`, `VERSION` y `js/nucleo/constantes.js`
  (`NOMBRE_VERSION = "Evolución y aprendizaje"`).

### Cambiado

- `js/nucleo/estado.js`: **esquema v3** con `especie`, `habilidades`, `habilidadesAprendidas`,
  `habilidadesRechazadas`, `evoluciones`, `ritmo` y `actividad`; la especie del compañero se valida
  (`nimbu` o `nimbu_evo`), un mote personalizado se conserva y una especie inválida cae a Nimbu.
- `js/nucleo/guardado.js`: migraciones 0→1→2→**3**; la migración v2→v3 conserva la especie y añade
  los campos nuevos.
- `js/mundo/encuentros.js`: los encuentros ya no dependen de la ubicación del jugador; se reparten
  por hábitats de Vilamarxant y su nivel se ajusta al del jugador (−1..+2).
- La mochila etiqueta las pociones y muestra sus iconos; la tienda no las vende.

### Verificado

- **Node**: `npm test` → 80/80 en verde; `npm run balance` termina sin errores con Nimbu.
- **Navegador (tanda Nimbu)**: pin de 42 px, retrato en ficha y combate, tarjeta de ritmo,
  botón «Me he despertado» persistente, bloqueo de interacción a más de 20 m (confirmado por el
  usuario) y lista ordenada por cercanía.
- **Navegador (tanda 0.8.0)**:
  - Con Nimbu nivel 10 y 10 escamas + 4 helechos: fabricar poción habilitó «Evolucionar»; al
    evolucionar pasó a «Nimbu radiante» con salud 155 y guardado `nimbu_evo` +
    `evolucion_nimbu_baja`; la ficha cargó `retrato_feliz.webp`, el pin `avatar.webp` y el combate
    `retrato.webp` con Burbuja entre los movimientos.
  - Aprender Burbuja dejó 5/5 y la pista de Torrente al nivel 20.
  - **Sustitución con clic real**: con nivel 20 y 5/5, pulsar «Olvidar Pulso acuático» en la oferta
    de Torrente guardó `["golpe_basico","torrente","velo_bruma","chorro","burbuja"]` y
    `habilidadesAprendidas: ["burbuja","torrente"]`; el aviso «Nimbu olvida Pulso acuático y aprende
    Torrente» apareció y los datos persistieron tras recargar (esquema v3, versión 0.8.0).

### Pendiente / conocido

- Reproducción de las animaciones de Nimbu radiante: manifiesto y 287 frames cargados y
  comprobados, pero la interfaz usa retratos fijos. Siguiente mejora recomendada.
- Contenido definitivo y cadenas de evolución para las clases terrestre, volátil y etérea (sus
  pociones y recetas ya existen; solo Nimbu tiene evolución definida).
- Balance: Ignis n85 sigue siendo prácticamente invencible para Nimbu 80–90 con equipo (0–2 %); el
  arquetipo agresivo cae al 2–20 % con equipo desde el nivel 10; la obediencia inicial (44) hace
  dudar demasiado. La simulación usa Nimbu base, sin Nimbu radiante ni habilidades aprendidas.
- Compra/curación a menos de 20 m en navegador y GPS real/paseo físico completo sin probar.
- Prueba en móvil/HTTPS, necesidades de Nimbu y Docker + Supabase local (fase 5) pendientes.

## [0.7.0] — 2026-12-19

Primera versión jugable en local de PETXANTE: motor de combate 2.0 completo, datos de prueba,
persistencia, mundo determinista, interfaz web y pruebas automatizadas.

### Añadido

- **Datos** (`js/datos/`):
  - `especies.js`: Brumel, Brizal, Rocadrilo, Ondrino, Cervalto (4 encuentros de prueba),
    Pedregol, Ascuín e Ignis (jefe nivel 85 con 3 fases). Morfologías, tipos, hábitats,
    atributos base, crecimiento y habilidades.
  - `arquetipos.js`: 7 arquetipos con multiplicadores de vida, daño y defensa.
  - `habilidades.js`: ataques, guardia, velo de bruma, rastro espectral y estados veneno,
    quemadura, congelación y ralentización.
  - `objetos.js`: 6 espacios de equipo, 6 objetos con `bonos` y `bonosPct`, 4 consumibles,
    6 materiales, 2 recetas, drops y recompensas de jefe.
- **Motor** (`js/motor/`, sin DOM):
  - `atributos.js`: atributos efectivos con nivel, especie, entrenamiento, arquetipo, estados y
    equipo (bonos fijos + `bonosPct`); `poderBaseAtaque`.
  - `velocidad.js`: iniciativa con agilidad, morfología, tipo, entrenamiento, equipo y estados.
  - `obediencia.js`: 5 dimensiones, obediencia efectiva, probabilidad de obedecer y resultado
    obedecer / autónomo / dudar.
  - `progresion.js`: XP, niveles, puntos de habilidad, salud y tramos de escalado.
  - `combate.js`: máquina de estados por turnos con los 7 pasos del diseño, daño con arquetipo,
    fases de jefe, guardia, escudo, estados periódicos, consumo de objetos, huida y registro.
  - `inventario.js`: oro, objetos, equipo de 6 espacios sin duplicados, crafteo, drops,
    recompensas de jefe y compra/venta.
  - `ia_brumel.js`: memoria de 320 eventos, 6 patrones, tendencias, personalidad consolidada
    (≥ 3 eventos), afinidad, cambios de obediencia y decisiones autónomas.
- **Núcleo** (`js/nucleo/`):
  - `constantes.js`, `util.js` (RNG mulberry32, FNV-1a, haversine, fechas locales…).
  - `estado.js`: partida inicial y `sanearPartida` tolerante a datos rotos.
  - `guardado.js`: esquema v1, migraciones, respaldo, recuperación, exportar/importar JSON,
    borrar partida y resumen del almacén; `localStorage` inyectable para pruebas.
- **Mundo** (`js/mundo/`):
  - `encuentros.js`: 4 encuentros deterministas por fecha en 70 m, caché diaria, nido e Ignis.
  - `mapa.js`: Leaflet local, marcadores, geolocalización con errores y precisión.
- **Interfaz**: `index.html`, `css/estilo.css` (tema oscuro responsive), `js/principal.js`,
  vistas de mapa, ficha, mochila, equipo (dentro de ficha), combate (Luchar / Objetos / Huir,
  registro y resultado) y ajustes (exportar, importar, reiniciar).
- **Ejecución local**: `servidor.py` (puerto 8787, sin caché) e `iniciar.bat`.
- **Pruebas**: `pruebas/pruebas_motor.mjs` (61 comprobaciones) y
  `pruebas/simulacion_balance.mjs` (matriz de niveles y arquetipos, e Ignis).
- **Documentación**: `docs/modelo_datos.md`, `docs/balance.md`, este CHANGELOG y README
  actualizado.

### Corregido

- Imports inexistentes de `formatearNumero` en tres archivos.
- `recompensaJefe` en `js/principal.js` y un `JSON.parse` roto en `vista_combate.js`.
- El multiplicador de daño del arquetipo no se aplicaba en `calcularDanio`.
- Se activan los `bonosPct` del equipo (estaban en el motor sin datos que los usaran).

### Verificado en navegador (http://localhost:8787)

- Carga sin errores de consola; mapa Leaflet, 4 encuentros, nido e Ignis visibles.
- Combate completo: orden obedecida, duda (pierde turno), acción autónoma, derrota con salud a 1
  y victoria (+50 XP, +8 oro, fibra vegetal, memoria y aprendizaje actualizados).
- Descanso en el nido (salud al máximo), mochila con objeto, crafteo deshabilitado sin materiales.
- Guardado en `localStorage`, persistencia tras recargar y exportación/importación JSON
  (importación de prueba con oro 777 aplicada a cabecera y almacén).
- Reinicio de partida desde Ajustes con confirmación (vuelve a 50 de oro).

### Pendiente / conocido

- Especies, criaturas y cifras son de prueba; se sustituirán por las definitivas.
- Balance pendiente: Ignis n85 es prácticamente invencible para Brumel 80–90 con equipo; el
  arquetipo agresivo queda muy duro; la obediencia inicial (44) hace dudar mucho a Brumel en los
  primeros combates. Ver `docs/balance.md`.
- Prueba en móvil/GPS real y servicio por HTTPS pendientes.
- Docker + Supabase local (fase 5) sin iniciar.
