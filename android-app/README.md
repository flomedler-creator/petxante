# PETXANTE para Android — README

Copia paralela de **PETXANTE 0.17.0** preparada para instalarla como app en el móvil
(Android). El proyecto web original (ahora en `C:\Users\Usuario\Desktop\PETXANTE\web`) no se ha
modificado. Última actualización: 2026-12-20 (sincronizada con el proyecto web 0.17.0).

> Estado: **APK de depuración 0.17.0 compilada** con toda la web del proyecto original
> sincronizada (159/159 pruebas en verde sobre la copia Android). La 0.12.0 anterior se
> instaló y funcionó en el móvil (login, mapa, GPS, nube); la instalación y prueba en
> el dispositivo de esta 0.17.0 queda pendiente. Quedan pendientes el GPS con la
> pantalla apagada y la firma de release (ver «Qué falta»).

---

## 1. Qué es PETXANTE

RPG de criaturas basado en el mundo real y en el GPS, ambientado en **Vilamarxant**
(Valencia). No es un «Pokémon GO» de capturar sin parar: la idea es convertir la
exploración real en descubrimiento — encontrar criaturas escasas y coherentes con su
hábitat, desarrollar a un compañero (**Nimbu**) y combatir con progresión a largo
plazo hasta el nivel 100.

### Pilares

- **Mapa real**: Leaflet 1.9.4 (local) con teselas en vivo de Esri World Street Map
  filtradas en estilo «anime pastel»; polígono del término de Vilamarxant y zona de
  juego dentro de él.
- **Compañero Nimbu**: criatura de agua con retrato, pin propio en el mapa, ritmo
  vital, entrenamiento, evolución y aprendizaje de habilidades.
- **GPS y entrenamiento físico**: caminar o correr da XP real y modula atributos
  según la hora del día.
- **Combate por turnos** con iniciativa por velocidad, arquetipos enemigos,
  estados (veneno, quemadura, congelación…), obediencia/personalidad de Nimbu y
  recompensas.
- **Evolución y habilidades**: cadena completa Nimbu → Nimbu radiante (10) → Nimbu
  abisal (30) → Nimbu glacial (60); máximo 5 habilidades conocidas, con oferta cada
  10 niveles.
- **Equipo, inventario y fabricación**: 6 espacios de equipo, consumibles,
  materiales, pociones de evolución y recetas.
- **Jefes y puntos de interés**: jefe **Ignis** (nivel 85, mecánicas por fases),
  nido dinámico del jugador (se muda una vez al día), tienda y centro médico en
  coordenadas reales.
- **Cuentas y nube**: registro/login con usuario y contraseña, partida sincronizada
  y ranking de jugadores sobre un **Supabase local en Docker**.
- **Interfaz** pensada para móvil y escritorio: pestañas Mapa, Nimbu, Mochila,
  Ajustes y Admin, tema claro redondeado, animaciones de Nimbu (sprites PNG) y
  música de fondo.

### Mundo y criaturas

- **29 zonas de hábitat** definidas en el término de Vilamarxant (río Túria, embalses,
  balsas, barrancos, La Rodana, El Para-rajos, Pic de l'Àguila, etc.), repartidas
  entre hábitats: pradera, agua, roca, montaña, fuego y bruma.
- **28 criaturas salvajes al día**, deterministas por fecha (misma fecha → mismos
  puntos), repartidas por hábitat y con nivel cercano al del jugador (−1 a +2).
  Los encuentros de prueba son Vorak, Rocadrilo, Mopi y Nerumi; hay **ciclo día/noche**
  (día 07–21, noche 22–06) con especies y probabilidades propias.
- **11 especies actuales (de prueba)**: Nimbu, Nimbu radiante, Nimbu abisal, Nimbu
  glacial, Vorak, Rocadrilo, Mopi, Nerumi, Pedregol, Ascuín e Ignis. Se sustituirán
  por las definitivas.
- **Puntos fijos**: tienda de Vilamarxant, centro médico e Ignis; el **nido** es
  dinámico (lo establece o muda el jugador una vez al día).
- **Interacción a menos de 20 m**: tienda, centro médico, nido, jefe y criaturas
  exigen estar a ≤ 20 m (el botón se desactiva y se indica la distancia). La lista
  de criaturas sale ordenada por cercanía.

### Nimbu y progresión

- Nivel máximo **100**. XP para pasar de `n` a `n+1`: `XP(n) = 120 + 35n + 5n^1,30`
  (acumulada hasta 100: 270.681 XP). Al subir: +1 nivel, +1 punto de habilidad,
  +10 de salud.
- **Entrenamiento GPS** (`js/motor/entrenamiento.js`):
  - **sesión de entrenamiento**: 1 XP cada **50 m** al inicio (20 XP/km) y el
    multiplicador crece de forma lineal hasta **×30 a los 10 km** de la sesión
    (≈ 3.100 XP en total); la ficha lo resume en el chip «🔥 Sesión: km · ×mult · XP/km»;
  - corriendo (≥ 2,2 m/s) las mismas distancias dan un **+50 %** de XP;
  - la sesión se reinicia tras 30 min sin movimiento válido o al cambiar de día;
  - se descartan saltos > 12 m/s (vehículo), lecturas imprecisas (> 80 m), ruido
    (< 2,5 m) y pausas > 90 s;
  - **ritmo vital**: Nimbu aprende sus horas habituales de despertar y entrenar; en
    su hora fuerte gana un bono (×1,05 despertar × ×1,10 entrenar ≈ ×1,16, tope
    ×1,25) y en su hora de sueño tiene penalización (×0,85). El bono se aplica
    también en combate;
  - el hábito se registra una vez por sesión (primer movimiento del día o tras 6 h).
- **Evolución**: cadena completa **Nimbu → Nimbu radiante (nivel 10) → Nimbu abisal
  (nivel 30) → Nimbu glacial (nivel 60, forma final)**, cada salto consumiendo su
  poción acuática (*baja*: 10 escamas + 4 helechos; *alta*: 20 escamas + 8 helechos;
  *final*: 30 escamas + 12 helechos + 4 musgos luminosos) y con su vídeo a pantalla
  completa. Hay pociones equivalentes para clases terrestre, volátil y etérea, aunque
  solo Nimbu tiene cadena definida por ahora.
- **Habilidades**: **58 habilidades**, 9 elementos y 10 estados; oferta cada
  10 niveles; máximo 5 conocidas.
- **Combate**: XP por enemigo ≈ `30 + 15·nivel + 5·nivel^1,1` (jefe ×4); oro ≈
  `6 + 2·nivel` (jefe ×5); 7 arquetipos enemigos (tank, agresivo, veneno, quemadura,
  congelación, equilibrado y control). Escena con imagen de fondo según hábitat
  (pradera, montaña o río), **tarjetas de poder** (poder, precisión, coste de energía,
  tipo y efecto estimado), **números flotantes** sobre los sprites (2,4 s) y **ritmo
  por pasos**: cada línea del turno se reproduce con su pose y la entrada queda
  bloqueada hasta terminar el turno.

### Objetos

- **6 piezas de equipo** (casco, coraza, botas, amuleto, arma, accesorio).
- **4 consumibles** (baya vital, elixir de energía, antídoto, pomada de quemaduras).
- **13 materiales** (los 9 básicos: fibra vegetal, piedra pulida, escama ondrina,
  ceniza caliente, musgo luminoso, bruma cristalizada, helecho de río, raíz de monte
  y pluma de brisa; más diente de Vorak, piel pútrida, gotas evolutivas y cristal
  profundo).
- **6 pociones de evolución** (baja acuática, terrestre, volátil y etérea; alta y
  final acuáticas) y **8 recetas**.
- **Recompensa de jefe** de Ignis.

### Cuentas y nube (`supabase/`)

- Supabase local en Docker con puertos propios: API **54421**, DB 54422, Studio
  **54423**, Inbucket 54424, Analytics 54427.
- Cuentas con nombre de usuario y contraseña (se sintetiza
  `<usuario>@petxante.local`; no hay correo ni verificación).
- RPCs `guardar_partida`, `cargar_partida`, `registrar_evento`; vista pública
  `ranking_jugadores`. Toda la seguridad es RLS por `auth.uid()`.
- La partida también se guarda en `localStorage` (clave `petxante_partida_v1`,
  esquema v3); la nube es la fuente de verdad cuando hay sesión.
- Música de fondo en bucle (normal/combate) y animaciones propias de las tres formas
  evolucionadas de Nimbu (`nimbu_evo`, `nimbu_evo2`, `nimbu_evo_final`; 26 animaciones
  y 287 PNG cada una) en ficha, pin y combate.

### Interfaz

- **Mapa**: pin de Nimbu, criaturas, nido dinámico (botones «Establecer nido aquí» /
  «Mudar nido aquí»), Ignis, tienda, centro médico, botones «🎯 Mi ubicación»
  (enciende/apaga el GPS) y «🔄 Nueva zona» (regenera criaturas del día), HUD con
  precisión del GPS.
- **Nimbu**: retrato animado, nivel, XP, salud, atributos, ritmo y entrenamiento (con
  chip de sesión), evolución (cadena completa), habilidades, obediencia, memoria,
  personalidad y tarjeta de nido con botón y distancia.
- **Mochila**: objetos, recetas, equipo.
- **Ajustes**: cuenta, estado de la nube, ranking, exportar/importar JSON,
  reiniciar partida, cerrar sesión.
- **Admin** (pruebas): subir niveles, nivel 100, curar, evolucionar ya, dar oro,
  materiales, objetos, pociones, y **criaturas de prueba** (4 criaturas de nivel 1–2
  a menos de 20 m para probar combate sin salir a caminar).

### Tecnología del juego

- JavaScript puro con **ES modules**, sin bundler. `index.html` + `css/estilo.css`
  + `js/principal.js` (orquesta) + `js/nucleo` (estado, guardado, nube, util),
  `js/motor` (combate, progresión, entrenamiento, ritmo, evolución, inventario,
  admin…), `js/mundo` (mapa, encuentros), `js/datos` (especies, habilidades,
  objetos, vilamarxant), `js/interfaz` (vistas), `vendor/leaflet` (Leaflet local).
- En escritorio se sirve con `python servidor.py` en `http://localhost:8787`.
- Recursos online: teselas de Esri (mapa), fuentes Google (Baloo 2, Nunito).
  Sin Internet el mapa sale sin teselas y las fuentes caen a las del sistema;
  la lógica del juego sigue funcionando.

---

## 2. Qué es esta carpeta (versión Android)

`C:\Users\Usuario\Desktop\PETXANTE\android-app` es la **copia paralela** del juego
envuelta con **Capacitor 9.2.0** para generar una APK instalable en Android.

### Cómo se conecta el móvil desde fuera de casa

- **El juego va dentro de la APK**: `app/` (index.html, css, js, vendor, assets)
  se empaqueta en `android/app/src/main/assets/public`. El móvil no necesita
  `servidor.py` ni la carpeta del PC para abrir el juego.
- **Los datos viven en el Supabase local del PC**. Para llegar a él sin abrir
  puertos en el router y sin exponerlo a Internet se usa **Tailscale** (VPN privada):

  ```
  Móvil (app PETXANTE) → Tailscale del móvil ⇄ Tailscale del PC (100.69.232.56)
        https://florianmedler.tail08f6d7.ts.net:8443 → http://127.0.0.1:54421 (Kong/Supabase)
  ```

- El PC publica Supabase con:
  `tailscale serve --bg --https=8443 http://127.0.0.1:54421`
  - solo accesible por dispositivos de la **misma cuenta de Tailscale** (no es
    Internet abierto; el Funnel que ya había en el 443 → 127.0.0.1:8080 no se tocó);
  - con certificado HTTPS válido (la app no necesita tráfico en claro);
  - persistente tras reinicios (`--bg`). Se revierte con
    `tailscale serve --https=8443 off`; respaldo de la configuración previa en
    `C:\Users\Usuario\AndroidDev\tailscale_serve_backup.json`.
- En el móvil basta con tener la app **Tailscale** conectada con la misma cuenta
  (el dispositivo `redmi-note-13-pro` ya estaba en la tailnet). Funciona igual en
  el wifi de casa o con datos móviles. Sin Tailscale la app abre y se juega en local,
  pero el login y la nube dan error de conexión.
- En esta copia, `app/js/nucleo/supabase_config.js` tiene
  `SUPABASE_URL = 'https://florianmedler.tail08f6d7.ts.net:8443'` (el proyecto
  original apunta a `http://127.0.0.1:54421`).

### Datos de la app Android

| Dato | Valor |
|---|---|
| appId / paquete | `com.petxante.app` |
| Nombre | PETXANTE |
| Versión | 0.17.0 (versionCode 2) |
| minSdk / targetSdk / compileSdk | 26 / 37 / 37 |
| WebView | Capacitor 9.2.0, `androidScheme: https` (origen `https://localhost`) |
| Permisos | INTERNET, ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION (GPS opcional) |
| APK | `PETXANTE-0.17.0-android-debug.apk` (~185 MB, firmada con clave debug; 1091 archivos web embebidos) |
| Icono / splash | Generados con el retrato de Nimbu |

---

## 3. Qué hay en la carpeta

```
android-app/
├─ README.md                        Este documento
├─ CHANGELOG.md / VERSION / docs/   Documentación del proyecto original (0.17.0)
├─ PETXANTE-0.17.0-android-debug.apk  APK instalable (copia de app-debug.apk)
├─ package.json / package-lock.json   Dependencias Capacitor (core, android, cli 9.2.0)
├─ capacitor.config.json            Configuración de Capacitor
├─ gradle_build.log                 Salida de la última compilación Gradle
├─ app/                             Web del juego empaquetada en la APK (webDir)
│  ├─ index.html                    (viewport ajustado para Android)
│  ├─ css/, js/, vendor/, assets/   Copia del proyecto original
│  └─ js/nucleo/supabase_config.js  URL de Tailscale en lugar de 127.0.0.1
├─ herramientas/
│  └─ generar_recursos.py           Genera iconos y splash con Nimbu (Pillow)
├─ android/                         Proyecto Android nativo (Capacitor)
│  ├─ app/src/main/AndroidManifest.xml   Permisos de ubicación
│  ├─ app/src/main/res/…            Iconos, splash, tema claro
│  ├─ app/src/main/assets/public/   Copia de app/ que usa `cap sync`
│  ├─ app/build.gradle              versionName "0.17.0" (versionCode 2)
│  ├─ local.properties              sdk.dir → C:/Users/Usuario/AndroidDev/sdk
│  └─ app/build/outputs/apk/debug/app-debug.apk   APK generada por Gradle
└─ node_modules/                    Dependencias de Capacitor
```

### Cambios respecto al proyecto original (solo en esta copia)

- `app/js/nucleo/supabase_config.js`: `SUPABASE_URL` → URL de Tailscale (:8443).
- `app/index.html`: viewport sin `viewport-fit=cover` para que la WebView de
  Capacitor quede dentro de las barras del sistema (Android 15+ es edge-to-edge).
- `capacitor.config.json`: plugin `SystemBars` con `style: LIGHT` (iconos oscuros
  sobre fondo claro), `insetsHandling: native`, `initialViewportFitValueHint: contain`.
- `android/app/src/main/AndroidManifest.xml`: permisos de ubicación fina y aproximada
  + `uses-feature` de GPS no obligatorio.
- `android/app/build.gradle`: `versionName "0.17.0"` (versionCode 2).
- `android/app/src/main/res/values/styles.xml` y `petxante_colores.xml`: tema claro
  con fondo `#FFF7FB` detrás de las barras del sistema.
- `android/app/src/main/res/values/ic_launcher_background.xml`: fondo rosa del icono.
- Iconos (`mipmap-*`) y splash (`drawable*`) regenerados con el retrato de Nimbu
  mediante `herramientas/generar_recursos.py`.
- `android/gradle.properties`: memoria de Gradle a 2048 MB.
- **Código y assets del juego sincronizados con PETXANTE 0.17.0**: `js/`, `css/`,
  `vendor/` y `assets/` son idénticos al proyecto original (incluye la cadena
  Nimbu → radiante → abisal → glacial, `assets/criaturas/nimbu_evo2/`,
  `assets/criaturas/nimbu_evo_final/`, los tres `assets/animaciones/*.mp4`,
  `assets/fondos/`, `js/motor/escenarios_combate.js`, el combate por pasos, los
  números flotantes, el nido dinámico y el ciclo día/noche). Las **únicas**
  diferencias web respecto al original son la URL de Tailscale y el viewport.

El aviso «Studio: http://127.0.0.1:54423» de la pestaña Ajustes es texto informativo
heredado de la versión web; en el móvil no aplica.

---

## 4. Cómo se instala y se juega

1. Pasar `PETXANTE-0.17.0-android-debug.apk` al móvil (cable, Drive, Telegram…).
2. Abrirla y permitir «instalar apps desconocidas» para la app con la que se abra.
3. En el móvil, abrir **Tailscale** y conectarlo con la misma cuenta del PC.
4. En el PC deben estar encendidos **Docker/Supabase** y **Tailscale**. No hay que
   tocar el router.
5. Abrir PETXANTE; al primer uso del mapa conceder el permiso de ubicación
   (mejor **Precisa**; con «aproximada» el juego descarta lecturas de más de 80 m).

Uso básico: crear cuenta o entrar → pestaña Mapa → pulsar **🎯 Mi ubicación** para
encender el GPS (el botón pasa a «⏹ Detener GPS») → caminar. Cada 20 m se suman XP
a Nimbu con un aviso en pantalla. Para combatir, acercarse a menos de 20 m de una
criatura del mapa. **🔄 Nueva zona** regenera las criaturas del día (mismas
posiciones para la misma fecha). En **Admin** hay criaturas de prueba a menos de
20 m para probar sin salir a la calle.

---

## 5. Cómo se recompila

Herramientas instaladas en el PC (fuera del proyecto):

- JDK 21: `C:\Users\Usuario\AndroidDev\jdk\jdk-21.0.13.1+2`
- Android SDK: `C:\Users\Usuario\AndroidDev\sdk`
  (platform-tools 37.0.3, platform 37.0, build-tools 37.0.0)
- Node 24 / npm 11 (ya estaban)

Desde Git Bash, en `C:\Users\Usuario\Desktop\PETXANTE\android-app`:

```bash
npx cap sync android          # copia app/ dentro del proyecto Android
cd android
export JAVA_HOME="C:/Users/Usuario/AndroidDev/jdk/jdk-21.0.13.1+2"
export ANDROID_HOME="C:/Users/Usuario/AndroidDev/sdk"
./gradlew.bat assembleDebug --no-daemon --console=plain < /dev/null
cp app/build/outputs/apk/debug/app-debug.apk ../PETXANTE-0.17.0-android-debug.apk
```

- Si cambias código web, edita siempre `android-app/app/…` (o vuelve a copiar
  desde el proyecto original) y ejecuta `npx cap sync android` antes de compilar.
- El `< /dev/null` y `--console=plain` evitan el error de consola de Gradle en Git Bash.
- Regenerar iconos/splash: `python herramientas/generar_recursos.py` (requiere Pillow).

---

## 6. Qué falta

### Android (esta copia)

- **APK 0.17.0 pendiente de instalar y probar en el móvil**: está compilada y su web
  es idéntica a `app/` (1091 archivos, 159/159 pruebas en verde), pero no se ha
  instalado en el dispositivo; la última versión probada allí fue la 0.12.0.
- **GPS con la pantalla apagada / en segundo plano (lo más importante)**: cuando
  Android manda la app a segundo plano o apaga la pantalla, la WebView deja de
  recibir lecturas y no se suman metros. Esta versión no incluye servicio de
  ubicación en segundo plano (no hay plugin nativo de geolocalización ni foreground
  service; se deduce del código). Solución: plugin nativo (p. ej. geolocalización en
  segundo plano de Capacitor o código propio con `ForegroundService` + permisos
  `ACCESS_BACKGROUND_LOCATION`/`FOREGROUND_SERVICE_LOCATION` + aviso persistente +
  pedir exención de optimización de batería) y pasar las lecturas a la web.
- **Firma de release**: la APK actual está firmada con la clave debug de Android
  (`CN=Android Debug`) y solo es apta para pruebas. Para distribuirla: crear un
  keystore propio, configurar `signingConfig` en `android/app/build.gradle` y
  compilar `assembleRelease` (ya tiene `minifyEnabled true`). Guardar el keystore
  fuera del proyecto.
- **URL de Supabase fija**: si cambia el nombre del PC en Tailscale o la tailnet,
  hay que editar `app/js/nucleo/supabase_config.js`, sincronizar y recompilar. No
  hay pantalla para configurar la URL desde la app.
- **Distribución / actualizaciones**: no hay tienda ni autoactualización; las
  versiones se pasan a mano. Cada cambio de código web exige recompilar la APK.
- **Pruebas en dispositivo**: solo está probada en el móvil del usuario
  (`redmi-note-13-pro`, Android desconocido). No hay pruebas instrumentadas ni
  verificación en otros Android/versiones. Pantalla apagada, permisos denegados
  tras actualizar y rotación quedan por probar.
- **Mapa sin red**: las teselas de Esri y las fuentes de Google son online; sin
  Internet el mapa se ve vacío (la lógica del juego sigue funcionando). No hay
  teselas offline.
- **Texto «Studio: http://127.0.0.1:54423»** en Ajustes: informativo heredado, no
  aplica en el móvil (cambio cosmético pendiente).
- **Icono/splash**: generados a partir del retrato web de Nimbu (207×240); cuando
  exista arte definitivo de la app conviene sustituirlos.
- **Música**: el audio de la WebView depende del gesto del usuario; si no suena al
  arrancar, hay que tocar la pantalla (comportamiento normal de Android).

### Del juego (heredado del proyecto original)

- **Contenido definitivo**: sustituir las especies de prueba (Nimbu, Nimbu radiante,
  Nimbu abisal, Nimbu glacial, Vorak, Rocadrilo, Mopi, Nerumi, Pedregol, Ascuín e
  Ignis) por las criaturas originales con cifras y sprites definitivos; definir
  cadenas de evolución para clases terrestre, volátil y etérea.
- **Balance**: Ignis n85 es prácticamente invencible para Nimbu 80–90 con equipo
  (0–2 %); el arquetipo agresivo cae al 2–20 % con equipo desde el nivel 10; la
  obediencia inicial hace dudar demasiado a Nimbu. La simulación usa Nimbu base, sin
  las formas evolucionadas ni habilidades aprendidas.
- **Necesidades de Nimbu** (hambre, energía, ánimo…): diseñadas, no implementadas.
- **Verificaciones en navegador** pendientes en el proyecto original: tarjetas con
  efecto, tamaño de Mopi, flujo real de los tres vídeos de evolución, cadena completa
  en navegador, pose de guardia en combate real, compra/curación a menos de 20 m y
  escenario con Nimbu radiante sembrado en `localStorage`.
- **Pruebas**: `npm run test:nube` apunta a `pruebas/pruebas_nube.mjs`, que no existe.
- **Fases posteriores**: mundo GPS con hábitats reales, RPG avanzado y pulido 1.0.

---

## 7. Qué está verificado y qué no

**Verificado en la construcción (2026-12-20, versión 0.17.0)**

- Sincronización con el proyecto original: `js/`, `css/`, `vendor/` y `assets/`
  idénticos a PETXANTE 0.17.0 salvo la URL de Tailscale (`supabase_config.js`) y el
  viewport (`index.html`).
- `node pruebas/pruebas_motor.mjs` contra `app/`: **159/159** comprobaciones en verde.
- `npx cap sync android` correcto y compilación Gradle `BUILD SUCCESSFUL` (62 tareas).
- APK: paquete `com.petxante.app`, versión 0.17.0 (versionCode 2), targetSdk 37,
  firmada en debug, **1091 archivos web embebidos** en `assets/public` idénticos a
  `app/` (más `cordova.js` y `cordova_plugins.js` de Capacitor), URL de Tailscale y
  viewport sin `viewport-fit=cover` correctos dentro de la APK.

**Verificado el 2026-12-19 con la 0.12.0**

- Servidor a través de Tailscale: `/auth/v1/health` → 200 (GoTrue v2.197.0),
  `/rest/v1/` → 200, CORS `Access-Control-Allow-Origin: *` para el origen de la app,
  login con credenciales falsas → 400 `invalid_credentials`.
- MagicDNS activo en la tailnet (el nombre `ts.net` resuelve a la IP del PC).

**Confirmado por el usuario (0.12.0)**

- APK instalada y funcionamiento básico correcto en el móvil (pendiente de una
  prueba más larga de paseo y de la pantalla apagada).

**No verificado**

- La 0.17.0 en el móvil (instalación y prueba), GPS en segundo plano, firma de
  release, otros dispositivos Android, mapa sin red, y todo lo marcado como pendiente
  en el proyecto original.

---

## 8. Plan: app pública para todo el mundo y pasos con la pantalla apagada

Dos objetivos independientes que conviene abordar en este orden (primero el
conteo en segundo plano, que se puede probar en privado; después la publicación).

### 8.1 Pantalla apagada: que siga contando pasos (y distancia)

**Problema**: hoy el GPS lo consume la WebView (`navigator.geolocation`). Cuando
Android apaga la pantalla o manda la app a segundo plano, la WebView se pausa y no
llegan lecturas: no se suman metros. El podómetro hardware (`TYPE_STEP_COUNTER`),
en cambio, lo cuenta el chip de sensores aunque la app esté cerrada; solo hay que
leerlo desde un **servicio en primer plano** que mantenga vivo el proceso.

**Diseño recomendado (podómetro + GPS opcional)**

1. **Servicio nativo en primer plano (Java/Kotlin, en `android/app/src/main/java/...`)**
   - `BackgroundStepService` con `START_STICKY`, notificación persistente
     («PETXANTE está entrenando a Nimbu») y `foregroundServiceType="health"`.
   - Registra `SensorManager.TYPE_STEP_COUNTER` (fallback `TYPE_STEP_DETECTOR`).
   - Guarda cada delta de pasos con marca de tiempo en `SharedPreferences`/Room
     (sesión, día, pasos, metros estimados con zancada ~0,70–0,76 m).
   - Al abrir la app, el plugin Java expone `getPendingReadings()` y la web los
     reenvía a `procesarPaso`/nuevo `procesarDistancia`; después se vacían.
   - Alternativa valorable: añadir `FusedLocationProviderClient` cada 60 s mientras
     el servicio está activo para descontar vehículos y calibrar la zancada.
2. **Permisos y manifiesto (Android 10–16)**
   - `ACTIVITY_RECOGNITION` (runtime desde Android 10), `FOREGROUND_SERVICE`,
     `FOREGROUND_SERVICE_HEALTH` (Android 14+), `POST_NOTIFICATIONS` (13+).
   - `WAKE_LOCK`; no hace falta `ACCESS_BACKGROUND_LOCATION` si solo se usan pasos
     (importante: evita la revisión dura de Google Play).
   - Pedir exención de optimización de batería con intento
     `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` y explicar en Xiaomi/Redmi/OPPO
     lo de «sin restricciones» / «inicio automático» (en el Redmi actual es
     imprescindible; MIUI mata servicios en segundo plano).
3. **Puente Capacitor**
   - Plugin propio `StepService` (`@CapacitorPlugin`, métodos `start()`, `stop()`,
     `getPendingReadings()`, `isRunning()`); añadirlo a `capacitor.plugins.json`
     o como módulo local en `android/capacitor.settings.gradle` si se publica como
     paquete npm interno. Alternativa rápida para validar: `@capgo/capacitor-pedometer`
     o `@capawesome/capacitor-pedometer` (leen el sensor, pero según su documentación
     **no cuentan en segundo plano**, sirven para el prototipo en primer plano).
4. **Cambios en el motor (en `PETXANTE` original y luego copiar a `app/`)**
   - `js/motor/entrenamiento.js`: añadir `procesarTramo(actividad, {pasos, metros,
     t}, opciones)` con la misma economía (1 XP/50 m al inicio, multiplicador de
     sesión hasta ×30 a los 10 km, +50 % corriendo) y filtros anti-trampa: máx.
     ~220 pasos/min, mín. 2,5 m, descartar tramos > 12 m/s, tope diario razonable.
   - `js/principal.js`: al pasar a primer plano (`appStateChange` de `@capacitor/app`),
     volcar lecturas pendientes, mostrar aviso «X pasos mientras estabas fuera» y
     disparar el guardado; en escritorio todo queda igual (GPS).
   - `js/interfaz/vista_ajustes.js` o ficha: botón «Entrenamiento en segundo plano»
     con estado del servicio y permisos.
5. **Pruebas**
   - Unitarias: `procesarTramo` (pasos→XP, topes, velocidad, cambio de día).
   - En el móvil: salir a andar 10 min con pantalla apagada, volver y comprobar
     metros/XP; matar la app desde recientes y repetir; reiniciar el móvil y
     comprobar que el contador se recupera; medir batería (~2–5 %/h con sensor,
     más con GPS).
6. **Play Store (cuando llegue la publicación)**
   - Declarar el tipo `health` del foreground service y rellenar la declaración de
     datos de salud/actividad física; política de ubicación en segundo plano solo
     si se añade GPS en segundo plano (justificación y vídeo).

### 8.2 Hacer la app pública para todo el mundo

**Bloqueantes actuales**: el backend es un Supabase local en un PC doméstico
alcanzable solo por Tailscale, la APK va firmada en debug y no hay ficha de
tienda, política de privacidad ni validación antifraude de la XP.

**Fase A — Backend público (imprescindible)**

- Elegir hosting: **Supabase Cloud** (plan Free para empezar, Pro ~25 USD/mes
  cuando haya usuarios) o un **VPS** (Hetzner/DigitalOcean ~5–10 €/mes) con
  Supabase self-hosted o Postgres + PostgREST/GoTrue. Migrar
  `supabase/migrations/*.sql` y `seed.sql`; cambiar `SUPABASE_URL` y claves;
  importar nada del PC. Mover secretos a variables de entorno.
- Endurecer: limitar registro (captcha o aprobación), rate limits, backups
  automáticos, monitorización, política de contraseñas, recuperación (hoy no hay
  email: decidir si se mantiene usuario sintético `@petxante.local` — funciona,
  pero sin recuperación de contraseña ni verificación).
- **Antifraude**: la XP se calcula en el cliente y se guarda con `guardar_partida`;
  en público cualquiera puede editar el JSON. Mínimo: validar en servidor
  (tope de XP/día, coherencia nivel/XP, velocidad máxima) en la RPC; ideal:
  mover el cálculo de recompensas a una Edge Function. Aceptar que habrá trampas
  en el ranking o separar ranking oficial/amistoso.
- Dominio propio (p. ej. `petxante.app`), HTTPS y correo de soporte.

**Fase B — APK lista para publicar**

- **Keystore de release propio** (guardado fuera del proyecto y con copia de
  seguridad), `signingConfig release`, `minifyEnabled true` ya activo,
  `versionCode` incremental; subir con **Play App Signing**.
- `targetSdk` ya es 37; Google exige desde el 31-08-2026 **API 36+** para apps
  nuevas y actualizaciones, así que cumple de sobra.
- Icono adaptativo y splash definitivos (hoy salen del retrato web), capturas de
  tienda, descripción, categoría, clasificación de contenido.
- **Política de privacidad** y términos (obligatorios; deben explicar Supabase,
  ubicación, pasos, cuenta y borrado de datos), formulario de seguridad de datos
  de Play y **borrado de cuenta dentro de la app** (requisito de Play).
- Firma del APK y prueba en varios Android (10–16) + tableta.

**Fase C — Cuenta de desarrollador y publicación**

- Cuenta de Google Play (25 USD único). Si es cuenta **personal** creada después
  del 13-11-2023: antes de producción hay que hacer una **prueba cerrada con 12
  testers durante 14 días seguidos**.
- Subir AAB, completar ficha, declaraciones (foreground service `health`,
  actividad física, ubicación), revisión (días) y publicación. Alternativas
  mientras tanto: APK directa, PWA o F-Droid.
- Actualizaciones: cada cambio web obliga a recompilar y publicar; si se quiere
  agilizar, valorar cargar la web desde el servidor (WebView remota) o un
  mecanismo de actualización en caliente compatible con la política de Play.

**Fase D — iOS (más adelante)**

- Mismo Capacitor con `npx cap add ios`; requiere Mac, Apple Developer (99 USD/año),
  permisos de movimiento/HealthKit y revisión de App Store.

### 8.3 Orden sugerido y estimación

| Paso | Qué | Esfuerzo |
|---|---|---|
| 1 | Servicio de pasos en segundo plano + plugin + `procesarTramo` + pruebas en el Redmi | 2–4 días |
| 2 | Backend público (Supabase Cloud/VPS) + migración + endurecer | 1–2 días |
| 3 | Antifraude básico en RPC y límites diarios | 1–2 días |
| 4 | Release firmada, iconos, política de privacidad, ficha de Play | 1–2 días |
| 5 | Cuenta Play + prueba cerrada de 14 días (en paralelo) | 14 días mínimo |
| 6 | Publicación y seguimiento (crashes, críticas, actualizaciones) | continuo |

### 8.4 Riesgos y decisiones abiertas

- **Precisión**: pasos ≠ distancia exacta; la zancada varía por persona y ritmo.
  Calibrar con GPS cuando esté disponible o pedir altura en el perfil.
- **Batería y OEMs**: Xiaomi/Redmi/OPPO/Huawei son agresivos con los servicios;
  habrá que guiar al usuario y detectar si el servicio fue matado.
- **Costes**: Supabase Pro o VPS + dominio; Play 25 USD; Apple 99 USD/año.
- **Legal**: datos de ubicación y actividad física; RGPD (aviso, consentimiento,
  derecho al borrado) y política de privacidad accesible desde la app.
- **Mantener dos proyectos**: recordar que el código web vive primero en
  `web/` y se copia a `android-app/app` con `npx cap sync android`.
