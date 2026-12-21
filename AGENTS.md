# AGENTS.md — guía para agentes de IA

Proyecto: **PETXANTE 0.17.0**, RPG de criaturas basado en el mundo real y el GPS, ambientado en Vilamarxant (Valencia).
Idioma del proyecto: español (código, comentarios, documentación y textos de interfaz).

## Mapa del repositorio

- `web/` — app web principal, sin bundler ni paso de build (HTML + CSS + JS con módulos ES nativos):
  - `web/index.html`, `web/css/`, `web/vendor/` (Leaflet 1.9.4 y librerías locales), `web/assets/` (sprites, fondos, audio y vídeos).
  - `web/js/principal.js` — arranque y cableado de la interfaz.
  - `web/js/motor/` — lógica del juego sin DOM (combate, atributos, evolución, entrenamiento, progresión, ritmo, velocidad, obediencia, inventario, habilidades, IA, admin, animación y escenarios de combate).
  - `web/js/mundo/` — encuentros y mapa (`encuentros.js`, `mapa.js`).
  - `web/js/datos/` — especies, habilidades, objetos, evolución, aprendizaje, clases y criaturas de Vilamarxant.
  - `web/js/interfaz/` — vistas y animador.
  - `web/js/nucleo/` — constantes, estado, guardado, nube y `supabase_config.js`.
  - `web/pruebas/pruebas_motor.mjs` — 159 comprobaciones ejecutables con Node puro (`npm test`); `web/pruebas/simulacion_balance.mjs` (`npm run balance`).
  - `web/supabase/` — migraciones, `seed.sql` y `config.toml` del Supabase local (Docker, puertos 54421-54427).
  - `web/servidor.py` y `web/iniciar.bat` — servidor estático en http://localhost:8787.
  - `web/README.md` — especificación y estado detallados; `web/overhaul.md` — diseño del overhaul (decisiones D1-D9, Fase 1 pendiente); `web/docs/` — modelo de datos, balance y borrador de la fase 1.
- `android-app/` — envoltorio Android con Capacitor 9 (`@capacitor/core` ^9.2.0):
  - `android-app/app/` — copia web empaquetada como `webDir`. Diferencias deliberadas con `web/`: `index.html` sin `viewport-fit=cover` y `js/nucleo/supabase_config.js` con la URL Tailscale del PC en vez de `127.0.0.1`. No "sincronizar a ciegas" desde `web/` sin revisar esas dos diferencias.
  - `android-app/android/` — proyecto nativo Gradle (`applicationId com.petxante.app`).
  - `android-app/capacitor.config.json`, `android-app/package.json` (scripts `sync` y `build:debug`).
  - `android-app/herramientas/generar_recursos.py` — iconos y splash con Pillow.
  - `android-app/docs/` — modelo de datos y balance.

## Comandos

```bash
# Web: pruebas del motor (159 comprobaciones) y simulación de balance
cd web && npm test
cd web && npm run balance

# Web: servidor local en http://localhost:8787
cd web && python servidor.py

# Android: sincronizar la web dentro del proyecto nativo y compilar APK debug
cd android-app && npx cap sync android
cd android-app && npm run build:debug
```

Compilación Android verificada en Git Bash (JDK 21 y Android SDK locales):

```bash
cd android-app/android
export JAVA_HOME="C:/Users/Usuario/AndroidDev/jdk/jdk-21.0.13.1+2"
export ANDROID_HOME="C:/Users/Usuario/AndroidDev/sdk"
./gradlew.bat assembleDebug --no-daemon --console=plain < /dev/null
```

## Estado de esta instantánea (2026-12-21)

- `web/` está en tránsito de la 0.17.0 a la **0.18.0 «Progresión libre»** (Fase 1 del overhaul; ver `web/overhaul.md` y `web/docs/plan_fase1_borrador.md`). `web/js/nucleo/constantes.js` ya declara `VERSION = '0.18.0'` / `NOMBRE_VERSION = 'Progresión libre'`, mientras `web/VERSION`, `web/package.json` y la cabecera de `web/README.md` siguen en 0.17.0.
- `cd web && npm test` → **159 comprobaciones, 24 fallando** (VALOR_PUNTO/atributos, velocidad y esquiva, combate y habilidades, migraciones de guardado, admin, catálogo). Son fallos de implementación en curso, no de entorno.
- `android-app/app/` sigue en la 0.17.0 sincronizada (aún sin los cambios de la 0.18.0).

## Convenciones

- Al cambiar lógica del motor: actualizar/añadir comprobaciones en `web/pruebas/pruebas_motor.mjs`, ejecutar `npm test` y anotar el cambio en `web/CHANGELOG.md` (y en `web/README.md` si cambia el comportamiento o el estado).
- Mantener la versión sincronizada: `web/VERSION`, `web/package.json`, cabecera de `web/README.md` y `web/CHANGELOG.md`; en Android, `android-app/VERSION`, `android-app/package.json` y `android-app/android/app/build.gradle` (`versionName`/`versionCode`).
- Cualquier cambio de código web destinado a la APK debe reflejarse en `android-app/app/` y recompilarse.
- No commitear: `node_modules/`, `build/`, `.gradle/`, `local.properties`, `*.apk`, `web/supabase/.temp/` ni keystores. Ver `.gitignore`.
- La única clave de Supabase en cliente es la `anon` (RLS activo); la `service_role` nunca va en el código.
