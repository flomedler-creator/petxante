# PETXANTE — monorepo (web + Android)

RPG de criaturas basado en el mundo real y el GPS, ambientado en **Vilamarxant** (Valencia).
Versión en `VERSION`/`package.json`: **0.17.0** — «Ritmo de combate legible».

> **Estado de esta instantánea:** `web/` está a medio migrar a la **0.18.0 «Progresión libre»**
> (Fase 1 del overhaul): `web/js/nucleo/constantes.js` ya declara `VERSION = '0.18.0'`, pero
> `web/VERSION`, `web/package.json` y la cabecera de `web/README.md` siguen en 0.17.0.
> `npm test` da **159 comprobaciones, 24 fallando** (atributos, velocidad/esquiva, combate y
> habilidades, migraciones, admin, catálogo); son fallos de implementación en curso, no de
> entorno. `android-app/app/` sigue en la 0.17.0 sincronizada.

Este repositorio reúne las dos variantes del proyecto, que evolucionan en paralelo:

| Carpeta | Qué es | Documentación |
| --- | --- | --- |
| `web/` | App web principal (HTML + CSS + JavaScript con módulos ES, sin paso de build). Se sirve en local con `servidor.py`. | [`web/README.md`](web/README.md) · [`web/CHANGELOG.md`](web/CHANGELOG.md) · [`web/overhaul.md`](web/overhaul.md) |
| `android-app/` | Envoltorio Android con Capacitor 9: copia web adaptada en `android-app/app/` y proyecto nativo Gradle en `android-app/android/`. | [`android-app/README.md`](android-app/README.md) |

## Arrancar la web

```bash
cd web
python servidor.py        # http://localhost:8787 (abrir en Chrome/Edge)
# o doble clic en web/iniciar.bat

npm test                  # 159 comprobaciones del motor (ver estado arriba)
npm run balance           # simulación de balance
```

La web usa el Supabase local definido en `web/supabase/` (Docker, puertos 54421-54427).
La configuración del cliente está en `web/js/nucleo/supabase_config.js`.

## Compilar la app Android

Requisitos (ya instalados en el PC): JDK 21 y Android SDK. Rutas en `android-app/README.md` §5.

```bash
cd android-app
npm install                  # solo la primera vez (dependencias de Capacitor)
npx cap sync android         # copia app/ dentro del proyecto Android
npm run build:debug          # cd android && gradlew.bat assembleDebug
# APK: android-app/android/app/build/outputs/apk/debug/app-debug.apk
```

En Git Bash, la forma verificada de compilar es:

```bash
cd android-app/android
export JAVA_HOME="C:/Users/Usuario/AndroidDev/jdk/jdk-21.0.13.1+2"
export ANDROID_HOME="C:/Users/Usuario/AndroidDev/sdk"
./gradlew.bat assembleDebug --no-daemon --console=plain < /dev/null
```

> `android-app/app/` es una copia paralela de la web con ajustes propios de Android
> (viewport sin `viewport-fit=cover`, URL de Supabase por Tailscale…). Si cambias código web
> que deba ir a la APK, edita `android-app/app/…` (o vuelve a copiar desde `web/`) y ejecuta
> `npx cap sync android` antes de compilar.

## Qué no se versiona

- Dependencias y artefactos: `node_modules/`, `android-app/android/.gradle/`, `android-app/android/build/`, `android-app/android/app/build/`, `android-app/android/app/src/main/assets/public/` (copia generada por `cap sync`), `android-app/android/local.properties`, `android-app/gradle_build.log` y los `.apk` (se comparten aparte o en GitHub Releases).
- Estado local de Supabase: `web/supabase/.temp/` y `web/supabase/.branches/` (incluye secretos del stack local; nunca se sube).

## Trabajar con IA desde GitHub

El repo está preparado para que un agente de IA conectado a GitHub trabaje directamente sobre él:
[`AGENTS.md`](AGENTS.md) resume estructura, comandos y convenciones. Flujo recomendado:
`git pull` antes de empezar y `git add` / `git commit` / `git push` al terminar.
