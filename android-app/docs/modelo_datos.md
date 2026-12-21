# PETXANTE 0.17.0 — Modelo de datos

Documento de referencia de la estructura de una partida guardada. Fuente en código:
`js/nucleo/estado.js` (forma y saneado) y `js/nucleo/guardado.js` (persistencia y migraciones).
Última revisión: 2026-12-20.

## 1. Almacenamiento local

| Clave de `localStorage` | Contenido |
|---|---|
| `petxante_partida_v1` (`CLAVE_GUARDADO`) | Partida principal en JSON |
| `petxante_partida_respaldo_v1` (`CLAVE_RESPALDO`) | Copia de la partida anterior (rotación automática al guardar) |

- `ESQUEMA_PARTIDA = 3`. La partida guarda también `version` (versión del juego, `0.17.0`).
- `guardar(almacen, partida)` escribe la partida con `esquema: 3` y la versión actual; la versión
  previa pasa a respaldo.
- `cargar(almacen)` intenta principal → respaldo → `null`; los datos corruptos no lanzan
  excepción, se descartan y se intenta el respaldo.
- `migrar(datos)` aplica migraciones por esquema:
  - `0 → 1`: rellena huecos con la partida inicial y unifica `brumel`/`nimbu`.
  - `1 → 2`: Brumel pasa a Nimbu (nombre, especie `nimbu`), se añaden `ritmo` y `actividad`, y se
    descarta la caché de encuentros v1 (4 criaturas alrededor del jugador) para regenerarla por
    hábitats.
  - `2 → 3`: el compañero conserva su especie (`nimbu`, `nimbu_evo`, `nimbu_evo2` o `nimbu_evo_final`), habilidades propias (máx. 5),
    `habilidadesAprendidas`, `habilidadesRechazadas` y `evoluciones`.
  - Ante un esquema desconocido más nuevo que el soportado se rechaza (`esquema_futuro`) para no
    corromper la partida.
- `exportarPartida(partida)` devuelve el JSON con metadatos (`exportado`, `version`).
- `importarPartida(texto)` valida, migra y sanea; devuelve `{ ok, partida, motivo }`.
- `borrarPartida(almacen)` elimina principal y respaldo.
- `almacenPorDefecto()` devuelve `window.localStorage`; los tests inyectan un mock.

## 2. Raíz de la partida

```json
{
  "esquema": 3,
  "version": "0.17.0",
  "creado": "ISO-8601",
  "actualizado": "ISO-8601",
  "jugador": { "nombre": "Peregrino", "ubicacion": { "lat": 0, "lng": 0, "precisionM": null, "fuente": "fallback", "fechaIso": "ISO-8601" } },
  "nido": null,
  "nimbu": { },
  "inventario": { "oro": 50, "objetos": { } },
  "mundo": { "fecha": "YYYY-MM-DD", "periodo": "dia", "encuentros": [ ], "centro": { "lat": 0, "lng": 0 } },
  "jefesDerrotados": { },
  "ajustes": { "mostrarCoordenadas": true, "autoGuardar": true }
}
```

Notas:

- `jugador.ubicacion.fuente`: `gps` | `manual` | `fallback`. Sin GPS se usa el centro de
  Vilamarxant (`39.5683, -0.6217`). `precisionM` solo se rellena con GPS.
- El compañero se guarda en `nimbu` desde el esquema v2; las partidas v1 usaban `brumel` y se
  migran automáticamente (el saneo también acepta `brumel` como respaldo).
- El equipo vive dentro de `nimbu.equipo` (un objeto por cada uno de los 6 espacios);
  no hay campo `equipo` en la raíz.
- `nido`: nido dinámico del jugador, `null` hasta que lo establece, o
  `{ "lat": 39.5675, "lng": -0.6231, "fechaIso": "YYYY-MM-DD" }`. Lo crea `crearNido(ubicacion, fechaIso)`
  y lo sanea `normalizarNido(valor)` (`js/nucleo/estado.js`): coordenadas finitas y acotadas
  (lat −90…90, lng −180…180), `fechaIso` como fecha local del último traslado o `null`. Solo se
  puede mudar una vez al día (`establecerNido()` en `js/principal.js` rechaza el traslado si
  `nido.fechaIso` es la fecha de hoy); descansar requiere estar a menos de 20 m del nido.
- `jefesDerrotados`: `{ [jefeId]: { primera: ISO-8601, victorias: n } }`. Sirve para dar la
  recompensa única de la primera victoria y la reducida después.

## 3. Nimbu (compañero)

```json
{
  "especie": "nimbu",
  "nombre": "Nimbu",
  "nivel": 1,
  "xp": 0,
  "puntosHabilidad": 0,
  "entrenamiento": 0,
  "equipo": { "cabeza": null, "parte_superior": null, "parte_inferior": null, "amuleto": null, "arma": null, "accesorio": null },
  "habilidades": ["golpe_basico", "pulso_bruma", "velo_bruma", "chorro"],
  "habilidadesAprendidas": [],
  "habilidadesRechazadas": [],
  "evoluciones": [],
  "obediencia": { "confianza": 50, "disciplina": 50, "vinculo": 45, "independencia": 35, "estres": 20 },
  "memoria": { "version": 1, "eventos": [ ], "contadores": { }, "tendencias": { }, "personalidad": "En formación", "afinidad": 50 },
  "ritmo": {
    "version": 1,
    "horasActivas": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "horasEntrenamiento": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "horasDespertar": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "horasSueno": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "ultimoDespertar": null,
    "ultimoEntrenamiento": null,
    "ultimoSueno": null
  },
  "actividad": {
    "version": 1,
    "fecha": "YYYY-MM-DD",
    "hoy": { "caminados": 0, "corridos": 0, "xp": 0 },
    "total": { "caminados": 0, "corridos": 0, "xp": 0 },
    "puntos": 0,
    "ultimo": null
  },
  "salud": 24
}
```

- `especie`: solo especies marcadas como `companero` en `js/datos/especies.js`:
  `nimbu`, `nimbu_evo`, `nimbu_evo2` y `nimbu_evo_final` (las cuatro formas de Nimbu). Cualquier
  otro valor (por ejemplo `ignis`) cae a `nimbu`.
  Un mote personalizado se conserva; el nombre `Brumel` heredado se convierte en `Nimbu`; el nombre
  se limita a 24 caracteres.
- `equipo`: usa los 6 espacios de `js/datos/objetos.js` (`ESPACIOS_EQUIPO`): un objeto por
  espacio, sin duplicados. Al equipar/desequipar el objeto se mueve entre mochila y espacio.
- `habilidades`: lista propia de la criatura, máximo **5** (`MAX_HABILIDADES`). Se validan ids
  conocidos, sin repetir; si la lista falta o queda vacía se usan las habilidades base de la
  especie. El combate usa esta lista (no la de la especie) cuando se pasa a `crearCombatiente`.
- `habilidadesAprendidas` y `habilidadesRechazadas`: registros de ids válidos, sin repetir, hasta
  100 por lista. Sirven para no volver a ofrecer una habilidad ya vista. La oferta pendiente se
  calcula con `ofertaHabilidad()` en `js/motor/habilidades.js` a partir del catálogo de
  `js/datos/aprendizaje.js` (cada 10 niveles; para Nimbu/agua: 10 Burbuja, 20 Torrente,
  30 Marea protectora, 40 Canto de lluvia, 50 Tsunami y 60 Ola de marea).
- `evoluciones`: ids de evoluciones completadas (por ejemplo `evolucion_nimbu_baja`), sin repetir,
  máximo 20. La cadena está en `js/datos/evolucion.js`: Nimbu → Nimbu radiante (nivel 10,
  `pocion_evolucion_baja_agua`) → Nimbu abisal (nivel 30, `pocion_evolucion_alta_agua`) → Nimbu
  glacial (nivel 60, `pocion_evolucion_final_agua`, forma final).
- `obediencia`: 5 dimensiones 0–100. La efectiva se calcula en `js/motor/obediencia.js`
  (confianza 35% + disciplina 35% + vínculo 30%, corregido por estrés). Los valores iniciales
  dan una obediencia efectiva de 44.
- `memoria`: IA conductual (`js/motor/ia_brumel.js`). `eventos` guarda como máximo 320 entradas
  (se recortan las más antiguas). `tendencias` se recalcula sobre una ventana de 120 eventos; una
  personalidad solo cambia con patrones consolidados (≥ 3 eventos).
- `ritmo`: memoria horaria de 24 cubetas (0–23) para actividad, entrenamiento, despertar y sueño,
  más la última marca ISO de cada hábito. Con 3 muestras en una hora se consolida el hábito y se
  aplica bono (1,05 despertar × 1,10 entrenar = 1,16 en la prueba) o penalización (0,85 en la hora
  de sueño). El multiplicador se acota a 0,7–1,25.
- `actividad`: metros caminados/corridos y XP de hoy y totales, fracción `puntos` (0–0,9999) y
  última lectura GPS válida `{ lat, lng, t }`. Al cambiar de fecha local se reinician los
  contadores de `hoy` y se conserva `total`.
- `salud`: se acota a `saludMax` (calculado con atributos efectivos: especie, nivel, entrenamiento,
  equipo y ritmo). Subir de nivel suma +10 de salud y +1 punto de habilidad. Al evolucionar la
  salud se restaura al máximo de la especie nueva.

## 4. Inventario, pociones y equipo

- `inventario = { oro, objetos: { [objetoId]: cantidad } }`.
- Equipo: objetos únicos (no se apilan ni se poseen dos veces).
- Consumibles, materiales y **pociones**: se apilan hasta 999.
- Las pociones de evolución son un tipo propio (`tipoObjeto(id) === "pocion"`): están en
  `POCIONES` (`js/datos/objetos.js`), no se venden en la tienda, no se gastan como objeto de
  combate y se consumen al evolucionar. Se muestran etiquetadas en la mochila.
- Recetas (`RECETAS`): 2 base (casco de cuero, amuleto de bruma) y 4 de poción con oro 0:
  - `pocion_evolucion_baja_agua`: 10 escamas ondrinas + 4 helechos de río.
  - `pocion_evolucion_baja_terrestre`: 10 piedras pulidas + 4 raíces de monte.
  - `pocion_evolucion_baja_volatil`: 10 fibras vegetales + 4 plumas de brisa.
  - `pocion_evolucion_baja_eterea`: 10 brumas cristalizadas + 4 musgos luminosos.
- Materiales y drops: `helecho_de_rio` (Mopi, 0,45), `raiz_de_monte` (Nerumi, 0,45;
  Pedregol, 0,25) y `pluma_de_brisa` (Vorak, 0,45). En 0.14.0: `diente_vorak` (Vorak, 0,50;
  precio 18), `piel_putrida` (Vorak, 0,35; 22), `gotas_evolutivas` (Mopi, 1,00; 30) y
  `cristal_profundo` (Nerumi, 0,45; 28).
- Drops por especie: `DROPS` en `js/datos/objetos.js`, aplicados con `aplicarDrops`.
- Recompensas de jefe: `RECOMPENSAS_JEFE` (Ignis: primera 500 oro + amuleto de bruma;
  posteriores 80 oro).

## 5. Mundo y encuentros

`mundo.fecha` es la fecha local `YYYY-MM-DD` del ciclo diario y `mundo.periodo` es `dia`
(07:00–21:59) o `noche` (22:00–06:59) según `periodoActual()`. Los encuentros son deterministas:
misma fecha y periodo → mismos encuentros (semilla `hashTexto("petxante_encuentros_v2_<fecha>")`
de día y con sufijo `_noche` de noche). La generación depende de la fecha, del periodo, del nivel
del jugador (`nivelJugador −1…+2`, acotado 1–100) y de la frecuencia día/noche de cada especie; la
ubicación del jugador se valida por compatibilidad pero ya no condiciona la posición. Se generan
**28 criaturas** (`NUM_ENCUENTROS`) repartidas por los hábitats reales de Vilamarxant
(`js/datos/vilamarxant.js`): agua 22 %, montaña 28 %, roca 10 %, pradera 34 % y fuego 6 %, con una
zona concreta elegida por área (radio²) y separación mínima de 60 m.

La especie de cada plaza se elige de `ESPECIES_POR_HABITAT[hábitat]` con su peso multiplicado por
el factor de frecuencia día/noche (`FRECUENCIAS`: baja ×0,55, baja-media ×0,85, media ×1,
media-alta ×1,25, alta ×1,6). La zona se elige por área entre las `zonasRespawn` de la especie que
pertenezcan a ese hábitat; si la especie aparece en un hábitat secundario sin zona de residencia
(Nerumi en pradera con peso 0,2, igual que Cervalto en 0.13), se usan todas las zonas de ese
hábitat. Así, Nerumi en montaña aparece siempre en `senda_rodanas` o `pedrera_del_viento`, y en
pradera en zonas de pradera.

Cada encuentro:

```json
{
  "id": "2026-12-19_07_mopi",
  "especieId": "mopi",
  "nombre": "Mopi",
  "lat": 39.578,
  "lng": -0.64,
  "nivel": 2,
  "habitat": "agua",
  "zonaId": "rio_turia_centro",
  "zonaNombre": "Riu Túria (centro)",
  "esJefe": false,
  "visto": false,
  "derrotado": false,
  "periodo": "dia"
}
```

- `id`: `<fecha>_<NN>_<especieId>`, con NN a dos cifras.
- `mundo.centro` guarda el centro de referencia de Vilamarxant (no la posición del jugador).
- Al cambiar el día o el periodo se regeneran; dentro del mismo día y periodo se conservan
  `visto` y `derrotado` (al cambiar solo de periodo se conservan las marcas por id). Las cachés
  anteriores a 0.14.0 (sin `periodo` o con especies retiradas como brizal/ondrino/cervalto) se
  regeneran y `sanearEncuentros` descarta especies inexistentes y fija el nombre canónico.
- El saneo admite hasta 48 encuentros en la caché.
- Puntos especiales (`obtenerPuntosEspeciales(nido)` en `js/mundo/encuentros.js`):
  - `nido_nimbu` (`puntoNido(nido)`): nido **dinámico** del jugador en la ubicación donde lo
    estableció o mudó (no es un punto fijo); permite descansar y recuperar salud. Si `nido` es
    `null` o inválido no se añade.
  - `jefe_ignis`: único punto fijo de `PUNTOS_ESPECIALES`, Ignis nivel 85 a 180 m este y 140 m
    norte del centro (~227,8 m).
  - `obtenerPuntosEspeciales` devuelve copias para no exponer los objetos internos.
- Servicios fijos (`SERVICIOS_MAPA`): tienda de Vilamarxant (antiguo Consum Sant Antoni) y centro
  médico (Centro de Salud de c/ Font Nova). Son puntos de juego, no proceden de la cartografía.
- Proximidad (`DISTANCIA_INTERACCION_M = 20` m): tienda, centro médico, nido, jefe y criaturas
  exigen estar a ≤ 20 m; `estaCercaDe()` aplica la comprobación.
- Un encuentro derrotado no vuelve a ofrecer combate ese día.

## 6. Saneado al cargar/importar (`sanearPartida`)

- Nunca lanza excepción: ante campos ausentes o corruptos aplica valores por defecto.
- `especie` del compañero validada (`nimbu`, `nimbu_evo`, `nimbu_evo2` o `nimbu_evo_final`); si es
  inválida cae a `nimbu`.
- `nivel` 1–100, `entrenamiento` 0–10, `salud` 1–`saludMax`, XP ≥ 0 (entero, tope 1e9).
- Elimina equipo duplicado, objetos repetidos (el equipo es único) y espacios inválidos;
  `sanearEquipo` devuelve `{ equipo, descartados }`.
- Normaliza habilidades (máx. 5, ids conocidos), registros de aprendidas/rechazadas (máx. 100),
  evoluciones (máx. 20), obediencia, memoria, ritmo, actividad, inventario, encuentros, ajustes y
  `nido` (`normalizarNido`: válido o `null`).
- Los jefes derrotados se conservan; los encuentros se limitan a 48 entradas.
- Una partida v2 se migra a v3 conservando la especie y añadiendo los campos nuevos; una v1 se
  migra pasando por v2 y v3.

## 7. Registro de combate y efectos (0.16.0)

El registro de combate (`combate.registro`) no se guarda en la partida: vive en memoria mientras
dura el combate. Cada línea es `{ turno, actor, texto }` (con `actor`: `aliado`, `enemigo` o
`sistema`) y, desde la 0.16.0, puede incluir `efectos` (un objeto o una lista) con los efectos
estructurados que usan los números flotantes:

- `{ tipo: 'danio', objetivo, cantidad, mitigado?, critico? }`
- `{ tipo: 'curacion', objetivo, cantidad }`
- `{ tipo: 'energia', objetivo, cantidad }`
- `{ tipo: 'defensa', objetivo, reduccion, turnos, refleja? }`

`objetivo` es el nombre del combatiente. `numerosFlotantesCombate()` agrupa por lado y tipo; si
una línea no trae `efectos` (registros antiguos o líneas sin estructurar), deduce el número del
texto. El esquema de guardado no cambia en la 0.16.0 (sigue siendo v3): solo cambia `version` a
`0.16.0`. La 0.17.0 tampoco cambia el esquema ni el formato del registro:
`planificarPasosCombate()` (`js/motor/animacion.js`) agrupa las líneas nuevas en pasos
reproducibles para la vista (`aviso`, `danio`, `fallo`, `defensa`, `curacion` y `final`) sin
modificar lo guardado; `version` pasa a `0.17.0`.

## 8. Correspondencia prevista con Supabase local (fase 5)

No implementado todavía. La migración se hará cuando el modelo esté estable (esquema v3):

| Tabla | Origen en la partida |
|---|---|
| `partidas` | Raíz: jugador, ajustes, oro, esquema, versión, fechas |
| `nimbu_estado` | `nimbu` sin memoria, equipo, actividades detalladas ni habilidades |
| `nimbu_memoria` | `nimbu.memoria.eventos` (tope 320, recorte por fecha) |
| `criaturas` | Futuras criaturas adoptadas/capturadas; incluirá las formas de Nimbu (`nimbu`/`nimbu_evo`/`nimbu_evo2`/`nimbu_evo_final`), habilidades y evoluciones |
| `inventario` | `inventario.objetos` (objeto_id, cantidad), incluidas las pociones de evolución |
| `equipamiento` | `nimbu.equipo` (criatura + espacio único, 6 espacios) |
| `jefes_derrotados` | `jefesDerrotados` (jefe_id, primera victoria, victorias) |
| `mundo_encuentros` | `mundo.encuentros` (fecha, coordenadas, especie, estado) |
| `historial_eventos` | Registro de acciones y resultados (auditoría) |

Las columnas de ritmo (`horasActivas`, `horasEntrenamiento`, `horasDespertar`, `horasSueno`,
últimas marcas) y de actividad (`fecha`, `hoy`, `total`, `puntos`, `ultimo`) pueden ir en
`nimbu_estado` como `jsonb`. Todas las tablas con RLS por `auth.uid()`; solo la `anon key` local
llegará al navegador. `localStorage` se mantiene como caché/offline.
